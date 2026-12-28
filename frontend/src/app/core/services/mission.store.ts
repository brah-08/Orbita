import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { ActionId, DestinationId, MissionState, ModuleId, TopicId } from '../models/mission.model';
import { DESTINATIONS, GUEST_DAYS } from '../data/destinations';
import * as engine from '../engine/engine';
import { eventById } from '../engine/events';
import { SessionService, apiError } from './session.service';
import { StorageService } from './storage.service';

/** Estado da missão. É o único lugar que chama o motor e grava o progresso, sempre na conta em uso. */
@Injectable({ providedIn: 'root' })
export class MissionStore {
  private readonly storage = inject(StorageService);
  private readonly http = inject(HttpClient);
  private readonly session = inject(SessionService);
  private readonly _state = signal<MissionState | null>(null);
  /** Conta dona do estado em memória. */
  private owner: string | null = null;
  private dirty = false;
  private saving = false;
  private retryTimer: ReturnType<typeof setTimeout> | undefined;
  private replyTimer: ReturnType<typeof setTimeout> | undefined;

  readonly state = this._state.asReadonly();
  readonly destination = signal<DestinationId>('lua');
  /** Resumo do dia que acabou de fechar, ainda não lido. */
  readonly openSummary = signal(false);
  readonly lastOutcome = signal<string | null>(null);
  /** O último avanço ainda não chegou ao servidor. */
  readonly saveFailed = signal(false);

  readonly config = computed(() => DESTINATIONS[this._state()?.destination ?? this.destination()]);
  readonly status = computed(() => (this._state() ? engine.missionStatus(this._state()!) : 'estavel'));
  readonly actions = computed(() => (this._state() ? engine.listActions(this._state()!) : []));
  readonly event = computed(() => eventById(this._state()?.activeEvent ?? null));
  readonly balance = computed(() => (this._state() ? engine.computeBalance(this._state()!) : null));
  readonly solarToday = computed(() => (this._state() ? engine.solarToday(this._state()!) : null));
  readonly solarTomorrow = computed(() => (this._state() ? engine.solarTomorrow(this._state()!) : null));
  readonly commBlocked = computed(() => (this._state() ? engine.commBlocked(this._state()!) : undefined));
  readonly forecast = computed(() => (this._state() ? engine.forecastText(this._state()!) : null));
  /** O visitante terminou o último dia da demonstração. */
  readonly guestLocked = computed(() => this.session.guest() && !!this._state() && !this._state()!.result && this._state()!.day > GUEST_DAYS);
  /** Missão de visitante à espera de uma escolha, porque a conta já tinha outra. */
  readonly guestOffer = signal<MissionState | null>(null);
  readonly inProgress = computed(() => !!this._state() && !this._state()!.result);

  constructor() {
    this.storage.remove('mission'); // progresso da versão sem contas: não dá para saber de quem era
    addEventListener('pagehide', () => { if (this.dirty) void this.save(true); });
  }

  /** Busca o progresso da conta. Se a sessão venceu com algo por salvar, mantém o que está na memória. */
  async load(): Promise<void> {
    const id = this.session.user()!.id;
    if (this.owner === id) {
      if (this.dirty) void this.save();
      return;
    }
    const wasGuest = this.owner === 'visitante';
    if (this.owner && !wasGuest) return location.reload(); // outra conta entrou nesta aba: recomeça com a memória limpa
    const guest = wasGuest ? this._state() : this.session.guest() || this.session.guestMode ? this.valid(this.storage.read('visitante')) : null;
    const saved = this.session.guest() ? guest : this.valid((await firstValueFrom(this.http.get<{ mission: MissionState | null }>('api/mission').pipe(timeout(10_000)))).mission);
    this.owner = id;
    this.dirty = false;
    this.openSummary.set(false);
    this.lastOutcome.set(null);
    this._state.set(saved);
    this.destination.set(saved?.destination ?? 'lua');
    this.scheduleReply();
    if (this.session.guest()) return;
    if (guest && saved) this.guestOffer.set(guest);
    else if (guest) await this.adopt(guest);
    else this.session.endGuestMode();
  }

  /** Traz a missão do visitante para a conta. A cópia do navegador só sai depois de salva no servidor. */
  async adopt(guest: MissionState): Promise<void> {
    this._state.set(guest);
    this.destination.set(guest.destination);
    this.changed();
    if (await this.flush()) this.forgetGuest();
  }

  /** A pessoa preferiu a missão que já estava na conta. */
  forgetGuest(): void {
    this.guestOffer.set(null);
    this.storage.remove('visitante');
    this.session.endGuestMode();
  }

  private valid(s: MissionState | null): MissionState | null {
    return s && s.version === engine.STATE_VERSION && DESTINATIONS[s.destination] ? s : null;
  }

  start(destination: DestinationId): void {
    this.destination.set(destination);
    this.lastOutcome.set(null);
    this.openSummary.set(false);
    this._state.set(engine.createMission(destination));
    this.changed();
  }

  abandon(): void {
    clearTimeout(this.replyTimer);
    this._state.set(null);
    this.changed();
  }

  preview(id: ActionId, target?: ModuleId) {
    return engine.previewAction(this._state()!, id, target);
  }

  act(id: ActionId, target?: ModuleId): void {
    this.update((s) => engine.applyAction(s, id, target));
  }

  respond(optionId: string): void {
    const option = this.event()?.options.find((o) => o.id === optionId);
    this.update((s) => engine.respondEvent(s, optionId));
    this.lastOutcome.set(option?.outcome ?? null);
  }

  endDay(): void {
    this.lastOutcome.set(null);
    this.update(engine.endDay);
    this.openSummary.set(true);
  }

  contactEarth(): void {
    this.update(engine.contactEarth);
    this.scheduleReply();
  }

  markRead(topic: TopicId): void {
    this.update((s) => (s.knowledgeRead.includes(topic) ? s : { ...s, knowledgeRead: [...s.knowledgeRead, topic] }));
  }

  countQuestion(): void {
    this.update((s) => (s.result ? s : { ...s, poiaQuestions: s.poiaQuestions + 1 }));
  }

  /** Na Lua a resposta chega depois de alguns segundos de tela. Em Marte, o motor entrega na virada do dia. */
  private scheduleReply(): void {
    clearTimeout(this.replyTimer);
    const s = this._state();
    if (s?.comm.status === 'aguardando' && s.comm.arrivesDay === s.day)
      this.replyTimer = setTimeout(() => this.update(engine.receiveReply), 4000);
  }

  private update(fn: (s: MissionState) => MissionState): void {
    if (this.guestLocked()) return;
    const before = this._state();
    this._state.update((s) => (s ? fn(s) : s));
    if (this._state() !== before) this.changed();
  }

  private changed(): void {
    this.dirty = true;
    void this.save();
  }

  /** Espera o que falta salvar. Usado antes de sair da conta. */
  async flush(): Promise<boolean> {
    for (let i = 0; i < 20 && this.saving; i++) await new Promise((r) => setTimeout(r, 100));
    if (this.dirty) await this.save();
    return !this.dirty;
  }

  /** Um envio por vez. Se o estado mudar durante o envio, manda de novo a versão mais nova. */
  private async save(leaving = false): Promise<void> {
    if (this.session.guest()) {
      this.dirty = false;
      return this.storage.write('visitante', this._state());
    }
    if (this.saving && !leaving) return;
    this.saving = true;
    clearTimeout(this.retryTimer);
    try {
      while (this.dirty) {
        this.dirty = false;
        await firstValueFrom(this.http.put('api/mission', { accountId: this.owner, mission: this._state() }, { keepalive: leaving }).pipe(timeout(10_000)));
      }
      this.saveFailed.set(false);
    } catch (e) {
      this.dirty = true;
      const { code } = apiError(e);
      if (code === 'ACCOUNT_CHANGED') return location.reload(); // outra aba entrou com outra conta
      if (code === 'NOT_AUTHENTICATED') return;
      this.saveFailed.set(true);
      this.retryTimer = setTimeout(() => void this.save(), 5000);
    } finally {
      this.saving = false;
    }
  }
}
