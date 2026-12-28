import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { sendError } from '../middleware/errors.js';
import { clearSession } from '../middleware/session.js';
import { changePassword, deleteAccount, exportAccount, rename } from '../services/accounts.js';
import { displayName, handle, parse, password } from './validation.js';

/** Dados da própria conta. A conta vem sempre da sessão, nunca do pedido. */
export const account = Router();

const current = z.string().min(1).max(128);
const passwordLimit = rateLimit({
  windowMs: 10 * 60_000, limit: 8, skipSuccessfulRequests: true, standardHeaders: 'draft-8', legacyHeaders: false,
  keyGenerator: (req) => req.user.id, handler: (_q, res) => sendError(res, 429, 'RATE_LIMITED'),
});

account.get('/', (req, res) => res.json(exportAccount(req.user.id)));

account.patch('/', handle((req, res) => {
  const body = parse(z.object({ displayName }), req);
  rename(req.user.id, body.displayName);
  res.json({ user: { ...req.user, displayName: body.displayName } });
}));

account.post('/password', passwordLimit, handle(async (req, res) => {
  const body = parse(z.object({ current, password }), req);
  await changePassword(req.user.id, body.current, body.password, req.sessionToken);
  res.status(204).end();
}));

account.post('/delete', passwordLimit, handle(async (req, res) => {
  await deleteAccount(req.user.id, parse(z.object({ current }), req).current);
  clearSession(res);
  res.status(204).end();
}));
