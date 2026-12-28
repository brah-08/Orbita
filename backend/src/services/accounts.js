import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { DOCUMENTS } from '../config/documents.js';
import { cleanup, db, transaction } from './db.js';
import { hashPassword, verifyPassword } from './passwords.js';

const DAY = 86_400_000;
export const SESSION_MS = 7 * DAY;
export const GUARDIAN_MS = 7 * DAY;

/** Só o resumo (hash) dos códigos vai para o banco: quem ler o arquivo não consegue usar uma sessão. */
const digest = (token) => createHash('sha256').update(token).digest('hex');
const newToken = () => randomBytes(32).toString('base64url');

export class AccountError extends Error {
  constructor(code, status, extra) {
    super(code);
    Object.assign(this, { code, status, extra });
  }
}

const publicUser = (u) => ({ id: u.id, displayName: u.display_name, email: u.email, ageGroup: u.age_group });
const userByEmail = (email) => db.prepare('SELECT * FROM users WHERE email = ?').get(email);

function recordConsent(userId, document, givenBy) {
  db.prepare('INSERT INTO consents (user_id, document, version, given_by, accepted_at) VALUES (?, ?, ?, ?, ?)')
    .run(userId, document, DOCUMENTS[document], givenBy, new Date().toISOString());
}

function requestGuardian(userId) {
  const token = newToken();
  db.prepare(`INSERT INTO guardian_requests (user_id, token_hash, expires_at) VALUES (?, ?, ?)
    ON CONFLICT (user_id) DO UPDATE SET token_hash = excluded.token_hash`).run(userId, digest(token), Date.now() + GUARDIAN_MS);
  return token;
}

export async function register({ displayName, email, password, ageGroup }) {
  cleanup();
  if (userByEmail(email)) throw new AccountError('EMAIL_TAKEN', 409);
  const hash = await hashPassword(password);
  const id = randomUUID();
  const minor = ageGroup === 'menor';
  try {
    return transaction(() => {
      db.prepare('INSERT INTO users (id, display_name, email, password_hash, age_group, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(id, displayName, email, hash, ageGroup, minor ? 'aguardando-responsavel' : 'ativa', new Date().toISOString());
      recordConsent(id, 'termos', 'titular');
      recordConsent(id, 'privacidade', 'titular');
      return minor ? { status: 'aguardando-responsavel', guardianToken: requestGuardian(id) } : { status: 'ativa' };
    });
  } catch (e) {
    if (/UNIQUE/.test(e.message)) throw new AccountError('EMAIL_TAKEN', 409);
    throw e;
  }
}

export async function login({ email, password }) {
  cleanup();
  const user = userByEmail(email);
  if (!(await verifyPassword(password, user?.password_hash))) throw new AccountError('INVALID_CREDENTIALS', 401);
  if (user.status !== 'ativa') throw new AccountError('GUARDIAN_PENDING', 403, { guardianToken: requestGuardian(user.id) });
  const token = newToken();
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(digest(token), user.id, Date.now() + SESSION_MS);
  return { token, user: publicUser(user) };
}

export function userFromSession(token) {
  if (!token) return null;
  const u = db.prepare(`SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.expires_at > ? AND u.status = 'ativa'`).get(digest(token), Date.now());
  return u ? publicUser(u) : null;
}

export const logout = (token) => token && db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(digest(token));

function pendingRequest(token) {
  const r = db.prepare(`SELECT u.id, u.display_name FROM guardian_requests g JOIN users u ON u.id = g.user_id
    WHERE g.token_hash = ? AND g.expires_at > ?`).get(digest(token), Date.now());
  if (!r) throw new AccountError('GUARDIAN_LINK_INVALID', 404);
  return r;
}

export const guardianRequest = (token) => ({ displayName: pendingRequest(token).display_name });

/** Etapa DEMONSTRATIVA: registra a resposta, mas não verifica quem respondeu. A recusa apaga a conta. */
export function guardianDecision(token, authorize) {
  return transaction(() => {
    const { id } = pendingRequest(token);
    if (!authorize) {
      db.prepare('DELETE FROM users WHERE id = ?').run(id);
      return { status: 'recusada' };
    }
    recordConsent(id, 'responsavel', 'responsavel-nao-verificado');
    db.prepare("UPDATE users SET status = 'ativa' WHERE id = ?").run(id);
    db.prepare('DELETE FROM guardian_requests WHERE user_id = ?').run(id);
    return { status: 'ativa' };
  });
}

async function requirePassword(userId, password) {
  const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(userId);
  if (!(await verifyPassword(password, user?.password_hash))) throw new AccountError('WRONG_PASSWORD', 403);
}

/** Tudo o que o sistema guarda sobre a conta, menos o hash da senha e os códigos de sessão. */
export function exportAccount(userId) {
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  return {
    account: { ...publicUser(u), createdAt: u.created_at },
    consents: db.prepare('SELECT document, version, given_by AS givenBy, accepted_at AS acceptedAt FROM consents WHERE user_id = ? ORDER BY id').all(userId),
    mission: loadMission(userId),
  };
}

export const rename = (userId, displayName) => db.prepare('UPDATE users SET display_name = ? WHERE id = ?').run(displayName, userId);

/** Troca a senha e encerra as outras sessões da conta. */
export async function changePassword(userId, current, next, keepToken) {
  await requirePassword(userId, current);
  const hash = await hashPassword(next);
  transaction(() => {
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, userId);
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?').run(userId, digest(keepToken));
  });
}

export async function deleteAccount(userId, password) {
  await requirePassword(userId, password);
  db.prepare('DELETE FROM users WHERE id = ?').run(userId);
  db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); // tira os dados apagados também do arquivo auxiliar do banco
}

/** Usado só pelo comando local de recuperação (scripts/reset-password.js). */
export async function resetPassword(email) {
  const user = userByEmail(email);
  if (!user) return null;
  const password = randomBytes(9).toString('base64url');
  const hash = await hashPassword(password);
  transaction(() => {
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, user.id);
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);
  });
  return password;
}

export function loadMission(userId) {
  const row = db.prepare('SELECT state FROM missions WHERE user_id = ?').get(userId);
  return row ? JSON.parse(row.state) : null;
}

export function saveMission(userId, state) {
  db.prepare(`INSERT INTO missions (user_id, state, updated_at) VALUES (?, ?, ?)
    ON CONFLICT (user_id) DO UPDATE SET state = excluded.state, updated_at = excluded.updated_at`)
    .run(userId, JSON.stringify(state), new Date().toISOString());
}

export const removeMission = (userId) => db.prepare('DELETE FROM missions WHERE user_id = ?').run(userId);
