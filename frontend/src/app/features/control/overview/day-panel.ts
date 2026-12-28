import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ActionId } from '../../../core/models/mission.model';
import { sumLines } from '../../../core/engine/engine';
import { INDICATORS } from '../../../core/engine/report';
import { MissionStore } from '../../../core/services/mission.store';
import { EffectsList } from '../../../shared/effects/effects-list';
import { Icon } from '../../../shared/icon/icon';
import { EventCard } from './event-card';
import { ActionCard } from './action-card';

/** Coluna do dia: acompanha as três etapas (ação, evento, encerramento). */
@Component({
  selector: 'app-day-panel',
  imports: [Icon, EventCard, ActionCard, RouterLink, EffectsList],
  templateUrl: './day-panel.html',
  styleUrl: './day-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DayPanel {
  protected readonly mission = inject(MissionStore);
  protected readonly openAction = signal<ActionId | null>(null);
  protected readonly indicators = INDICATORS;
  protected readonly sunText = { calmo: 'Calmo', moderado: 'Moderado', forte: 'Forte' };

  protected readonly tonight = computed(() => {
    const b = this.mission.balance();
    return b ? { life: sumLines(b.life), energy: sumLines(b.energy), safety: sumLines(b.safety) } : null;
  });

  /** Recomendadas primeiro, bloqueadas por último. */
  protected readonly actions = computed(() =>
    [...this.mission.actions()].sort((a, b) => Number(b.recommended) - Number(a.recommended) || Number(b.available) - Number(a.available)));

  protected readonly lastDecision = computed(() => this.mission.state()?.decisions.filter((d) => d.day === this.mission.state()!.day) ?? []);

  protected confirm(id: ActionId): void {
    this.mission.act(id);
    this.openAction.set(null);
  }

  protected signed(v: number): string {
    return (v > 0 ? '+' : v < 0 ? '−' : '') + String(Math.abs(v)).replace('.', ',');
  }
}
