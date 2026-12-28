import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { recentFlares } from '../services/donki.js';
import { sendError } from '../middleware/errors.js';

export const science = Router();
science.use(rateLimit({ windowMs: 60_000, limit: 30, handler: (_q, res) => sendError(res, 429, 'RATE_LIMITED') }));

science.get('/space-weather', async (_req, res) => {
  try {
    res.json(await recentFlares());
  } catch (e) {
    console.error('[donki]', e.message);
    sendError(res, 503, 'SOURCE_UNAVAILABLE');
  }
});
