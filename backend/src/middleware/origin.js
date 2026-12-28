import { sendError } from './errors.js';

/** Recusa gravações pedidas por páginas de outros endereços. */
export function sameOrigin(req, res, next) {
  const { origin, host } = req.headers;
  if (['GET', 'HEAD'].includes(req.method) || !origin || URL.parse(origin)?.host === host) return next();
  sendError(res, 403, 'FORBIDDEN');
}
