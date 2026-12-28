import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { powerFactor, sumLines } from '../../../core/engine/engine';
import { BalanceLine } from '../../../core/models/mission.model';
import { MissionStore } from '../../../core/services/mission.store';
import { Icon } from '../../../shared/icon/icon';

@Component({
  selector: 'app-systems',
  imports: [Icon],
  template: `
    @if (mission.state(); as s) {
      <div class="page">
        <h1>Sistemas</h1>
        <p class="page-lead">Veja o que a base ganha e gasta em um dia, sem contar ações e imprevistos. Tudo está ligado: com pouca energia, o ar e a água funcionam pior.</p>
        @if (low()) { <p class="low"><app-icon name="battery-low" [size]="20" />Energia abaixo de 25: ar, água, estufa e escudo estão mais lentos.</p> }
        <div class="grid">
          @for (g of groups(); track g.name) {
            <section class="panel">
              <h2><app-icon [name]="g.icon" [size]="22" />{{ g.name }}<b>{{ g.level }}</b></h2>
              <ul>
                @for (l of g.lines; track l.label) {
                  <li><span>{{ l.label }}</span><span class="track" aria-hidden="true"><i [class.neg]="l.value < 0" [style.width.%]="l.size"></i></span><b [class.neg]="l.value < 0">{{ l.text }}</b></li>
                }
              </ul>
              <p class="sum">Resultado do dia <b [class.neg]="g.sum < 0">{{ text(g.sum) }}</b></p>
            </section>
          }
        </div>
        <section class="extras">
          <div><h2>Reservas</h2><p><app-icon name="package" />Materiais: <b>{{ s.materials }} de 12</b></p><p><app-icon name="wheat" />Comida: <b>{{ round(s.food) }} de 100</b></p></div>
          <div><h2>Em andamento</h2>
            @for (o of s.ongoing; track o.id) { <p><app-icon name="clock" />{{ o.label }}: faltam {{ o.daysLeft }} {{ o.daysLeft === 1 ? 'dia' : 'dias' }}</p> }
            @for (d of s.delayed; track $index) { <p><app-icon name="calendar" />{{ d.label }}: no fim do dia {{ d.day }}</p> }
            @if (!s.ongoing.length && !s.delayed.length) { <p class="muted">Nada em andamento.</p> }
          </div>
        </section>
        <p class="muted">Estes números são regras simplificadas do jogo, e não medições científicas.</p>
      </div>
    }`,
  styles: `
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 420px), 1fr)); gap: 1.25rem; margin: 1.25rem 0; } section.panel { padding: 1.2rem; display: flex; flex-direction: column; }
    h2 { font: 650 1.0625rem var(--body); display: flex; align-items: center; gap: 0.6rem; margin-bottom: 0.6rem; } h2 app-icon { color: var(--accent-text); } h2 b { margin-left: auto; font: 700 1.3rem var(--display); }
    li { display: grid; grid-template-columns: 1fr 110px 3.6rem; gap: 0.75rem; align-items: center; padding: 0.35rem 0; font-size: 0.9375rem; } li b, .sum b { text-align: right; font-variant-numeric: tabular-nums; color: var(--good); } b.neg { color: var(--bad) !important; }
    .track { height: 8px; } .track i { display: block; height: 100%; border-radius: 4px; background: var(--good); } .track i.neg { background: var(--bad); }
    .sum { display: flex; justify-content: space-between; border-top: 1px solid var(--line); margin-top: auto; padding-top: 0.7rem; font-weight: 600; }
    .extras { display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem; margin: 1.75rem 0; } .extras p { display: flex; gap: 0.6rem; padding: 0.25rem 0; } .extras app-icon { color: var(--accent-text); }
    .low { display: flex; gap: 0.6rem; background: var(--bad-bg); color: var(--bad); padding: 0.7rem 1rem; border-radius: 10px; margin-top: 1rem; font-weight: 600; }
    @media (max-width: 600px) { .extras { grid-template-columns: 1fr; } li { grid-template-columns: 1fr 60px 3.4rem; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Systems {
  protected readonly mission = inject(MissionStore);
  protected readonly round = Math.round;
  protected readonly low = computed(() => powerFactor(this.mission.state()!) < 1);
  protected readonly groups = computed(() => {
    const s = this.mission.state()!;
    const b = this.mission.balance()!;
    const build = (name: string, icon: string, level: number, lines: BalanceLine[]) => {
      const max = Math.max(...lines.map((l) => Math.abs(l.value)), 1);
      return { name, icon, level: Math.round(level), sum: sumLines(lines), lines: lines.map((l) => ({ ...l, size: (Math.abs(l.value) / max) * 100, text: this.text(l.value) })) };
    };
    return [build('Energia', 'zap', s.energy, b.energy), build('Suporte à vida', 'heart-pulse', s.life, b.life), build('Segurança da base', 'shield', s.safety, b.safety), build('Comida', 'wheat', s.food, b.food)];
  });

  protected text(v: number): string {
    return (v > 0 ? '+' : v < 0 ? '−' : '') + String(Math.abs(v)).replace('.', ',');
  }
}
