import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { DOCUMENT_VERSIONS, LEGAL_DATE, LEGAL_DOCS, LGPD_URL, LegalDoc } from '../../core/data/legal';
import { Icon } from '../../shared/icon/icon';
import { Back } from '../../shared/back/back';
import { Logo } from '../../shared/logo/logo';
import { Accessibility } from '../../shared/accessibility/accessibility';

@Component({
  selector: 'app-legal',
  imports: [Back, Icon, Logo, Accessibility],
  template: `
    @let d = page();
    <header><app-back /><a class="home" href="#/" aria-label="Ir para o ORBITA"><app-logo /></a><app-accessibility /></header>
    <main>
      <h1>{{ d.title }}</h1>
      <p class="meta">Versão {{ version() }}, de {{ date }}</p>
      <p class="note"><app-icon name="info" /><span>Documento informativo de um protótipo acadêmico. Ele não passou por validação jurídica e precisa de revisão antes de qualquer uso público.</span></p>
      <p class="big">{{ d.summary }}</p>
      @for (s of d.sections; track s.title) {
        <section>
          <h2>{{ s.title }}</h2>
          @for (t of s.text; track t) { <p>{{ t }}</p> }
          @if (s.list) { <ul>@for (t of s.list; track t) { <li>{{ t }}</li> }</ul> }
        </section>
      }
      <p class="more">Leia também: <a [href]="d.id === 'termos' ? '#/privacidade' : '#/termos'">{{ d.id === 'termos' ? 'Política de Privacidade do ORBITA' : 'Termos de Uso do ORBITA' }}</a> e <a [href]="lgpd" target="_blank" rel="noopener noreferrer">Lei Geral de Proteção de Dados (LGPD)</a>, no Portal do Planalto.</p>
    </main>`,
  styles: `
    :host { display: block; min-height: 100dvh; } header { display: flex; gap: 0.75rem; align-items: center; padding: 1rem clamp(1rem, 4vw, 3rem); } .home { width: 170px; min-width: 0; margin-right: auto; }
    main { max-width: 760px; margin: 0 auto; padding: 1rem clamp(1rem, 4vw, 2rem) 4rem; } h1 { font-size: clamp(1.6rem, 4vw, 2.2rem); } .meta { color: var(--text-2); margin-top: 0.4rem; }
    .note { display: flex; gap: 0.7rem; padding: 0.8rem 1rem; border-radius: 10px; background: var(--warn-bg); margin: 1.25rem 0; } .note app-icon { color: var(--warn); margin-top: 0.1rem; }
    .big { font-size: 1.1875rem; font-weight: 550; } section { margin-top: 2rem; } h2 { font: 650 1.1875rem/1.3 var(--body); margin-bottom: 0.5rem; } section p + p { margin-top: 0.7rem; }
    ul { display: grid; gap: 0.45rem; margin-top: 0.4rem; list-style: disc; padding-left: 1.3rem; } li::marker { color: var(--accent-text); } .more { margin-top: 2.5rem; padding-top: 1.25rem; border-top: 1px solid var(--line); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Legal {
  /** Vem dos dados da rota. */
  readonly doc = input.required<LegalDoc['id']>();
  protected readonly page = computed(() => LEGAL_DOCS[this.doc()]);
  protected readonly version = computed(() => DOCUMENT_VERSIONS[this.doc()]);
  protected readonly date = LEGAL_DATE;
  protected readonly lgpd = LGPD_URL;
}
