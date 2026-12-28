import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SOURCES } from '../../../core/data/sources';
import { Icon } from '../../../shared/icon/icon';

@Component({
  selector: 'app-sources-list',
  imports: [Icon],
  template: `
    <p class="intro">O jogo mistura ciência real com regras simplificadas. Os fatos e o comportamento do Sol vêm das fontes abaixo. Os pontos dos indicadores são regras do jogo.</p>
    <ul>
      @for (s of sources; track s.id) {
        <li>
          <a [href]="s.url" target="_blank" rel="noopener">{{ s.title }}<app-icon name="external-link" [size]="14" /></a>
          <span class="org">{{ s.org }}, {{ kinds[s.kind] }}</span>
          <p><b>Onde aparece:</b> {{ s.use }}</p>
          <p><b>Por que usamos:</b> {{ s.why }}</p>
        </li>
      }
    </ul>
    <p class="intro">O ORBITA é um projeto educativo independente. O uso desses dados não significa apoio da NASA ou da CSA.</p>`,
  styles: `
    .intro { color: var(--text-2); margin: 0.75rem 0; max-width: 70ch; }
    li { padding: 0.9rem 0; border-top: 1px solid var(--line); max-width: 78ch; }
    a { font-weight: 600; } a app-icon { margin-left: 0.35rem; vertical-align: middle; }
    .org { display: block; font-size: 0.875rem; color: var(--text-2); }
    p { font-size: 0.9375rem; margin-top: 0.25rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SourcesList {
  protected readonly sources = SOURCES;
  protected readonly kinds = { arquivo: 'dado de arquivo', artigo: 'resultado de pesquisa', referencia: 'página de referência' };
}
