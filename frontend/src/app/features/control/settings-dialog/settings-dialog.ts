import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MissionStore } from '../../../core/services/mission.store';
import { PoiaService } from '../../../core/services/poia.service';
import { DialogDirective } from '../../../shared/dialog.directive';

@Component({
  selector: 'app-settings-dialog',
  imports: [DialogDirective],
  template: `
    <dialog [appOpen]="open()" (closed)="close()" aria-labelledby="cfg">
      <div class="in">
        <h2 id="cfg">Configurações</h2>
        <p class="tip">Tema, letra, voz, Libras e comentários da POIA ficam no botão Acessibilidade, no topo.</p>
        <p class="ai">Copilota POIA: <b>{{ ai[poia.status()] }}</b> <button type="button" (click)="poia.checkStatus()">Verificar de novo</button></p>
        <div class="acts">
          @if (confirming()) {
            <p>Apagar o progresso desta missão?</p>
            <button class="btn btn-main" type="button" (click)="abandon()">Apagar e recomeçar</button><button class="btn btn-line" type="button" (click)="confirming.set(false)">Manter missão</button>
          } @else {
            <button class="btn btn-line" type="button" (click)="confirming.set(true)">Recomeçar missão</button><button class="btn btn-main" type="button" (click)="close()">Pronto</button>
          }
        </div>
      </div>
    </dialog>`,
  styles: `
    .in { padding: 1.75rem; } .tip { margin-top: 0.6rem; color: var(--text-2); }
    .ai { margin: 1rem 0; } .ai button { color: var(--accent-text); text-decoration: underline; min-height: 44px; }
    .acts { display: flex; flex-wrap: wrap; gap: 0.75rem; justify-content: space-between; } .acts p { width: 100%; font-weight: 600; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsDialog {
  readonly open = input.required<boolean>();
  readonly closed = output<void>();
  private readonly router = inject(Router);
  private readonly mission = inject(MissionStore);
  protected readonly poia = inject(PoiaService);
  protected readonly confirming = signal(false);
  protected readonly ai = { verificando: 'verificando', visitante: 'disponível com uma conta', online: 'conectada', 'sem-chave': 'falta uma chave válida no servidor', offline: 'sem conexão' };

  protected close(): void {
    this.confirming.set(false);
    this.closed.emit();
  }

  protected abandon(): void {
    this.close();
    void this.router.navigateByUrl('/destino').then(() => this.mission.abandon());
  }
}
