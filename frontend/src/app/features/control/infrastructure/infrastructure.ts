import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MODULE_IDS, MODULE_INFO } from '../../../core/data/destinations';
import { indicatorStatus } from '../../../core/engine/engine';
import { ModuleId } from '../../../core/models/mission.model';
import { MissionStore } from '../../../core/services/mission.store';
import { Icon } from '../../../shared/icon/icon';
import { STATUS_LABEL } from '../../../shared/indicator/indicator';
import { ModulePanel } from '../overview/module-panel';

@Component({
  selector: 'app-infrastructure',
  imports: [Icon, ModulePanel],
  template: `
    <div class="page">
      <div class="intro">
        <div><h1>Infraestrutura</h1><p class="page-lead">Os sete módulos se desgastam um pouco por dia. Escolha um para ver detalhes e agir.</p></div>
        <img src="poia/perfil.webp" width="804" height="729" alt="POIA de lado, com a mochila do traje" />
      </div>
      <div class="grid">
        <ul class="panel">
          @for (m of modules(); track m.id) {
            <li><button type="button" [class]="'is-' + m.status" [class.on]="selected() === m.id" [attr.aria-pressed]="selected() === m.id" (click)="selected.set(m.id)">
              <app-icon [name]="m.icon" [size]="24" /><span class="n">{{ m.name }}<small>{{ label[m.status] }}</small></span><span class="bar"><i [style.width.%]="m.health"></i></span><b>{{ m.health }}</b>
            </button></li>
          }
        </ul>
        <div class="panel detail"><app-module-panel [id]="selected()" [embedded]="true" (closed)="backToDay()" /></div>
      </div>
    </div>`,
  styles: `
    .intro { display: flex; justify-content: space-between; gap: 1rem; } .intro > div { align-self: center; } h1 { font-size: 1.5rem; } .intro img { height: 150px; width: auto; flex: none; margin-bottom: -1.25rem; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem; margin-top: 1.25rem; align-items: start; } ul { overflow: hidden; } li + li { border-top: 1px solid var(--line); }
    li button { display: grid; grid-template-columns: 24px 1fr 90px 2.4ch; align-items: center; gap: 0.9rem; width: 100%; padding: 0.85rem 1.1rem; text-align: left; } li button:hover { background: var(--surface-2); } li .on { background: var(--surface-2); box-shadow: inset 4px 0 0 var(--accent); }
    .n { font-weight: 600; } small { display: block; font-weight: 500; color: var(--state); font-size: 0.8125rem; } b { font: 700 1.05rem var(--display); text-align: right; }
    .bar { height: 8px; border-radius: 4px; background: var(--bg); overflow: hidden; } .bar i { display: block; height: 100%; background: var(--state); } .detail { overflow: hidden; }
    @media (max-width: 860px) { .grid { grid-template-columns: 1fr; } .intro img { height: 104px; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Infrastructure {
  private readonly mission = inject(MissionStore);
  private readonly router = inject(Router);
  protected readonly label = STATUS_LABEL;
  protected readonly modules = computed(() => MODULE_IDS.map((id) => {
    const health = Math.round(this.mission.state()!.modules[id].health);
    return { id, ...MODULE_INFO[id], health, status: indicatorStatus(health) };
  }));
  protected readonly selected = signal<ModuleId>(this.modules().reduce((a, b) => (b.health < a.health ? b : a)).id);

  /** Depois de agir, o dia continua na Visão geral (pode ter surgido um imprevisto). */
  protected backToDay(): void {
    void this.router.navigateByUrl('/missao/visao-geral');
  }
}
