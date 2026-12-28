import { FetchBackend, HttpBackend, HttpErrorResponse, HttpEvent, HttpRequest, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, from, map, throwError } from 'rxjs';
import { DOCUMENT_VERSIONS } from '../data/legal';
import { confirmError, emailError, nameError, passwordError } from '../validation';
import type { ConsentRecord, User } from './session.service';

const DAY = 86_400_000;
const KEY = 'orbita.contas';
const ITERATIONS = 600_000;

interface Password { salt: string; hash: string; iterations: number }
interface Stored extends User {
  createdAt: string;
  password: Password;
  consents: ConsentRecord[];
  /** Pedido ao responsável ainda sem resposta. Enquanto existir, a conta não abre. */
  guardian: { token: string; expiresAt: number } | null;
  mission: unknown;
}
interface Data { users: Stored[]; session: { userId: string; expiresAt: number } | null }
type Body = Record<string, any>;

class Refusal extends Error {
  constructor(readonly code: string, readonly status: number, readonly extra: Body = {}) { super(code); }
}

/**
 * Contas DEMONSTRATIVAS, guardadas só neste navegador. Responde aos mesmos endereços do servidor
 * (api/auth, api/account e api/mission), e o resto segue para a rede.
 * Não é proteção real: quem usa este navegador consegue abrir os dados guardados nele.
 * A senha nunca é gravada, só o resultado do PBKDF2 com um sal por conta.
 */
@Injectable()
export class BrowserAccounts implements HttpBackend {
  private readonly network = inject(FetchBackend);

  handle(req: HttpRequest<any>): Observable<HttpEvent<any>> {
    if (!/^api\/(auth|account|mission)(\/|$)/.test(req.url)) return this.network.handle(req);
    return from(this.answer(`${req.method} ${req.url.slice(4)}`, (req.body ?? {}) as Body)).pipe(
      map((body) => new HttpResponse({ status: 200, body, url: req.url })),
      catchError((e) => {
        const r = e instanceof Refusal ? e : new Refusal('STORAGE_FAILED', 500);
        return throwError(() => new HttpErrorResponse({ status: r.status, url: req.url, error: { error: { code: r.code, ...r.extra } } }));
      }),
    );
  }

  private async answer(route: string, body: Body): Promise<unknown> {
    switch (route) {
      case 'GET auth/me': return { user: this.current(this.read()) };
      case 'POST auth/register': return this.register(body);
      case 'POST auth/login': return this.login(body);
      case 'POST auth/logout': return this.change((d) => { d.session = null; });
      case 'POST auth/guardian/request': return { displayName: this.pending(this.read(), body['token']).displayName };
      case 'POST auth/guardian/decision': return this.decide(body);
      case 'GET account': return this.export();
      case 'PATCH account': return this.rename(body['displayName']);
      case 'POST account/password': return this.changePassword(body);
      case 'POST account/delete': return this.remove(body);
      case 'GET mission': return { mission: this.mine(this.read()).mission };
      case 'PUT mission': return this.change((d) => {
        const user = this.mine(d);
        if (body['accountId'] !== user.id) throw new Refusal('ACCOUNT_CHANGED', 409);
        user.mission = body['mission'];
      });
      default: throw new Refusal('NOT_FOUND', 404);
    }
  }

  private async register(b: Body): Promise<unknown> {
    if (nameError(b['displayName']) || emailError(b['email']) || passwordError(b['password']) || confirmError(b['passwordConfirmation'], b['password']) || !['adulto', 'menor'].includes(b['ageGroup']))
      throw new Refusal('INVALID_INPUT', 400);
    for (const doc of ['termos', 'privacidade'] as const) {
      if (b['acceptances'][doc].accepted !== true) throw new Refusal('INVALID_INPUT', 400);
      if (b['acceptances'][doc].version !== DOCUMENT_VERSIONS[doc]) throw new Refusal('DOCUMENT_CHANGED', 409);
    }
    const password = await protect(b['password']);
    const minor = b['ageGroup'] === 'menor', token = random(32), now = new Date().toISOString();
    this.change((d) => {
      if (find(d, b['email'])) throw new Refusal('EMAIL_TAKEN', 409);
      d.users.push({
        id: random(16), displayName: b['displayName'].trim(), email: normal(b['email']), ageGroup: b['ageGroup'], createdAt: now, password,
        consents: (['termos', 'privacidade'] as const).map((document) => ({ document, version: DOCUMENT_VERSIONS[document], givenBy: 'titular', acceptedAt: now })),
        guardian: minor ? { token, expiresAt: Date.now() + 7 * DAY } : null,
        mission: null,
      });
    });
    return minor ? { status: 'aguardando-responsavel', guardianToken: token } : { status: 'ativa' };
  }

  private async login(b: Body): Promise<unknown> {
    const user = find(this.read(), b['email']);
    if (!user || !(await matches(b['password'], user.password))) throw new Refusal('INVALID_CREDENTIALS', 401);
    if (user.guardian) throw new Refusal('GUARDIAN_PENDING', 403, { guardianToken: user.guardian.token });
    this.change((d) => { d.session = { userId: user.id, expiresAt: Date.now() + 7 * DAY }; });
    return { user: visible(user) };
  }

  /** Etapa DEMONSTRATIVA: registra a resposta, mas não verifica quem respondeu. A recusa apaga a conta. */
  private decide(b: Body): unknown {
    const authorize = b['decision'] === 'autorizar';
    if (authorize && (b['isGuardian'] !== true || b['consents'] !== true)) throw new Refusal('INVALID_INPUT', 400);
    this.change((d) => {
      const user = this.pending(d, b['token']);
      if (!authorize) return void (d.users = d.users.filter((u) => u !== user));
      user.guardian = null;
      user.consents.push({ document: 'responsavel', version: DOCUMENT_VERSIONS.responsavel, givenBy: 'responsavel-nao-verificado', acceptedAt: new Date().toISOString() });
    });
    return { status: authorize ? 'ativa' : 'recusada' };
  }

  /** Tudo o que está guardado sobre a conta, menos o hash da senha. */
  private export(): unknown {
    const u = this.mine(this.read());
    return { account: { ...visible(u), createdAt: u.createdAt }, consents: u.consents, mission: u.mission };
  }

  private rename(displayName: string): unknown {
    if (nameError(displayName)) throw new Refusal('INVALID_INPUT', 400);
    this.change((d) => { this.mine(d).displayName = displayName.trim(); });
    return { user: visible(this.mine(this.read())) };
  }

  private async changePassword(b: Body): Promise<void> {
    const { id } = await this.confirmPassword(b['current']);
    if (passwordError(b['password'])) throw new Refusal('INVALID_INPUT', 400);
    const password = await protect(b['password']);
    this.change((d) => {
      const user = this.mine(d);
      if (user.id !== id) throw new Refusal('NOT_AUTHENTICATED', 401);
      user.password = password;
    });
  }

  private async remove(b: Body): Promise<void> {
    const { id } = await this.confirmPassword(b['current']);
    this.change((d) => {
      d.users = d.users.filter((u) => u.id !== id);
      if (d.session?.userId === id) d.session = null;
    });
  }

  private async confirmPassword(password: string): Promise<Stored> {
    const user = this.mine(this.read());
    if (!(await matches(password, user.password))) throw new Refusal('WRONG_PASSWORD', 403);
    return user;
  }

  private pending(d: Data, token: string): Stored {
    const user = d.users.find((u) => u.guardian?.token === token);
    if (!user) throw new Refusal('GUARDIAN_LINK_INVALID', 404);
    return user;
  }

  private mine(d: Data): Stored {
    const user = d.users.find((u) => u.id === d.session?.userId);
    if (!user) throw new Refusal('NOT_AUTHENTICATED', 401);
    return user;
  }

  private current(d: Data): User | null {
    const user = d.users.find((u) => u.id === d.session?.userId);
    return user ? visible(user) : null;
  }

  /** Lê do navegador, já sem a sessão vencida e sem os pedidos ao responsável que passaram de 7 dias. */
  private read(): Data {
    const raw = localStorage.getItem(KEY);
    const d: Data = raw ? JSON.parse(raw) : { users: [], session: null };
    const now = Date.now();
    const expired = d.users.some((u) => u.guardian && u.guardian.expiresAt <= now) || (d.session && d.session.expiresAt <= now);
    if (!expired) return d;
    d.users = d.users.filter((u) => !u.guardian || u.guardian.expiresAt > now);
    if (d.session && d.session.expiresAt <= now) d.session = null;
    localStorage.setItem(KEY, JSON.stringify(d));
    return d;
  }

  private change(edit: (d: Data) => void): void {
    const d = this.read();
    edit(d);
    localStorage.setItem(KEY, JSON.stringify(d));
  }
}

const normal = (email: string) => String(email).trim().toLowerCase();
const find = (d: Data, email: string) => d.users.find((u) => u.email === normal(email));
const visible = ({ id, displayName, email, ageGroup }: Stored): User => ({ id, displayName, email, ageGroup });

const encode = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const random = (size: number) => encode(crypto.getRandomValues(new Uint8Array(size))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');

async function derive(password: string, salt: string, iterations: number): Promise<string> {
  if (!crypto.subtle) throw new Refusal('INSECURE_ADDRESS', 400); // o navegador só libera a criptografia em https ou localhost
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations }, key, 256);
  return encode(new Uint8Array(bits));
}

async function protect(password: string): Promise<Password> {
  const salt = random(16);
  return { salt, iterations: ITERATIONS, hash: await derive(password, salt, ITERATIONS) };
}

const matches = async (password: string, p: Password) => (await derive(String(password), p.salt, p.iterations)) === p.hash;
