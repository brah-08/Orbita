import { env } from '../config/env.js';
import { SESSION_MS, userFromSession } from '../services/accounts.js';
import { sendError } from './errors.js';

const NAME = 'orbita_sessao';
// HttpOnly: o JavaScript da página não lê o código. SameSite=Strict: outros sites não conseguem usá-lo.
const options = { httpOnly: true, sameSite: 'strict', secure: env.cookieSecure, path: '/' };

export const setSession = (res, token) => res.cookie(NAME, token, { ...options, maxAge: SESSION_MS });
export const clearSession = (res) => res.clearCookie(NAME, options);

export function session(req, _res, next) {
  req.sessionToken = req.headers.cookie?.match(new RegExp(`(?:^|;\\s*)${NAME}=([\\w-]+)`))?.[1] ?? null;
  req.user = userFromSession(req.sessionToken);
  next();
}

export const requireUser = (req, res, next) => (req.user ? next() : sendError(res, 401, 'NOT_AUTHENTICATED'));
