import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const envFile = fileURLToPath(new URL('../../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const PLACEHOLDER = 'cole_sua_chave_aqui';
const key = (process.env.GEMINI_API_KEY ?? '').trim();

export const env = {
  port: Number(process.env.PORT) || 3000,
  /** Arquivo do banco SQLite com contas, aceites, sessões e missões. */
  dbFile: process.env.DB_FILE || fileURLToPath(new URL('../../data/orbita.db', import.meta.url)),
  /** Ligue quando o site estiver em HTTPS. */
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  geminiKey: key && key !== PLACEHOLDER ? key : null,
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
  geminiFallbackModel: process.env.GEMINI_FALLBACK_MODEL || 'gemini-3.5-flash-lite',
  /** Só para testes automáticos: aponta o SDK para um servidor local. */
  geminiBaseUrl: process.env.GEMINI_BASE_URL || null,
};
