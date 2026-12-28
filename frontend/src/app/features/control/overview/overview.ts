import { ChangeDetectionStrategy, Component, ElementRef, effect, inject, signal, viewChild } from '@angular/core';
import { INDICATORS } from '../../../core/engine/report';
import { ModuleId } from '../../../core/models/mission.model';
import { MissionStore } from '../../../core/services/mission.store';
import { Indicator } from '../../../shared/indicator/indicator';
import { BaseScene } from '../base-scene/base-scene';
import { DayPanel } from './day-panel';
import { DaySummaryDialog } from './day-summary';
import { ModulePanel } from './module-panel';

@Component({
  selector: 'app-overview',
  imports: [Indicator, BaseScene, DayPanel, ModulePanel, DaySummaryDialog],
  template: `
    @if (mission.state(); as s) {
      <h1 class="sr-only">Visão geral da base</h1>
      <div class="left">
        <section class="meters" aria-label="Indicadores da base">
          @for (i of indicators; track i.id) { <app-indicator [name]="i.name" [icon]="i.icon" [value]="s[i.id]" /> }
        </section>
        <app-base-scene [state]="s" [selected]="module()" (pick)="pick($event)" />
      </div>
      <aside #panel>
        @if (module(); as m) { <app-module-panel [id]="m" (closed)="module.set(null)" /> } @else { <app-day-panel /> }
      </aside>
      <app-day-summary />
    }`,
  styles: `
    :host { display: grid; grid-template-columns: minmax(0, 1fr) 400px; height: calc(100dvh - 64px); }
    .left { display: flex; flex-direction: column; min-height: 0; min-width: 0; }
    .meters { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.4rem; padding: 0.9rem 1.1rem; border-bottom: 1px solid var(--line); }
    app-base-scene { flex: 1; min-height: 0; }
    aside { border-left: 1px solid var(--line); background: var(--surface); overflow-y: auto; }
    @media (max-width: 1080px) { :host { grid-template-columns: minmax(0, 1fr) 340px; } .meters { gap: 1rem; padding: 0.8rem 1rem; } }
    @media (max-width: 900px) {
      :host { display: block; height: auto; } .meters { position: sticky; top: 56px; z-index: 10; background: var(--bg); gap: 0.9rem; }
      app-base-scene { height: min(72vw, 460px); } aside { scroll-margin-top: 170px; border-left: 0; overflow: visible; padding-bottom: 150px; }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Overview {
  protected readonly mission = inject(MissionStore);
  protected readonly indicators = INDICATORS;
  protected readonly module = signal<ModuleId | null>(null);

  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private lastView: string | null = null;

  constructor() {
    // Quando a etapa muda, volta ao começo do painel. No celular, rola a tela até ele.
    effect(() => {
      const s = this.mission.state();
      const view = `${s?.phase}-${s?.day}-${this.module()}`;
      const el = this.panel()?.nativeElement;
      if (!el || view === this.lastView) return;
      const first = this.lastView === null;
      this.lastView = view;
      if (first) return;
      el.scrollTop = 0;
      if (matchMedia('(max-width: 900px)').matches) setTimeout(() => el.scrollIntoView({ block: 'start' }));
    });
  }

  protected pick(id: ModuleId): void {
    this.module.update((m) => (m === id ? null : id));
  }
}
