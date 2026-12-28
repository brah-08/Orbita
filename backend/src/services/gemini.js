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

// O navegador espera 40 s. Tudo precisa caber antes disso, com folga.
const TOTAL_MS = 34_000;
const ATTEMPT_MS = 15_000;
const RETRY_PAUSE_MS = 700;

/** Respostas curtas não precisam de muito raciocínio. Só os modelos Lite aceitam "minimal". */
const thinkingFor = (model) => (/flash-lite/.test(model) ? 'minimal' : 'low');

async function generate(model, input, timeout) {
  const interaction = await getClient().interactions.create(
    {
      model,
      input,
      system_instruction: POIA_SYSTEM,
      generation_config: { thinking_level: thinkingFor(model), max_output_tokens: 1500 },
      safety_settings: SAFETY,
      store: false,
    },
    { timeout, maxRetries: 0 },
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

/** Faz um pedido a um modelo. Os erros já saem classificados; `next` diz se vale tentar outro modelo. */
async function attempt(model, input, timeout) {
  try {
    const text = plain(await generate(model, input, timeout));
    if (text) return { result: { reply: text, model } };
    return { error: new AiError('AI_BLOCKED', 422), next: true };
  } catch (e) {
    if (e instanceof AiError) return { error: e };
    const status = statusOf(e);
    const message = describe(e);
    console.error(`[gemini] ${model}: HTTP ${status || '?'} ${message.slice(0, 200)}`);
    if (status === 401 || status === 403 || /API[_ ]key/i.test(message)) return { error: new AiError('AI_KEY_INVALID', 503, e) };
    if (/safety|blocked|prohibited/i.test(message)) return { error: new AiError('AI_BLOCKED', 422, e) };
    if (status === 429) return { error: new AiError('RATE_LIMITED', 429, e), next: true };
    // Sem status (tempo esgotado ou rede) e 5xx são instabilidade: pode dar certo daqui a pouco.
    const unstable = !status || status >= 500;
    return { error: new AiError('AI_UNAVAILABLE', 503, e), next: unstable || status === 404, unstable };
  }
}

/**
 * Gera a resposta da POIA: modelo principal, depois o reserva e, se houve instabilidade, uma última tentativa.
 * Não há resposta pronta: se a IA falhar, devolvemos o erro.
 */
export async function askPoia(request) {
  const input = buildInput(request);
  const deadline = Date.now() + TOTAL_MS;
  const timeLeft = () => Math.min(ATTEMPT_MS, deadline - Date.now());
  let last;
  let retryModel;
  for (const model of new Set([env.geminiModel, env.geminiFallbackModel])) {
    last = await attempt(model, input, timeLeft());
    if (last.result) return last.result;
    if (!last.next) throw last.error;
    if (last.unstable) retryModel ??= model;
  }
  // Só o que falhou por instabilidade merece outra chance. Limite de uso não passa em menos de um segundo.
  if (retryModel) {
    await new Promise((r) => setTimeout(r, RETRY_PAUSE_MS));
    last = await attempt(retryModel, input, timeLeft());
    if (last.result) return last.result;
  }
  throw last.error;
}
