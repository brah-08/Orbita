import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { PoiaMood } from '../../core/services/poia.service';

const ALT: Record<PoiaMood, string> = { happy: 'POIA feliz', curious: 'POIA curiosa', attentive: 'POIA atenta', worried: 'POIA preocupada', confident: 'POIA confiante' };

const FILE: Record<PoiaMood, string> = { happy: 'feliz', curious: 'curiosa', attentive: 'atenta', worried: 'preocupada', confident: 'confiante' };

/** Rosto da POIA, com a expressão do momento da missão. */
@Component({
  selector: 'app-poia-avatar',
  template: `<img [src]="'poia/avatar-' + file[mood()] + '.webp'" [alt]="alt[mood()]" width="579" height="640" />`,
  styles: `
    :host { display: block; width: var(--size, 64px); height: var(--size, 64px); border-radius: 50%; overflow: hidden; flex: none; background: radial-gradient(circle at 50% 30%, #2b5f78, #14243a 75%); border: 2px solid var(--turquoise); }
    img { width: auto; height: 94%; margin: 4% auto 0; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PoiaAvatar {
  readonly mood = input<PoiaMood>('happy');
  protected readonly alt = ALT;
  protected readonly file = FILE;
}
