import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { DESTINATIONS, MISSION_DAYS } from '../../core/data/destinations';
import { DestinationId } from '../../core/models/mission.model';
import { INDICATORS } from '../../core/engine/report';
import { MissionStore } from '../../core/services/mission.store';
import { Icon } from '../../shared/icon/icon';
import { Indicator } from '../../shared/indicator/indicator';
import { Back } from '../../shared/back/back';
import { Logo } from '../../shared/logo/logo';
import { Terrain } from '../../shared/terrain/terrain';
import { Accessibility } from '../../shared/accessibility/accessibility';
import { UserMenu } from '../../shared/user-menu/user-menu';

@Component({
  selector: 'app-briefing',
  imports: [Back, RouterLink, Logo, Accessibility, UserMenu, Terrain, Icon, Indicator],
  templateUrl: './briefing.html',
  styleUrl: './briefing.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Briefing {
  private readonly router = inject(Router);
  protected readonly mission = inject(MissionStore);
  /** Vem da rota /briefing/:id */
  readonly id = input<string>('lua');
  protected readonly cfg = computed(() => DESTINATIONS[this.id() as DestinationId] ?? DESTINATIONS.lua);
  protected readonly days = MISSION_DAYS;
  protected readonly indicators = INDICATORS;

  protected start(): void {
    this.mission.start(this.cfg().id);
    void this.router.navigateByUrl('/missao/visao-geral');
  }
}
