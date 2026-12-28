import { Router } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { DOCUMENTS } from '../config/documents.js';
import { sendError } from '../middleware/errors.js';
import { clearSession, setSession } from '../middleware/session.js';
import { guardianDecision, guardianRequest, login, logout, register } from '../services/accounts.js';
import { displayName, email, handle, parse, password } from './validation.js';

const limited = (options) => rateLimit({ standardHeaders: 'draft-8', legacyHeaders: false, handler: (_q, res) => sendError(res, 429, 'RATE_LIMITED'), ...options });

const registerSchema = z.object({
  displayName,
  email,
  password,
  passwordConfirmation: z.string().max(128),
  ageGroup: z.enum(['adulto', 'menor']),
  // Cada documento tem o próprio aceite, com a versão que a pessoa viu.
  acceptances: z.object({
    termos: z.object({ accepted: z.literal(true), version: z.string().max(20) }),
    privacidade: z.object({ accepted: z.literal(true), version: z.string().max(20) }),
  }),
}).refine((b) => b.password === b.passwordConfirmation, { path: ['passwordConfirmation'] });

const loginSchema = z.object({ email, password: z.string().min(1).max(128) });
const token = z.string().regex(/^[\w-]{43}$/);
const decisionSchema = z.discriminatedUnion('decision', [
  z.object({ token, decision: z.literal('autorizar'), isGuardian: z.literal(true), consents: z.literal(true), version: z.string().max(20) }),
  z.object({ token, decision: z.literal('recusar') }),
]);

export const auth = Router();

auth.get('/me', (req, res) => res.json({ user: req.user }));

auth.post('/register', limited({ windowMs: 3_600_000, limit: 40 }), handle(async (req, res) => {
  const body = parse(registerSchema, req);
  if (body.acceptances.termos.version !== DOCUMENTS.termos || body.acceptances.privacidade.version !== DOCUMENTS.privacidade)
    return sendError(res, 409, 'DOCUMENT_CHANGED');
  res.status(201).json(await register(body));
}));

// Conta só as tentativas erradas, por e-mail e origem.
const loginLimit = limited({
  windowMs: 10 * 60_000,
  limit: 8,
  skipSuccessfulRequests: true,
  requestWasSuccessful: (_req, res) => res.statusCode !== 401,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${String(req.body?.email ?? '').trim().toLowerCase().slice(0, 120)}`,
});

auth.post('/login', loginLimit, handle(async (req, res) => {
  const result = await login(parse(loginSchema, req));
  logout(req.sessionToken);
  setSession(res, result.token);
  res.json({ user: result.user });
}));

auth.post('/logout', (req, res) => {
  logout(req.sessionToken);
  clearSession(res);
  res.status(204).end();
});

const guardianLimit = limited({ windowMs: 60_000, limit: 30 });
auth.post('/guardian/request', guardianLimit, handle((req, res) => {
  res.json(guardianRequest(parse(z.object({ token }), req).token));
}));

auth.post('/guardian/decision', guardianLimit, handle((req, res) => {
  const body = parse(decisionSchema, req);
  if (body.decision === 'autorizar' && body.version !== DOCUMENTS.responsavel) return sendError(res, 409, 'DOCUMENT_CHANGED');
  res.json(guardianDecision(body.token, body.decision === 'autorizar'));
}));
