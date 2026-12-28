import express from 'express';
import { health } from './routes/health.js';
import { poia } from './routes/poia.js';
import { science } from './routes/science.js';
import { errorHandler, sendError } from './middleware/errors.js';
import { sameOrigin } from './middleware/origin.js';

/**
 * O que roda na Vercel: só a POIA e a consulta à NASA. Os arquivos em /api apontam para cá.
 * Não há contas nem banco aqui: nessa versão elas ficam no navegador de cada pessoa.
 */
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // a Vercel informa o endereço de quem pediu, usado só no limite de perguntas
app.use('/api', sameOrigin, (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
// Todo navegador informa a origem ao enviar uma pergunta. Sem ela, o pedido não veio do jogo.
app.post('/api/poia/chat', (req, res, next) => (req.headers.origin ? next() : sendError(res, 403, 'FORBIDDEN')));
app.use(express.json({ limit: '48kb' }));

app.use('/api/health', health);
app.use('/api/poia', poia);
app.use('/api/science', science);
app.use((_req, res) => sendError(res, 404, 'NOT_FOUND'));
app.use(errorHandler);

export default app;
