import { HttpBackend, HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { DOCUMENT_VERSIONS } from '../data/legal';
import { StorageService } from './storage.service';

/** Visitante: joga a demonstração sem conta. Nada dele vai para o servidor. */
const GUEST: User = { id: 'visitante', displayName: 'Visitante', email: '', ageGroup: 'adulto' };

export interface User { id: string; displayName: string; email: string; ageGroup: 'adulto' | 'menor' }
export interface ConsentRecord { document: 'termos' | 'privacidade' | 'responsavel'; version: string; givenBy: 'titular' | 'responsavel-nao-verificado'; acceptedAt: string }
export interface AccountData { account: User & { createdAt: string }; consents: ConsentRecord[]; mission: unknown }
export interface Registration { displayName: string; email: string; password: string; passwordConfirmation: string; ageGroup: 'adulto' | 'menor' }
export type RegisterResult = { status: 'ativa' } | { status: 'aguardando-responsavel'; guardianToken: string };

export interface ApiError { code: string; fields?: string[]; guardianToken?: string }
export const apiError = (e: unknown): ApiError => (e instanceof HttpErrorResponse && e.error?.error?.code ? e.error.error : { code: 'OFFLINE' });

const MESSAGES: Record<string, string> = {
  OFFLINE: 'Não foi possível falar com o servidor do ORBITA. Confira se ele está ligado e tente de novo.',
  STORAGE_FAILED: 'Este navegador não está deixando guardar a conta. Saia da janela anônima ou libere os dados deste site e tente de novo.',
  INSECURE_ADDRESS: 'Para usar uma conta, abra o ORBITA por um endereço que comece com https.',
  RATE_LIMITED: 'Foram muitas tentativas. Espere alguns minutos e tente de novo.',
  INVALID_CREDENTIALS: 'E-mail ou senha incorretos.',
  EMAIL_TAKEN: 'Já existe uma conta com este e-mail.',
  INVALID_INPUT: 'Há campos que precisam de correção.',
  DOCUMENT_CHANGED: 'Os documentos foram atualizados. Recarregue a página, leia a nova versão e aceite de novo.',
  WRONG_PASSWORD: 'A senha atual está incorreta.',
  NOT_AUTHENTICATED: 'Sua sessão terminou. Recarregue a página e entre de novo.',
  GUARDIAN_LINK_INVALID: 'Este link não vale mais. Ele já foi respondido, venceu ou foi trocado por um mais novo.',
};
export const errorText = (code: string) => MESSAGES[code] ?? 'Algo deu errado no servidor. Tente de novo.';

/** Conta e sessão. Com o servidor, a sessão fica em um cookie que o JavaScript não lê. Na versão da Vercel, quem responde é BrowserAccounts. */
@Injectable({ providedIn: 'root' })
export class SessionService {
  /** Sem interceptadores, porque é ele quem trata a falta de sessão. */
  private readonly http = new HttpClient(inject(HttpBackend));
  private readonly storage = inject(StorageService);
  private readonly _user = signal<User | null>(null);
  private checking: Promise<void> | null = null;

  readonly user = this._user.asReadonly();
  readonly guest = computed(() => this._user() === GUEST);

  /** Pergunta ao servidor, uma vez por carregamento, quem está usando a página. */
  async ready(): Promise<boolean> {
    if (this._user()) return true;
    this.checking ??= this.check();
    await this.checking;
    return !!this._user();
  }

  async login(email: string, password: string): Promise<void> {
    const r = await this.post<{ user: User }>('auth/login', { email, password });
    this._user.set(r.user);
    this.checking = Promise.resolve();
  }

  register(form: Registration, accepted: { termos: boolean; privacidade: boolean }): Promise<RegisterResult> {
    return this.post('auth/register', {
      ...form,
      acceptances: {
        termos: { accepted: accepted.termos, version: DOCUMENT_VERSIONS.termos },
        privacidade: { accepted: accepted.privacidade, version: DOCUMENT_VERSIONS.privacidade },
      },
    });
  }

  /** Encerra a sessão no servidor e recarrega, para não sobrar nada da conta na memória da página. */
  async logout(): Promise<void> {
    await this.post('auth/logout', {});
    this.endGuestMode();
    this.leave('/entrada');
  }

  expire(): void {
    this._user.set(null);
    this.checking = Promise.resolve();
  }

  guardianRequest(token: string): Promise<{ displayName: string }> {
    return this.post('auth/guardian/request', { token });
  }

  guardianDecision(token: string, authorize: boolean): Promise<{ status: string }> {
    return this.post('auth/guardian/decision', authorize
      ? { token, decision: 'autorizar', isGuardian: true, consents: true, version: DOCUMENT_VERSIONS.responsavel }
      : { token, decision: 'recusar' });
  }

  accountData(): Promise<AccountData> {
    return firstValueFrom(this.http.get<AccountData>('api/account').pipe(timeout(10_000)));
  }

  async rename(displayName: string): Promise<void> {
    const r = await firstValueFrom(this.http.patch<{ user: User }>('api/account', { displayName }).pipe(timeout(10_000)));
    this._user.set(r.user);
  }

  changePassword(current: string, password: string): Promise<void> {
    return this.post('account/password', { current, password });
  }

  async deleteAccount(current: string): Promise<void> {
    await this.post('account/delete', { current });
    this.leave('/entrada');
  }

  enterAsGuest(): void {
    this.storage.write('modo', GUEST.id);
    this._user.set(GUEST);
  }

  /** A demonstração continua guardada no navegador, para retomar pela entrada. */
  leaveGuest(): void {
    this.storage.remove('modo');
    this.leave('/entrada');
  }

  /** O visitante entrou em uma conta e a missão dele já teve destino. */
  endGuestMode(): void {
    this.storage.remove('modo');
  }

  get guestMode(): boolean {
    return this.storage.read('modo') === GUEST.id;
  }

  private leave(path: string): void {
    location.hash = '#' + path;
    location.reload();
  }

  private async check(): Promise<void> {
    try {
      const r = await firstValueFrom(this.http.get<{ user: User | null }>('api/auth/me').pipe(timeout(5000)));
      this._user.set(r.user);
    } catch {
      this.checking = null; // sem servidor: a entrada continua funcionando, e a próxima navegação pergunta de novo
    }
    if (!this._user() && this.guestMode) this._user.set(GUEST);
  }

  private post<T>(path: string, body: unknown): Promise<T> {
    return firstValueFrom(this.http.post<T>(`api/${path}`, body).pipe(timeout(15_000)));
  }
}
