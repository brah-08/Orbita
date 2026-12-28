import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, timeout } from 'rxjs';
import { MissionStore } from './mission.store';
import { SessionService } from './session.service';
import { buildPoiaContext } from '../engine/poia-context';

export type PoiaMood = 'happy' | 'curious' | 'attentive' | 'worried' | 'confident';
export type AiStatus = 'verificando' | 'visitante' | 'online' | 'sem-chave' | 'offline';

export interface ChatMessage {
  id: number;
  from: 'jogador' | 'poia' | 'sistema';
  text: string;
  /** Pergunta que pode ser reenviada depois de um erro. */
  retry?: string;
}

type Intent = 'pergunta' | 'resumo-do-dia' | 'evento' | 'relatorio';

/** Conversa com a POIA: Angular → backend Express → Gemini. A chave nunca passa por aqui. */
@Injectable({ providedIn: 'root' })
export class PoiaService {
  private readonly http = inject(HttpClient);
  private readonly session = inject(SessionService);
  private readonly mission = inject(MissionStore);
  private nextId = 1;
  private missionKey: number | null = null;

  readonly status = signal<AiStatus>('verificando');
  readonly messages = signal<ChatMessage[]>([]);
  readonly loading = signal(false);
  readonly panelOpen = signal(false);

  readonly mood = computed<PoiaMood>(() => {
    const s = this.mission.state();
    if (!s) return 'happy';
    if (s.result) return s.result === 'encerrada' ? 'worried' : 'happy';
    if (this.mission.status() === 'critico') return 'worried';
    if (s.activeEvent) return 'attentive';
    if (s.phase === 'fechamento') return 'confident';
    return this.mission.status() === 'estavel' ? 'happy' : 'curious';
  });

  constructor() {
    effect(() => {
      this.session.guest(); // muda quando o visitante entra em uma conta
      void this.checkStatus();
    });
  }

  async checkStatus(): Promise<void> {
    // Sem conta não há aceite dos documentos, então nada do visitante é enviado à IA.
    if (this.session.guest()) return this.status.set('visitante');
    try {
      const r = await firstValueFrom(this.http.get<{ ai: { configured: boolean } }>('api/health').pipe(timeout(6000)));
      this.status.set(r?.ai?.configured ? 'online' : 'sem-chave');
    } catch {
      this.status.set('offline');
    }
  }

  open(question?: string): void {
    this.syncMission();
    this.panelOpen.set(true);
    if (question) void this.ask(question);
  }

  close(): void {
    this.panelOpen.set(false);
  }

  async ask(text: string): Promise<void> {
    const question = text.trim().slice(0, 400);
    if (!question || this.loading() || this.status() === 'visitante') return;
    this.syncMission();
    const history = this.history();
    this.push('jogador', question);
    this.loading.set(true);
    try {
      this.push('poia', await this.request('pergunta', question, history));
      this.mission.countQuestion();
    } catch (e) {
      this.push('sistema', this.explain(e), question);
    } finally {
      this.loading.set(false);
    }
  }

  /** Comentário gerado pela IA sobre um momento da missão. Devolve null se ela estiver sem conexão. */
  async comment(intent: Exclude<Intent, 'pergunta'>): Promise<string | null> {
    if (this.status() !== 'online') return null;
    this.syncMission();
    try {
      const text = await this.request(intent, '', this.history());
      this.push('poia', text);
      return text;
    } catch (e) {
      this.explain(e);
      return null;
    }
  }

  private async request(intent: Intent, message: string, history: { role: string; text: string }[]): Promise<string> {
    const s = this.mission.state();
    const body = { intent, message, history, mission: s ? buildPoiaContext(s) : null };
    const r = await firstValueFrom(this.http.post<{ reply: string }>('api/poia/chat', body).pipe(timeout(40_000)));
    if (!r?.reply) throw new Error('empty');
    this.status.set('online');
    return r.reply;
  }

  private history() {
    return this.messages().filter((m) => m.from !== 'sistema').slice(-10)
      .map((m) => ({ role: m.from === 'poia' ? 'poia' : 'jogador', text: m.text.slice(0, 1200) }));
  }

  private explain(e: unknown): string {
    const code = e instanceof HttpErrorResponse ? e.error?.error?.code : null;
    if (code === 'AI_NOT_CONFIGURED') {
      this.status.set('sem-chave');
      return 'A POIA ainda não foi ligada: falta a chave da IA no servidor. A missão continua funcionando.';
    }
    if (code === 'RATE_LIMITED') return 'Muitas perguntas em pouco tempo. Espere um minuto e tente de novo.';
    if (code === 'AI_BLOCKED') return 'A POIA não pode responder a essa pergunta. Tente perguntar sobre a missão ou o espaço.';
    if (code === 'INVALID_INPUT') return 'Não consegui enviar essa mensagem. Tente escrever de outro jeito.';
    if (code !== 'AI_KEY_INVALID') this.status.set('offline');
    else this.status.set('sem-chave');
    return 'A POIA está temporariamente sem conexão. Você pode continuar a missão e tentar de novo depois.';
  }

  private syncMission(): void {
    const seed = this.mission.state()?.seed ?? null;
    if (seed !== this.missionKey) {
      this.missionKey = seed;
      this.messages.set([]);
    }
  }

  private push(from: ChatMessage['from'], text: string, retry?: string): void {
    this.messages.update((list) => [...list, { id: this.nextId++, from, text, retry }].slice(-40));
  }
}
