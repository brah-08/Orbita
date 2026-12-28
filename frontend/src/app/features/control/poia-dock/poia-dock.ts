import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MissionStore } from '../../../core/services/mission.store';
import { PoiaService } from '../../../core/services/poia.service';
import { Icon } from '../../../shared/icon/icon';
import { PoiaAvatar } from '../../../shared/poia-avatar/poia-avatar';

/** POIA flutuante e o painel de conversa. */
@Component({
  selector: 'app-poia-dock',
  imports: [RouterLink, FormsModule, Icon, PoiaAvatar],
  templateUrl: './poia-dock.html',
  styleUrl: './poia-dock.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PoiaDock {
  protected readonly poia = inject(PoiaService);
  private readonly mission = inject(MissionStore);
  private readonly log = viewChild<ElementRef<HTMLElement>>('log');
  protected readonly draft = signal('');

  protected readonly statusText = computed(() => ({ verificando: 'Conectando…', visitante: 'Conversa com conta', online: 'Conectada', 'sem-chave': 'Sem conexão', offline: 'Sem conexão' })[this.poia.status()]);

  /** Mensagem do jogo (não é IA), montada com o estado atual. */
  protected readonly greeting = computed(() => {
    const s = this.mission.state();
    if (!s) return '';
    const event = this.mission.event();
    if (s.result) return 'A missão terminou. Quer conversar sobre o que aconteceu?';
    if (event) return `Estamos no dia ${s.day} e apareceu um evento: ${event.title.toLowerCase()}. O que você quer entender?`;
    return `Estamos no dia ${s.day} ${this.mission.config().at}. Pergunte sobre a base, o Sol ou a ciência da missão.`;
  });

  protected readonly suggestions = computed(() => {
    const s = this.mission.state();
    if (!s) return [];
    if (s.result) return ['O que eu poderia fazer diferente?', 'Qual foi a decisão mais importante?'];
    if (s.activeEvent) return ['O que este evento significa?', 'Compare as alternativas para mim', 'Isso acontece de verdade?'];
    const list = s.energy < 55 ? ['Por que nossa energia está diminuindo?'] : ['Como está a nossa base hoje?'];
    if (s.life < 55) list.push('Como melhorar o suporte à vida?');
    if (s.safety < 55) list.push('Por que a segurança caiu?');
    list.push(s.destination === 'lua' ? 'O que é radiação espacial?' : 'Por que há tempestades de poeira em Marte?', 'O que devo pensar antes de escolher?');
    return list.slice(0, 3);
  });

  constructor() {
    effect(() => {
      this.poia.messages();
      this.poia.loading();
      const el = this.log()?.nativeElement;
      if (el) queueMicrotask(() => (el.scrollTop = el.scrollHeight));
    });
  }

  protected send(): void {
    const text = this.draft();
    if (!text.trim() || this.poia.loading()) return;
    this.draft.set('');
    void this.poia.ask(text);
  }
}
