import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LOGO_PATHS } from './logo-paths';

/** Logo oficial. As cores mudam com o tema, como no manual da marca (versão para fundo claro). */
@Component({
  selector: 'app-logo',
  template: `
    <svg viewBox="0 0 608 126" role="img" aria-label="ORBITA, Junior Astronaut Mission Trainer">
      <path class="shade" [attr.d]="p.planet" /><path class="lit" [attr.d]="p.lit" />
      <path class="ring" [attr.d]="p.ring" /><path class="dot" [attr.d]="p.dot" />
      <g [attr.transform]="tagline() ? null : 'translate(0 16)'"><path class="ring" [attr.d]="p.word" /></g>
      @if (tagline()) { <path class="sub" [attr.d]="p.sub" /> }
    </svg>`,
  styles: `
    :host { display: block; }
    svg { width: 100%; height: auto; }
    .shade { fill: #1e7f80; } .lit { fill: #29b6b0; }
    .ring { fill: #e8f0f2; } .dot { fill: #e5b454; } .sub { fill: #29b6b0; }
    :host-context([data-theme='light']) :is(.ring, .dot, .sub) { fill: #14243a; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Logo {
  readonly tagline = input(false);
  protected readonly p = LOGO_PATHS;
}
