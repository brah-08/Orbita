import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
const N = 2 ** 16, r = 8, p = 1, KEY = 32;
const options = (n, rr, pp) => ({ N: n, r: rr, p: pp, maxmem: 256 * n * rr });

/** scrypt com sal aleatório. Formato: scrypt$N$r$p$sal$hash */
export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await derive(password.normalize('NFKC'), salt, KEY, options(N, r, p));
  return ['scrypt', N, r, p, salt.toString('base64'), key.toString('base64')].join('$');
}

const dummy = hashPassword(randomBytes(16).toString('hex'));

/** Sem conta (stored nulo), faz o mesmo cálculo, para o tempo de resposta não revelar quais e-mails existem. */
export async function verifyPassword(password, stored) {
  const [, n, rr, pp, salt, hash] = (stored ?? (await dummy)).split('$');
  const expected = Buffer.from(hash, 'base64');
  const key = await derive(password.normalize('NFKC'), Buffer.from(salt, 'base64'), expected.length, options(+n, +rr, +pp));
  return timingSafeEqual(key, expected) && !!stored;
}
