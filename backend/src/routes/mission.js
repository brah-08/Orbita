import { Router } from 'express';
import { z } from 'zod';
import { sendError } from '../middleware/errors.js';
import { loadMission, removeMission, saveMission } from '../services/accounts.js';
import { handle, parse } from './validation.js';

const schema = z.object({
  accountId: z.string().max(60),
  mission: z.looseObject({
    version: z.number().int(),
    seed: z.number(),
    destination: z.enum(['lua', 'marte']),
    day: z.number().int().min(1).max(16),
  }).nullable(),
});

/** Progresso da missão da conta em uso. */
export const mission = Router();

mission.get('/', (req, res) => res.json({ mission: loadMission(req.user.id) }));

mission.put('/', handle((req, res) => {
  const body = parse(schema, req);
  // Uma aba antiga, aberta em outra conta, não pode gravar por cima desta.
  if (body.accountId !== req.user.id) return sendError(res, 409, 'ACCOUNT_CHANGED');
  if (body.mission) saveMission(req.user.id, body.mission);
  else removeMission(req.user.id);
  res.status(204).end();
}));
