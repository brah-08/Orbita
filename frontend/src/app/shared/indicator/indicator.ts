import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { indicatorStatus } from '../../core/engine/engine';
import { Icon } from '../icon/icon';

export const STATUS_LABEL = { estavel: 'Estável', atencao: 'Atenção', critico: 'Crítico' } as const;
export const STATUS_ICON = { estavel: 'circle-check', atencao: 'triangle-alert', critico: 'octagon-alert' } as const;

@Component({
  selector: 'app-indicator',
  imports: [Icon],
  template: `
    <div class="wrap" [class]="'wrap is-' + status()">
      <app-icon class="mark" [name]="icon()" [size]="24" />
      <div class="body">
        <div class="top"><span class="name">{{ name() }}</span><span class="state"><app-icon [name]="statusIcon[status()]" [size]="14" />{{ label[status()] }}</span></div>
        <div class="bar" role="meter" [attr.aria-label]="name()" aria-valuemin="0" aria-valuemax="100" [attr.aria-valuenow]="shown()" [attr.aria-valuetext]="shown() + ' de 100, ' + label[status()]">
          <i [style.width.%]="shown()"></i>
        </div>
      </div>
      <strong>{{ shown() }}</strong>
    </div>`,
  styles: `
    :host { display: block; min-width: 0; container-type: inline-size; }
    .wrap { display: flex; align-items: center; gap: 0.6rem; }
    .mark { color: var(--state); }
    .body { flex: 1; min-width: 0; }
    .top { display: flex; justify-content: space-between; gap: 0.4rem; font-size: 0.8125rem; }
    .name { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .state { display: inline-flex; align-items: center; gap: 0.25rem; color: var(--state); font-weight: 600; font-size: 0.75rem; }
    .bar { height: 10px; margin-top: 0.35rem; border-radius: 5px; overflow: hidden; background: linear-gradient(90deg, transparent calc(30% - 1px), var(--bg) calc(30% - 1px) calc(30% + 1px), transparent calc(30% + 1px) calc(55% - 1px), var(--bg) calc(55% - 1px) calc(55% + 1px), transparent 0), var(--surface-2); }
    i { display: block; height: 100%; border-radius: 5px; background: var(--state); transition: width 0.6s ease-out, background-color 0.3s; }
    strong { font: 700 1.45rem/1 var(--display); min-width: 2ch; text-align: right; color: var(--text); }
    /* Reage à largura do próprio indicador, e não à da tela. */
    @container (max-width: 300px) {
      .top { display: contents; } .body { display: grid; } .name { grid-row: 1; } .bar { grid-row: 2; } .state { grid-row: 3; margin-top: 0.3rem; }
    }
    @container (max-width: 180px) {
      .wrap { display: grid; grid-template-columns: auto 1fr; gap: 0.3rem; } .mark { transform: scale(0.85); } strong { font-size: 1.25rem; grid-column: 2; grid-row: 1; } .body { grid-column: 1 / -1; }
      .name { white-space: normal; font-size: 0.75rem; line-height: 1.2; min-height: 2.4em; display: flex; align-items: end; } .bar { height: 8px; }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Indicator {
  readonly name = input.required<string>();
  readonly icon = input.required<string>();
  readonly value = input.required<number>();
  protected readonly shown = computed(() => (this.value() > 0 ? Math.max(1, Math.round(this.value())) : 0));
  protected readonly status = computed(() => indicatorStatus(this.value()));
  protected readonly label = STATUS_LABEL;
  protected readonly statusIcon = STATUS_ICON;
}
