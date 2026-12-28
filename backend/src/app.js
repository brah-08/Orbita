import express from 'express';
import helmet from 'helmet';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { account } from './routes/account.js';
import { auth } from './routes/auth.js';
import { health } from './routes/health.js';
import { mission } from './routes/mission.js';
import { poia } from './routes/poia.js';
import { science } from './routes/science.js';
import { errorHandler, sendError } from './middleware/errors.js';
import { sameOrigin } from './middleware/origin.js';
import { requireUser, session } from './middleware/session.js';

// Tradutor de Libras, baixado só quando a pessoa liga. O pacote de estatísticas que ele tenta carregar fica bloqueado.
const VLIBRAS = ['https://vlibras.gov.br', 'https://cdn.jsdelivr.net/gh/spbgovbr-vlibras/'];

const DIST = fileURLToPath(new URL('../../frontend/dist/frontend/browser', import.meta.url));

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", ...VLIBRAS],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', ...VLIBRAS],
        fontSrc: ["'self'", 'data:', ...VLIBRAS],
        connectSrc: ["'self'", 'https://*.vlibras.gov.br', ...VLIBRAS],
        frameSrc: VLIBRAS,
        upgradeInsecureRequests: null, // permite apresentar em http://localhost ou na rede local
      },
    },
    strictTransportSecurity: false,
    referrerPolicy: { policy: 'no-referrer' },
  }));
  app.use('/api', sameOrigin, session, (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  app.use('/api/mission', requireUser, express.json({ limit: '512kb' }), mission);
  app.use(express.json({ limit: '48kb' }));

  app.use('/api/health', health);
  app.use('/api/auth', auth);
  app.use('/api/account', requireUser, account);
  app.use('/api/poia', requireUser, poia);
  app.use('/api/science', science);
  app.use('/api', (_req, res) => sendError(res, 404, 'NOT_FOUND'));

  // Depois do build, o mesmo servidor entrega o jogo.
  if (existsSync(DIST)) app.use(express.static(DIST));
  else app.get('/', (_req, res) => res.type('text').send('Backend no ar. Rode "npm run build" na raiz para gerar o jogo.'));

  app.use(errorHandler);
  return app;
}
