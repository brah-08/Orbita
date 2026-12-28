import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { BackService } from '../../core/services/back.service';
import { Icon } from '../icon/icon';

/** Seta para a tela anterior. */
@Component({
  selector: 'app-back',
  imports: [Icon],
  template: `<button type="button" title="Voltar" aria-label="Voltar para a tela anterior" (click)="back.go(fallback())"><app-icon name="arrow-left" [size]="22" /></button>`,
  styles: `:host { display: block; flex: none; } button { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 10px; border: 1px solid var(--line); background: var(--surface); } button:hover { border-color: var(--accent); }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Back {
  protected readonly back = inject(BackService);
  /** Para onde ir quando não há tela anterior. */
  readonly fallback = input('/');
}
