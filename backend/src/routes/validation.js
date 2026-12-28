import { z } from 'zod';
import { AccountError } from '../services/accounts.js';

export const displayName = z.string().trim().min(2).max(30).regex(/^[^<>\p{C}]+$/u);
export const email = z.string().trim().toLowerCase().max(120).pipe(z.email());
export const password = z.string().min(8).max(128);

/** Valida o corpo. O erro lista só os nomes dos campos, nunca os valores. */
export function parse(schema, req) {
  const r = schema.safeParse(req.body);
  if (r.success) return r.data;
  throw new AccountError('INVALID_INPUT', 400, { fields: [...new Set(r.error.issues.map((i) => i.path.join('.')))] });
}

export const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (e) {
    if (e instanceof AccountError) return res.status(e.status).json({ error: { code: e.code, ...e.extra } });
    next(e);
  }
};
