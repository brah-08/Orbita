import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Back } from '../../shared/back/back';
import { Logo } from '../../shared/logo/logo';
import { scatter } from '../../shared/scatter';
import { Accessibility } from '../../shared/accessibility/accessibility';

/** Moldura das telas de conta: a POIA de um lado e o formulário do outro. */
@Component({
  selector: 'app-auth-shell',
  imports: [Back, Logo, Accessibility],
  template: `
    <aside>
      <div class="stars" aria-hidden="true">@for (s of stars; track $index) { <i [style.left.%]="s[0]" [style.top.%]="s[1]" [style.width.px]="s[2]" [style.height.px]="s[2]" [style.opacity]="s[3]"></i> }</div>
      <svg viewBox="0 0 600 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <circle cx="300" cy="820" r="430" class="ground" /><path class="orbit" d="M-60 400A430 150 -18 0 1 640 190" /><circle cx="545" cy="186" r="13" class="orbit-dot" fill="#e5b454" />
      </svg>
      <div class="logo"><app-logo [tagline]="true" /></div>
      <img [class.bust]="bust()" [class.cut]="image() === 'rosto-atenta'" [src]="'poia/' + image() + '.webp'" [alt]="alt()" />
    </aside>
    <main><div class="top" [class.nav]="back()">@if (back(); as to) { <app-back [fallback]="to" /> }<app-accessibility /></div><div class="box"><ng-content /></div></main>`,
  styles: `
    :host { display: grid; grid-template-columns: minmax(340px, 5fr) 6fr; min-height: 100dvh; }
    aside { position: sticky; top: 0; height: 100dvh; overflow: hidden; background: linear-gradient(170deg, var(--sky-1) 25%, var(--sky-2)); }
    .stars i { position: absolute; border-radius: 50%; background: #e8f0f2; } :host-context([data-theme='light']) .stars { display: none; }
    svg { position: absolute; inset: 0; width: 100%; height: 100%; } .ground { fill: #1e7f80; } .orbit { fill: none; stroke: var(--text); stroke-width: 7; stroke-linecap: round; opacity: 0.85; }
    .logo { position: absolute; z-index: 1; top: clamp(1.25rem, 4vh, 2.5rem); left: clamp(1.25rem, 3vw, 2.5rem); width: min(330px, 70%); }
    img { position: absolute; left: 50%; bottom: 5%; translate: -50%; height: 66%; width: auto; max-width: none; filter: drop-shadow(0 16px 14px rgb(4 12 22 / 40%)); } img.bust { height: 52%; bottom: 14%; } img.cut { height: 58%; bottom: 0; }
    main { display: flex; flex-direction: column; padding: 1rem clamp(1rem, 4vw, 3rem) 3rem; } .top { position: relative; z-index: 1; display: flex; justify-content: flex-end; } .top.nav { justify-content: space-between; }
    .box { width: min(100%, 480px); margin: auto; padding-top: 1rem; }
    @media (max-width: 860px) {
      :host { display: block; } aside { position: relative; height: 210px; } svg { inset: auto -8% -190px auto; width: 420px; height: 420px; } .orbit, .orbit-dot { display: none; } .logo { width: 46%; max-width: 230px; top: 1.1rem; left: 1rem; }
      img, img.bust, img.cut { left: auto; right: 5%; translate: none; height: 190px; bottom: 0; } main { padding-top: 0.75rem; } .box { padding-top: 0; } .top:not(.nav) { margin-bottom: -44px; } .top.nav { margin-bottom: 1rem; }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthShell {
  readonly image = input('frente');
  readonly alt = input('POIA de frente, com traje espacial');
  readonly bust = input(false);
  /** Mostra a seta de voltar, com o destino usado quando não há tela anterior. */
  readonly back = input('');
  protected readonly stars = Array.from({ length: 45 }, (_, i) => [scatter(i, 3) * 100, scatter(i, 4) * 70, 1 + ((i * 5) % 3) * 0.6, 0.25 + ((i * 7) % 6) / 10]);
}
