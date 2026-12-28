import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { DESTINATIONS, MODULE_INFO } from '../../../core/data/destinations';
import { computeBalance, indicatorStatus, previewAction } from '../../../core/engine/engine';
import { ActionId, ModuleId } from '../../../core/models/mission.model';
import { MissionStore } from '../../../core/services/mission.store';
import { Icon } from '../../../shared/icon/icon';
import { STATUS_ICON, STATUS_LABEL } from '../../../shared/indicator/indicator';
import { ActionCard } from './action-card';

@Component({
  selector: 'app-module-panel',
  imports: [Icon, ActionCard],
  template: `
    @let m = info();
    <header><app-icon [name]="m.icon" [size]="28" /><h2>{{ m.name }}</h2>@if (!embedded()) { <button type="button" aria-label="Fechar detalhes do módulo" (click)="closed.emit()"><app-icon name="x" /></button> }</header>
    <div class="in">
      <p>{{ m.role }}</p>
      <div [class]="'cond is-' + status()">
        <div class="row"><b>Condição</b><span class="tag" [class]="'tag is-' + status()"><app-icon [name]="icons[status()]" [size]="14" />{{ labels[status()] }}</span><strong>{{ health() }}</strong></div>
        <div class="bar"><i [style.width.%]="health()"></i></div>
      </div>
      <h3>Por dia</h3>
      <ul class="facts">@for (f of facts(); track f.label) { <li>{{ f.label }}<b>{{ f.value }}</b></li> }</ul>
      <h3>Problemas</h3>
      <ul class="issues">@for (p of problems(); track p) { <li><app-icon name="triangle-alert" [size]="18" />{{ p }}</li> } @empty { <li class="fine"><app-icon name="circle-check" [size]="18" />Nenhum problema detectado.</li> }</ul>
      <h3>O que dá para fazer</h3>
      @if (mission.state()?.phase === 'acao' && !mission.state()?.result) {
        <div class="list">@for (a of actions(); track a.action.id) { <app-action-card [preview]="a" [open]="openAction() === a.action.id" (toggle)="openAction.set(openAction() === a.action.id ? null : a.action.id)" (confirm)="confirm(a.action.id)" /> }</div>
      } @else { <p class="muted">A ação de hoje já foi usada. Termine o dia para agir de novo.</p> }
      @if (!embedded()) { <button class="btn btn-line btn-block" type="button" (click)="closed.emit()">Voltar ao painel do dia</button> }
    </div>`,
  styles: `
    header { display: flex; align-items: center; gap: 0.75rem; padding: 0.8rem 0.8rem 0.8rem 1.25rem; border-bottom: 1px solid var(--line); position: sticky; top: 0; background: var(--surface); z-index: 2; } header > app-icon { color: var(--accent-text); } h2 { font-size: 1.1rem; flex: 1; }
    header button { width: 44px; height: 44px; display: grid; place-items: center; border-radius: 10px; } header button:hover { background: var(--surface-2); }
    .in { padding: 1.1rem 1.25rem; display: grid; gap: 0.8rem; } h3 { font-size: 1rem; margin-top: 0.4rem; }
    .row { display: flex; align-items: center; gap: 0.6rem; } .row strong { margin-left: auto; font: 700 1.3rem var(--display); }
    .bar { height: 10px; border-radius: 5px; background: var(--surface-2); margin-top: 0.4rem; overflow: hidden; } .bar i { display: block; height: 100%; background: var(--state); border-radius: 5px; transition: width 0.5s; }
    .facts li { display: flex; justify-content: space-between; gap: 1rem; padding: 0.4rem 0; border-bottom: 1px solid var(--line); font-size: 0.9375rem; } .facts b { font-variant-numeric: tabular-nums; text-align: right; }
    .issues li { display: flex; gap: 0.5rem; padding: 0.2rem 0; color: var(--warn); } .issues .fine { color: var(--good); } .list { display: grid; gap: 0.5rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModulePanel {
  readonly id = input.required<ModuleId>();
  /** Dentro da tela Infraestrutura o painel fica sempre aberto. */
  readonly embedded = input(false);
  readonly closed = output<void>();
  protected readonly mission = inject(MissionStore);
  protected readonly openAction = signal<ActionId | null>(null);
  protected readonly labels = STATUS_LABEL;
  protected readonly icons = STATUS_ICON;
  protected readonly info = computed(() => MODULE_INFO[this.id()]);
  protected readonly health = computed(() => Math.round(this.mission.state()!.modules[this.id()].health));
  protected readonly status = computed(() => indicatorStatus(this.health()));
  protected readonly actions = computed(() => this.info().action.map((a) => previewAction(this.mission.state()!, a as ActionId, a === 'reparo' ? this.id() : undefined)));

  protected readonly facts = computed(() => {
    const s = this.mission.state()!;
    const b = computeBalance(s);
    const { consumption } = DESTINATIONS[s.destination].rules;
    const n = (v: number) => (v > 0 ? '+' : v < 0 ? '−' : '') + String(Math.abs(v)).replace('.', ',');
    const find = (list: { label: string; value: number }[], start: string) => list.find((l) => l.label.startsWith(start))?.value ?? 0;
    const facts: { label: string; value: string }[] = [];
    const id = this.id();
    if (id === 'energia') facts.push({ label: 'Produz energia', value: n(find(b.energy, 'Painéis')) });
    else facts.push({ label: 'Consome energia', value: n(-consumption[id]) });
    if (id === 'suporte') facts.push({ label: 'Produz oxigênio', value: n(find(b.life, 'Oxigênio')) + ' de vida' });
    if (id === 'agua') facts.push({ label: 'Recupera água', value: n(find(b.life, 'Água')) + ' de vida' });
    if (id === 'estufa') facts.push({ label: 'Produz comida', value: n(find(b.food, 'Produção')) }, { label: 'Comida guardada', value: `${Math.round(s.food)} de 100` });
    if (id === 'protecao') facts.push({ label: 'Mantém a segurança', value: n(find(b.safety, 'Escudo')) });
    if (id === 'armazem') facts.push({ label: 'Materiais', value: `${s.materials} de 12` }, { label: 'Comida', value: `${Math.round(s.food)} de 100` });
    return facts;
  });

  protected readonly problems = computed(() => {
    const s = this.mission.state()!;
    const id = this.id();
    const list: string[] = [];
    if (this.health() < 30) list.push('Muito danificado: precisa de reparo já.');
    else if (this.health() < 55) list.push('Desgastado: funciona abaixo do normal.');
    if (id === 'energia') s.ongoing.filter((o) => (o.solarFactor ?? 1) < 1).forEach((o) => list.push(`${o.label}: faltam ${o.daysLeft} dias.`));
    if (id === 'habitat') s.ongoing.filter((o) => o.perDay).forEach((o) => list.push(`${o.label}: faltam ${o.daysLeft} dias.`));
    if (s.energy < 25 && ['suporte', 'agua', 'estufa', 'protecao'].includes(id)) list.push('Funciona devagar por falta de energia.');
    if (id === 'armazem' && s.materials < 3) list.push('Poucos materiais para reparos.');
    if (['armazem', 'estufa'].includes(id) && s.food < 25) list.push('A comida está acabando.');
    return list;
  });

  protected confirm(id: ActionId): void {
    this.mission.act(id, id === 'reparo' ? this.id() : undefined);
    this.closed.emit();
  }
}
