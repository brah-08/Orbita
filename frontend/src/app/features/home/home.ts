import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { DESTINATIONS } from '../../core/data/destinations';
import { MissionStore } from '../../core/services/mission.store';
import { DialogDirective } from '../../shared/dialog.directive';
import { Icon } from '../../shared/icon/icon';
import { Logo } from '../../shared/logo/logo';
import { Accessibility } from '../../shared/accessibility/accessibility';
import { UserMenu } from '../../shared/user-menu/user-menu';
import { SourcesList } from '../control/knowledge/sources-list';
import { scatter } from '../../shared/scatter';

@Component({
  selector: 'app-home',
  imports: [RouterLink, Logo, Accessibility, UserMenu, Icon, DialogDirective, SourcesList],
  templateUrl: './home.html',
  styleUrl: './home.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  private readonly router = inject(Router);
  protected readonly mission = inject(MissionStore);
  protected readonly places = DESTINATIONS;
  protected readonly dialog = signal<'como-jogar' | 'fontes' | null>(null);
  protected readonly stars = Array.from({ length: 70 }, (_, i) => [scatter(i, 1) * 100, scatter(i, 2) * 100, 1 + ((i * 5) % 3) * 0.6, 0.25 + ((i * 7) % 6) / 10]);
  protected readonly resume = computed(() => {
    const s = this.mission.state();
    return s && !s.result ? `Continuar: ${this.mission.config().name}, dia ${s.day}` : null;
  });
  protected readonly steps = [
    { icon: 'gauge', title: 'Olhe a base', text: 'Três indicadores mostram tudo: suporte à vida, energia e segurança. Nenhum pode chegar a zero.' },
    { icon: 'wrench', title: 'Escolha uma ação por dia', text: 'Toda escolha dá alguma coisa e custa outra. Compare antes de confirmar.' },
    { icon: 'triangle-alert', title: 'Resolva os imprevistos', text: 'Poeira, radiação, defeitos. Cada lugar tem os seus problemas.' },
    { icon: 'flag', title: 'Chegue ao dia 15', text: 'No final, o relatório mostra o que você decidiu e aprendeu.' },
  ];

  /** Fechou sem escolher: a missão da conta segue valendo e a pergunta volta na próxima visita. */
  protected later(): void {
    this.mission.guestOffer.set(null);
  }

  protected begin(): void {
    this.dialog.set(null);
    void this.router.navigateByUrl('/destino');
  }
}
