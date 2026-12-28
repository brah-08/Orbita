import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { DestinationId } from '../../core/models/mission.model';
import { scatter } from '../scatter';

/** Paisagem ilustrada de cada destino. É um desenho, e não uma foto do local. */
@Component({
  selector: 'app-terrain',
  template: `
    @if (place() === 'lua') {
      <svg viewBox="0 0 800 420" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Ilustração da superfície da Lua com a Terra no céu">
        <defs>
          <linearGradient id="ls" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070c17" /><stop offset="1" stop-color="#14243a" /></linearGradient>
          <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9c6cf" /><stop offset="1" stop-color="#6d7f8e" /></linearGradient>
          <clipPath id="ec"><circle cx="610" cy="105" r="46" /></clipPath>
        </defs>
        <rect width="800" height="420" fill="url(#ls)" />
        <g fill="#e8f0f2">@for (s of stars; track $index) { <circle [attr.cx]="s[0]" [attr.cy]="s[1]" [attr.r]="s[2]" [attr.opacity]="s[3]" /> }</g>
        <g clip-path="url(#ec)">
          <rect x="560" y="55" width="100" height="100" fill="#2f7fa8" />
          <path d="M568 88q18-22 36-14t14 20-22 14-12 22-20-8zM630 112q18-10 30 2t-8 34-26-8z" fill="#4fae8c" />
          <path d="M562 76q30 8 52-4M590 138q30-12 66-2" stroke="#e8f0f2" stroke-width="6" stroke-linecap="round" fill="none" opacity=".75" />
          <circle cx="636" cy="118" r="62" fill="none" stroke="#0b1220" stroke-width="44" opacity=".5" />
        </g>
        <path d="M0 262l70-38 60 22 84-52 96 60 70-26 90 34 104-50 86 40 70-26 70 28v170H0z" fill="#41566a" />
        <path d="M0 262l70-38 14 40zM214 194l96 60-70-8zM574 212l86 40-60-4z" fill="#5a7083" />
        <path d="M0 300q160-40 330-14t470-8v142H0z" fill="url(#lg)" />
        <g><ellipse cx="180" cy="350" rx="74" ry="17" fill="#5d6f7e" /><ellipse cx="184" cy="355" rx="66" ry="12" fill="#8ea0ad" />
          <ellipse cx="520" cy="330" rx="42" ry="9" fill="#5d6f7e" /><ellipse cx="523" cy="333" rx="37" ry="6" fill="#8ea0ad" />
          <ellipse cx="690" cy="384" rx="86" ry="19" fill="#566877" /><ellipse cx="695" cy="390" rx="76" ry="13" fill="#8395a3" />
          <ellipse cx="370" cy="394" rx="30" ry="6" fill="#5d6f7e" /></g>
      </svg>
    } @else {
      <svg viewBox="0 0 800 420" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Ilustração da superfície de Marte com o Sol pequeno no céu">
        <defs>
          <linearGradient id="ms" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2a38" /><stop offset=".55" stop-color="#a5623f" /><stop offset="1" stop-color="#e5b07a" /></linearGradient>
          <linearGradient id="mg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c06a3e" /><stop offset="1" stop-color="#7d3b28" /></linearGradient>
        </defs>
        <rect width="800" height="420" fill="url(#ms)" />
        <circle cx="600" cy="110" r="44" fill="#fff3da" opacity=".16" /><circle cx="600" cy="110" r="17" fill="#fff3da" />
        <path d="M0 250h70l24-46h92l20 46h110l34-70h130l26 70h90l18-32h96l16 32h74v170H0z" fill="#8a4a36" />
        <path d="M94 204h92l6 14H88zM350 180h130l6 16H342zM614 218h96l5 12H608z" fill="#a85d40" />
        <path d="M0 296q220-46 420-14t380-20v158H0z" fill="url(#mg)" />
        <path d="M0 330q150-26 300 0t500-14M0 372q200-24 420 2t380-10" stroke="#93492f" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7" />
        <g fill="#5f2c20"><path d="M150 356l14-20 26-4 16 24zM610 340l10-14 20-2 12 16zM430 392l20-24 34-2 18 26z" /></g>
        <g fill="#a85a3c"><path d="M164 336l26-4 4 10-26 6zM450 368l34-2 4 10-30 6z" /></g>
      </svg>
    }`,
  styles: `:host { display: block; } svg { width: 100%; height: 100%; }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Terrain {
  readonly place = input.required<DestinationId>();
  protected readonly stars = Array.from({ length: 46 }, (_, i) => [scatter(i, 1) * 800, scatter(i, 2) * 230, 0.7 + ((i * 7) % 5) / 4, 0.35 + ((i * 3) % 6) / 10]);
}
