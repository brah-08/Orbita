import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Effects, ModuleId } from '../../core/models/mission.model';
import { MODULE_INFO } from '../../core/data/destinations';
import { Icon } from '../icon/icon';

interface Chip { icon: string; label: string; value: string; good: boolean }

export function effectChips(e: Effects, target?: ModuleId): Chip[] {
  const chips: Chip[] = [];
  const add = (icon: string, label: string, v?: number) => {
    if (v) chips.push({ icon, label, value: (v > 0 ? '+' : '−') + String(Math.abs(v)).replace('.', ','), good: v > 0 });
  };
  add('heart-pulse', 'Vida', e.life);
  add('zap', 'Energia', e.energy);
  add('shield', 'Segurança', e.safety);
  add('wheat', 'Comida', e.food);
  add('package', 'Materiais', e.materials);
  for (const [k, v] of Object.entries(e.health ?? {})) {
    const id = k === 'pior' ? target : (k as ModuleId);
    if (k === 'todos') add('boxes', 'Todos os módulos', v);
    else if (id) add(MODULE_INFO[id].icon, `Módulo ${MODULE_INFO[id].short}`, v);
  }
  return chips.sort((a, b) => Number(b.good) - Number(a.good));
}

/** Ganhos e custos de uma escolha, sempre lado a lado. */
@Component({
  selector: 'app-effects',
  imports: [Icon],
  template: `
    @for (c of chips(); track c.label) {
      <span class="chip" [class.good]="c.good"><app-icon [name]="c.icon" [size]="14" />{{ c.label }} <b>{{ c.value }}</b></span>
    }`,
  styles: `
    :host { display: flex; flex-wrap: wrap; gap: 0.3rem 0.4rem; }
    .chip { display: inline-flex; align-items: center; gap: 0.3rem; font-size: 0.8125rem; line-height: 1.5; padding: 0.05rem 0.45rem; border-radius: 6px; color: var(--bad); background: var(--bad-bg); }
    .chip.good { color: var(--good); background: var(--good-bg); }
    b { font-weight: 700; font-variant-numeric: tabular-nums; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EffectsList {
  readonly effects = input.required<Effects>();
  readonly target = input<ModuleId>();
  protected readonly chips = computed(() => effectChips(this.effects(), this.target()));
}
