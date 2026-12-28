import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { INDICATORS } from '../../../core/engine/report';
import { MissionStore } from '../../../core/services/mission.store';
import { PoiaService } from '../../../core/services/poia.service';
import { SettingsService } from '../../../core/services/settings.service';
import { DialogDirective } from '../../../shared/dialog.directive';
import { Icon } from '../../../shared/icon/icon';
import { PoiaAvatar } from '../../../shared/poia-avatar/poia-avatar';

/** Resumo do dia: o que mudou e por quê. O comentário da POIA é gerado pela IA. */
@Component({
  selector: 'app-day-summary',
  imports: [DialogDirective, Icon, PoiaAvatar],
  template: `
    <dialog [appOpen]="mission.openSummary()" (closed)="next()" aria-labelledby="ds">
      @if (view(); as v) {
        <div class="in">
          <h2 id="ds">Fim do dia {{ v.day }}</h2>
          <table>
            <caption class="sr-only">Mudança dos indicadores</caption>
            <thead><tr><th scope="col">Indicador</th><th scope="col">Antes</th><th scope="col">Agora</th></tr></thead>
            <tbody>
              @for (r of v.rows; track r.name) {
                <tr><th scope="row"><app-icon [name]="r.icon" [size]="20" />{{ r.name }}<small>{{ r.cause }}</small></th><td>{{ r.before }}</td><td><b [class.neg]="r.after < r.before" [class.pos]="r.after > r.before">{{ r.after }}</b></td></tr>
              }
            </tbody>
          </table>
          @if (v.notes.length) { <ul>@for (n of v.notes; track n) { <li><app-icon name="info" [size]="18" />{{ n }}</li> }</ul> }
          @if (settings.poiaComments()) {
            <div class="poia"><app-poia-avatar [mood]="poia.mood()" />
              @if (loading()) { <p class="muted" role="status">A POIA está analisando o dia…</p> }
              @else if (comment()) { <p>{{ comment() }}</p> }
              @else if (poia.status() === 'visitante') { <p class="muted">Com uma conta, a POIA comenta aqui o seu dia.</p> }
              @else { <p class="muted">A POIA está sem conexão agora. O resumo acima vem do simulador.</p> }
            </div>
          }
          <button class="btn btn-main btn-block" type="button" (click)="next()">{{ mission.state()?.result ? 'Ver relatório da missão' : mission.guestLocked() ? 'Continuar' : 'Começar o dia ' + mission.state()?.day }}</button>
        </div>
      }
    </dialog>`,
  styles: `
    .in { padding: 1.6rem; display: grid; gap: 1.1rem; } h2 { font-size: 1.3rem; } table { border-collapse: collapse; width: 100%; }
    thead th { font-size: 0.8125rem; color: var(--text-2); font-weight: 500; text-align: right; } thead th:first-child { text-align: left; }
    tbody th { text-align: left; font-weight: 600; padding: 0.6rem 0; position: relative; padding-left: 2rem; } tbody th app-icon { position: absolute; left: 0; top: 0.75rem; color: var(--accent-text); } small { display: block; font-weight: 400; color: var(--text-2); font-size: 0.875rem; }
    tbody tr { border-top: 1px solid var(--line); } td { text-align: right; font: 500 1.1rem var(--display); color: var(--text-2); padding-left: 1rem; } td b { font-size: 1.35rem; color: var(--text); } .neg { color: var(--bad); } .pos { color: var(--good); }
    ul { display: grid; gap: 0.35rem; } li { display: flex; gap: 0.5rem; } li app-icon { color: var(--warn); margin-top: 0.15rem; }
    .poia { display: flex; gap: 0.9rem; align-items: center; background: var(--surface-2); border-radius: 14px; padding: 0.9rem; } .poia app-poia-avatar { --size: 68px; } .poia p { font-size: 0.9375rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DaySummaryDialog {
  private readonly router = inject(Router);
  protected readonly mission = inject(MissionStore);
  protected readonly poia = inject(PoiaService);
  protected readonly settings = inject(SettingsService);
  protected readonly loading = signal(false);
  protected readonly comment = signal<string | null>(null);

  protected readonly view = computed(() => {
    const d = this.mission.state()?.summaries.at(-1);
    if (!d) return null;
    const rows = INDICATORS.map((i) => {
      const lines = d.balance[i.id];
      const worst = [...lines].sort((a, b) => a.value - b.value)[0];
      const best = [...lines].sort((a, b) => b.value - a.value)[0];
      const down = d.after[i.id] < d.before[i.id];
      const main = down ? worst : best;
      const cause = main && main.value !== 0 ? (down ? 'O que mais pesou à noite: ' : 'O que mais ajudou à noite: ') + main.label.toLowerCase() : '';
      return { name: i.name, icon: i.icon, before: Math.round(d.before[i.id]), after: Math.round(d.after[i.id]), cause };
    });
    return { day: d.day, rows, notes: d.notes };
  });

  constructor() {
    effect(() => {
      if (this.mission.openSummary()) untracked(() => void this.loadComment());
    });
  }

  private async loadComment(): Promise<void> {
    this.comment.set(null);
    if (!this.settings.poiaComments()) return;
    const day = this.view()?.day;
    this.loading.set(true);
    const text = await this.poia.comment('resumo-do-dia');
    if (this.view()?.day !== day) return;
    this.comment.set(text);
    this.loading.set(false);
  }

  protected next(): void {
    if (!this.mission.openSummary()) return;
    this.mission.openSummary.set(false);
    this.loading.set(false);
    if (this.mission.state()?.result) void this.router.navigateByUrl('/missao/relatorio');
    else if (this.mission.guestLocked()) void this.router.navigateByUrl('/continuar');
  }
}
