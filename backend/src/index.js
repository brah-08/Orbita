import { createApp } from './app.js';
import { env } from './config/env.js';
import { cleanup } from './services/db.js';

cleanup();
setInterval(() => cleanup(), 3_600_000).unref();

createApp().listen(env.port, () => {
  console.log(`ORBITA no ar: http://localhost:${env.port}`);
  console.log(env.geminiKey
    ? `POIA ligada (modelo ${env.geminiModel}).`
    : 'POIA sem chave: preencha GEMINI_API_KEY em backend/.env e reinicie.');
});
