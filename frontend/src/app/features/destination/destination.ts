import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DESTINATIONS } from '../../core/data/destinations';
import { Icon } from '../../shared/icon/icon';
import { Back } from '../../shared/back/back';
import { Logo } from '../../shared/logo/logo';
import { Terrain } from '../../shared/terrain/terrain';
import { Accessibility } from '../../shared/accessibility/accessibility';
import { UserMenu } from '../../shared/user-menu/user-menu';

@Component({
  selector: 'app-destination',
  imports: [Back, RouterLink, Logo, Accessibility, UserMenu, Terrain, Icon],
  template: `
    <header><app-back /><a class="home" routerLink="/" aria-label="Ir para o início"><app-logo /></a><div class="tools"><app-accessibility /><app-user-menu /></div></header>
    <main>
      <div class="intro">
        <div><h1>Para onde vamos?</h1><p class="lead">Cada lugar muda as regras da missão. Escolha o seu desafio.</p></div>
        <img src="poia/perfil.webp" width="804" height="729" alt="POIA de lado, olhando para os destinos" />
      </div>
      <div class="places">
        @for (d of places; track d.id) {
          <article class="panel">
            <app-terrain [place]="d.id" />
            <div class="body">
              <h2>{{ d.name }}</h2>
              <p class="tagline">{{ d.tagline }}</p>
              <p>{{ d.intro }}</p>
              <ul>
                @for (c of d.challenges; track c.title) { <li><app-icon [name]="c.icon" [size]="22" /><div><b>{{ c.title }}</b><span>{{ c.text }}</span></div></li> }
              </ul>
              <p class="strategy"><app-icon name="compass" [size]="20" /><span><b>Estratégia:</b> {{ d.strategy }}</span></p>
              <a class="btn btn-main btn-block" [routerLink]="['/briefing', d.id]">Escolher {{ d.name }}</a>
            </div>
          </article>
        }
      </div>
    </main>`,
  styles: `
    :host { display: block; min-height: 100dvh; }
    header { display: flex; gap: 0.75rem; align-items: center; padding: 1rem clamp(1rem, 4vw, 3rem); }
    .home { width: 170px; min-width: 0; margin-right: auto; } .tools { display: flex; gap: 0.5rem; }
    main { max-width: 1180px; margin: 0 auto; padding: 1rem clamp(1rem, 4vw, 3rem) 3rem; }
    h1 { font-size: clamp(1.5rem, 3vw, 2.1rem); } .lead { color: var(--text-2); margin-top: 0.4rem; }
    .intro { display: flex; justify-content: space-between; align-items: end; gap: 1rem; } .intro img { width: clamp(130px, 17vw, 190px); height: auto; margin-bottom: -10px; } .intro > div { align-self: center; }
    .places { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); gap: 1.5rem; }
    article { overflow: hidden; display: flex; flex-direction: column; }
    app-terrain { height: 220px; }
    .body { padding: 1.4rem; display: flex; flex-direction: column; gap: 0.9rem; flex: 1; }
    h2 { font-size: 1.6rem; } .tagline { font-weight: 600; margin-top: -0.6rem; color: var(--accent-text); }
    ul { display: grid; gap: 0.75rem; }
    li { display: flex; gap: 0.75rem; } li app-icon { color: var(--warn); margin-top: 0.15rem; } li b { display: block; } li span { color: var(--text-2); font-size: 0.9375rem; }
    .strategy { display: flex; gap: 0.6rem; background: var(--surface-2); padding: 0.75rem 0.9rem; border-radius: 10px; margin-top: auto; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Destination {
  protected readonly places = Object.values(DESTINATIONS);
}
