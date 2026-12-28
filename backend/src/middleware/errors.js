export const sendError = (res, status, code) => res.status(status).json({ error: { code } });

export function errorHandler(err, _req, res, _next) {
  if (err.type === 'entity.too.large') return sendError(res, 413, 'INVALID_INPUT');
  if (err instanceof SyntaxError) return sendError(res, 400, 'INVALID_INPUT');
  console.error('[erro]', err.message);
  sendError(res, 500, 'INTERNAL');
}
