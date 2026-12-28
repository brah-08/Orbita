import { Router } from 'express';
import { env } from '../config/env.js';

export const health = Router();

health.get('/', (_req, res) => {
  res.json({ status: 'ok', ai: { configured: !!env.geminiKey, model: env.geminiModel } });
});
