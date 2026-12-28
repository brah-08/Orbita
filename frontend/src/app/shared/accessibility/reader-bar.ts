import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ReaderService } from '../../core/services/reader.service';
import { Icon } from '../icon/icon';

/** Controles da leitura em voz alta, visíveis só enquanto ela acontece. */
@Component({
  selector: 'app-reader-bar',
  imports: [Icon],
  template: `
    @if (reader.state() !== 'parado') {
      <div role="group" aria-label="Leitura em voz alta">
        <app-icon name="volume-2" /><span>{{ reader.state() === 'lendo' ? 'Lendo a página' : 'Leitura pausada' }}</span>
        @if (reader.state() === 'lendo') { <button type="button" (click)="reader.pause()"><app-icon name="pause" [size]="18" />Pausar</button> }
        @else { <button type="button" (click)="reader.resume()"><app-icon name="play" [size]="18" />Continuar</button> }
        <button type="button" (click)="reader.stop()"><app-icon name="x" [size]="18" />Parar</button>
      </div>
    }`,
  styles: `
    div { position: fixed; z-index: 50; left: 50%; bottom: 1rem; translate: -50%; display: flex; align-items: center; gap: 0.6rem; padding: 0.4rem 0.5rem 0.4rem 1rem; border-radius: 14px; background: var(--surface); border: 1px solid var(--accent); box-shadow: var(--shadow); white-space: nowrap; font-weight: 600; font-size: 0.9375rem; }
    div > app-icon { color: var(--accent-text); } button { display: flex; align-items: center; gap: 0.4rem; min-height: 44px; padding: 0 0.7rem; border-radius: 10px; background: var(--surface-2); } button:hover { background: color-mix(in srgb, var(--accent) 25%, var(--surface-2)); }
    @media (max-width: 760px) { div { bottom: calc(72px + env(safe-area-inset-bottom)); } } @media (max-width: 480px) { span { display: none; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReaderBar {
  protected readonly reader = inject(ReaderService);
}
