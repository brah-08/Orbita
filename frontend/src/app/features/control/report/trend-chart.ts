import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IndicatorId, IndicatorPoint } from '../../../core/models/mission.model';
import { MISSION_DAYS } from '../../../core/data/destinations';

const W = 340, H = 150, L = 28, R = 34, T = 10, B = 22;

/** Evolução de um indicador ao longo da missão, com as faixas de atenção e crítico. */
@Component({
  selector: 'app-trend-chart',
  template: `
    <figure>
      <figcaption>{{ name() }}</figcaption>
      <svg [attr.viewBox]="'0 0 ' + w + ' ' + h" role="img" [attr.aria-label]="summary()">
        <rect class="crit" [attr.x]="l" [attr.y]="y(30)" [attr.width]="w - l - r" [attr.height]="y(0) - y(30)" />
        @for (g of [0, 30, 55, 100]; track g) { <line [attr.x1]="l" [attr.x2]="w - r" [attr.y1]="y(g)" [attr.y2]="y(g)" /><text [attr.x]="l - 6" [attr.y]="y(g) + 4" text-anchor="end">{{ g }}</text> }
        @for (d of [1, 5, 10, 15]; track d) { <text [attr.x]="x(d)" [attr.y]="h - 5" text-anchor="middle">{{ d }}</text> }
        <path [attr.d]="path()" />
        @for (p of points(); track p.day) { <circle class="hit" [attr.cx]="x(p.day)" [attr.cy]="y(p[key()])" r="9"><title>Dia {{ p.day }}: {{ round(p[key()]) }}</title></circle> }
        <circle class="end" [attr.cx]="x(last().day)" [attr.cy]="y(last()[key()])" r="5" /><text class="val" [attr.x]="x(last().day) + 9" [attr.y]="y(last()[key()]) + 5">{{ round(last()[key()]) }}</text>
      </svg>
    </figure>`,
  styles: `
    figcaption { font-weight: 600; margin-bottom: 0.4rem; } svg { width: 100%; overflow: visible; } line { stroke: var(--line); stroke-width: 1; } text { fill: var(--text-2); font: 500 11px var(--body); } .val { fill: var(--text); font: 700 14px var(--display); }
    path { fill: none; stroke: var(--accent-text); stroke-width: 2.5; stroke-linejoin: round; stroke-linecap: round; } .end { fill: var(--accent-text); } .crit { fill: var(--bad-bg); opacity: 0.55; } .hit { fill: transparent; } .hit:hover { fill: var(--accent-text); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrendChart {
  readonly name = input.required<string>();
  readonly key = input.required<IndicatorId>();
  readonly points = input.required<IndicatorPoint[]>();
  protected readonly w = W; protected readonly h = H; protected readonly l = L; protected readonly r = R;
  protected readonly round = Math.round;
  protected readonly last = computed(() => this.points().at(-1)!);
  protected readonly path = computed(() => 'M' + this.points().map((p) => `${this.x(p.day).toFixed(1)} ${this.y(p[this.key()]).toFixed(1)}`).join('L'));
  protected readonly summary = computed(() => `${this.name()}: ` + this.points().map((p) => `dia ${p.day}, ${Math.round(p[this.key()])}`).join('; '));
  protected x = (day: number) => L + (day / MISSION_DAYS) * (W - L - R);
  protected y = (v: number) => T + (1 - v / 100) * (H - T - B);
}
