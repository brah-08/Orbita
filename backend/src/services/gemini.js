import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';
import { POIA_SYSTEM, buildInput } from '../prompts/poia.js';

export class AiError extends Error {
  constructor(code, status, cause) {
    super(code, { cause });
    this.code = code;
    this.status = status;
  }
}

let client;
function getClient() {
  if (!env.geminiKey) throw new AiError('AI_NOT_CONFIGURED', 503);
  client ??= new GoogleGenAI({
    apiKey: env.geminiKey,
    ...(env.geminiBaseUrl ? { httpOptions: { baseUrl: env.geminiBaseUrl } } : {}),
  });
  return client;
}

// Público infantil: bloqueia a partir do risco baixo.
const SAFETY = ['hate_speech', 'dangerous_content', 'harassment', 'sexually_explicit'].map((type) => ({
  type,
  threshold: 'block_low_and_above',
}));

async function generate(model, input) {
  const interaction = await getClient().interactions.create(
    {
      model,
      input,
      system_instruction: POIA_SYSTEM,
      generation_config: { thinking_level: 'low', max_output_tokens: 1500 },
      safety_settings: SAFETY,
      store: false,
    },
    { timeout: 25_000, maxRetries: 0 },
  );
  return (interaction.output_text ?? '').trim();
}

const statusOf = (e) => Number(e?.status ?? e?.statusCode ?? e?.code) || 0;

/** O SDK guarda o motivo do erro no corpo da resposta. */
function describe(e) {
  const body = typeof e?.body === 'string' ? e.body : JSON.stringify(e?.body ?? '');
  return (body.match(/"message":\s*"([^"]+)"/)?.[1] ?? '') || String(e?.message ?? '');
}

/** Remove marcações que o modelo possa ter usado; o chat mostra texto simples. */
const plain = (t) => t.replace(/\*\*|__|`/g, '').replace(/^\s*(?:[-*•]|#{1,6})\s+/gm, '').trim();

/** Gera a resposta da POIA. Não há resposta pronta: se a IA falhar, devolvemos o erro. */
export async function askPoia(request) {
  const input = buildInput(request);
  const models = [...new Set([env.geminiModel, env.geminiFallbackModel])];
  let last;
  for (const model of models) {
    try {
      const text = plain(await generate(model, input));
      if (text) return { reply: text, model };
      last = new AiError('AI_BLOCKED', 422);
    } catch (e) {
      if (e instanceof AiError) throw e;
      const status = statusOf(e);
      const message = describe(e);
      console.error(`[gemini] ${model}: HTTP ${status || '?'} ${message.slice(0, 200)}`);
      if (status === 401 || status === 403 || /API[_ ]key/i.test(message)) throw new AiError('AI_KEY_INVALID', 503, e);
      if (/safety|blocked|prohibited/i.test(message)) throw new AiError('AI_BLOCKED', 422, e);
      last = new AiError(status === 429 ? 'RATE_LIMITED' : 'AI_UNAVAILABLE', status === 429 ? 429 : 503, e);
      // 404 (modelo indisponível), 429 e 5xx: vale tentar o modelo reserva.
      if (status && ![404, 429].includes(status) && status < 500) throw last;
    }
  }
  throw last;
}
