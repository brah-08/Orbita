import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { AiError, askPoia } from '../services/gemini.js';
import { redact } from '../middleware/privacy.js';
import { sendError } from '../middleware/errors.js';

const schema = z
  .object({
    intent: z.enum(['pergunta', 'resumo-do-dia', 'evento', 'relatorio']),
    message: z.string().trim().max(400),
    history: z.array(z.object({ role: z.enum(['jogador', 'poia']), text: z.string().max(1200) })).max(10).default([]),
    mission: z
      .record(z.string().max(40), z.unknown())
      .refine((m) => JSON.stringify(m).length <= 14_000)
      .nullable(),
  })
  .refine((b) => b.intent !== 'pergunta' || b.message.length > 0);

export const poia = Router();

poia.use(rateLimit({
  windowMs: 60_000,
  limit: 15,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_req, res) => sendError(res, 429, 'RATE_LIMITED'),
}));

poia.post('/chat', async (req, res, next) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return sendError(res, 400, 'INVALID_INPUT');
  const body = parsed.data;
  try {
    const result = await askPoia({
      ...body,
      message: redact(body.message),
      history: body.history.map((h) => ({ ...h, text: redact(h.text) })),
    });
    res.json(result);
  } catch (e) {
    if (e instanceof AiError) return sendError(res, e.status, e.code);
    next(e);
  }
});
