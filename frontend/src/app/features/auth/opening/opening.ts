import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject, output } from '@angular/core';
import { LOGO_PATHS } from '../../../shared/logo/logo-paths';
import { scatter } from '../../../shared/scatter';

const OUT = 'cubic-bezier(.2,.8,.2,1)', IN = 'cubic-bezier(.6,0,.9,.4)', IN_OUT = 'cubic-bezier(.65,0,.3,1)', POP = 'cubic-bezier(.3,1.5,.5,1)';
/** Momento, em segundos, em que a abertura começa a virar a tela de boas-vindas. */
const LEAVE = 4.9;
/** Onde começa cada letra de ORBITA no desenho do logo. */
const LETTER_STARTS = [205, 280, 356, 430, 455, 528];
/** Órbita do satélite no desenho do logo: centro, raios e inclinação. */
const RING = { cx: 93, cy: 62, rx: 90, ry: 27, tilt: (-25.5 * Math.PI) / 180, dotX: 152.3, dotY: 54.1, dotU: 56.3 };

/** Junta os contornos de cada letra (o "O", por exemplo, tem o de fora e o de dentro). */
function letters(): string[] {
  const out = LETTER_STARTS.map(() => '');
  for (const contour of LOGO_PATHS.word.split(/(?=M)/)) out[LETTER_STARTS.filter((x) => parseFloat(contour.slice(1)) >= x).length - 1] += contour;
  return out;
}

/** Volta completa do satélite, terminando na posição do logo. Na metade de trás ele passa por trás do planeta. */
function orbit(): { transform: string[]; front: number[]; back: number[] } {
  const steps = 48, end = Math.acos(RING.dotU / RING.rx), transform: string[] = [], front: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const angle = end - Math.PI * 2 * (1 - i / steps), u = RING.rx * Math.cos(angle), v = RING.ry * Math.sin(angle);
    const x = RING.cx + u * Math.cos(RING.tilt) - v * Math.sin(RING.tilt), y = RING.cy + u * Math.sin(RING.tilt) + v * Math.cos(RING.tilt);
    transform.push(i === steps ? 'none' : `translate(${x - RING.dotX}px, ${y - RING.dotY}px)`);
    front.push(v >= 0 ? 1 : 0);
  }
  return { transform, front, back: front.map((f) => 1 - f) };
}

/**
 * Abertura "Logo em órbita": estrelas, planeta, satélite e nome. No fim, o logo voa para o lugar dele na tela de boas-vindas.
 * Fica por cima da tela, que já está pronta embaixo.
 */
@Component({
  selector: 'app-opening',
  template: `
    <div class="scene" aria-hidden="true">
      <svg class="stars">@for (s of stars; track $index) { <circle [attr.cx]="s[0] + '%'" [attr.cy]="s[1] + '%'" [attr.r]="s[2]" [attr.opacity]="s[3]" /> }</svg>
      @for (c of streaks; track $index) { <i class="streak" [style.color]="c"></i> }
    </div>
    <svg class="logo" viewBox="0 0 608 126" aria-hidden="true">
      <defs><mask id="opening-ring" maskUnits="userSpaceOnUse" x="-20" y="-20" width="230" height="170">
        <ellipse class="draw" cx="93" cy="62" rx="90" ry="30" transform="rotate(-25.5 93 62)" fill="none" stroke="#fff" stroke-width="26" pathLength="100" stroke-dasharray="101 200" />
      </mask></defs>
      <g class="pop"><path class="dot back" [attr.d]="p.dot" /></g>
      <g class="planet"><path class="shade" [attr.d]="p.planet" /><path class="lit" [attr.d]="p.lit" /></g>
      <path class="ink" [attr.d]="p.ring" mask="url(#opening-ring)" />
      <g class="pop"><path class="dot front" [attr.d]="p.dot" /></g>
      @for (d of word; track $index) { <path class="ink letter" [attr.d]="d" /> }
      <path class="sub" [attr.d]="p.sub" />
    </svg>
    <button type="button" (click)="finish()">Pular<span class="sr-only"> abertura</span></button>`,
  styleUrl: './opening.scss',
  host: { '(document:keydown.escape)': 'finish()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Opening {
  /** A abertura acabou ou foi pulada. */
  readonly done = output<void>();
  protected readonly p = LOGO_PATHS;
  protected readonly word = letters();
  protected readonly stars = Array.from({ length: 80 }, (_, i) => [scatter(i, 2) * 100, scatter(i, 10) * 100, 0.6 + scatter(i, 6) * 1.3, 0.25 + scatter(i, 8) * 0.6]);
  protected readonly streaks = Array.from({ length: 70 }, (_, i) => ['#e8f0f2', '#77d6d0', '#e8f0f2', '#e5b454'][i % 4]);

  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private animations: Animation[] = [];
  private hiddenLogo: HTMLElement | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private finished = false;

  constructor() {
    const width = innerWidth, resized = () => { if (innerWidth !== width) this.finish(); }; // as medidas deixam de valer
    addEventListener('resize', resized);
    inject(DestroyRef).onDestroy(() => {
      removeEventListener('resize', resized);
      this.clean();
    });
    afterNextRender(() => {
      try {
        this.play();
      } catch {
        this.finish(); // a abertura nunca pode impedir a entrada no jogo
      }
    });
  }

  protected finish(): void {
    if (this.finished) return;
    this.finished = true;
    this.clean();
    this.done.emit();
  }

  private clean(): void {
    clearTimeout(this.timer);
    this.animations.forEach((a) => a.cancel());
    this.animations = [];
    if (this.hiddenLogo) this.hiddenLogo.style.visibility = '';
  }

  /** Anima do segundo "from" ao "to". O quadro inicial vale desde já, menos quando outra animação do elemento vem antes. */
  private animate(el: Element, frames: PropertyIndexedKeyframes, from: number, to: number, easing = OUT, fill: FillMode = 'both'): void {
    this.animations.push(el.animate(frames, { delay: from * 1000, duration: (to - from) * 1000, easing, fill }));
  }

  private play(): void {
    const one = (s: string) => this.host.querySelector(s)!, all = (s: string) => [...this.host.querySelectorAll(s)];
    const W = this.host.clientWidth, H = this.host.clientHeight, small = Math.min(W, H);

    // O logo já fica do tamanho e no lugar final; as transformações o levam para o centro.
    const shell = document.querySelector('app-auth-shell')!, target = shell.querySelector<HTMLElement>('.logo')!;
    const box = target.querySelector('svg')!.getBoundingClientRect(), logo = one('.logo') as SVGElement;
    logo.style.width = `${box.width}px`;
    const place = (x: number, y: number, width: number) => `translate(${x}px, ${y}px) scale(${width / box.width})`;
    const wide = Math.min(W * (H > W ? 0.88 : 0.62), 900), zoom = (small * 0.5) / 110;
    const centered = place((W - wide) / 2, (H - (wide * 126) / 608) / 2, wide);
    this.hiddenLogo = target;
    target.style.visibility = 'hidden';

    all('.streak').forEach((el, i) => {
      const angle = `rotate(${i * 137.5}deg)`, near = small * (0.05 + scatter(i, 2) * 0.12), far = Math.hypot(W, H) * 0.62, from = scatter(i, 4);
      this.animate(el, { transform: [`${angle} translateX(${near}px) scaleX(.05)`, `${angle} translateX(${far}px) scaleX(2.2)`], opacity: [0, 1, 1] }, from, from + 0.65, IN);
    });

    this.animate(one('.planet'), { transform: ['scale(0)', 'scale(1)'] }, 1.15, 2, POP);
    this.animate(one('.draw'), { strokeDashoffset: [101, 0] }, 1.25, 2.6, IN_OUT);
    const path = orbit();
    for (const [name, opacity] of [['.front', path.front], ['.back', path.back]] as const) this.animate(one(name), { transform: path.transform, opacity }, 1.25, 3.1, IN_OUT);
    all('.pop').forEach((el) => this.animate(el, { opacity: [0, 1] }, 1.2, 1.35, 'linear'));

    this.animate(logo, { transform: [place(W / 2 - RING.cx * zoom, H / 2 - 64 * zoom, 608 * zoom), centered] }, 2.75, 3.6, IN_OUT);
    all('.letter').forEach((el, i) => this.animate(el, { transform: ['translateX(-40%) scale(.7)', 'none'], opacity: [0, 1, 1] }, 3.2 + i * 0.08, 3.65 + i * 0.08));
    this.animate(one('.sub'), { opacity: [0, 1] }, 3.9, 4.3);

    // Passagem para a tela de boas-vindas.
    this.animate(logo, { transform: [centered, place(box.left, box.top, box.width)] }, LEAVE, LEAVE + 0.8, IN_OUT, 'forwards');
    if (document.documentElement.dataset['theme'] === 'light') for (const el of all('.ink, .dot, .sub')) this.animate(el, { fill: [getComputedStyle(el).fill, '#14243a'] }, LEAVE, LEAVE + 0.6, 'linear', 'forwards');
    this.animate(one('.scene'), { opacity: [1, 0] }, LEAVE, LEAVE + 0.6, 'linear');
    this.animate(one('button'), { opacity: [1, 0] }, LEAVE, LEAVE + 0.2, 'linear');
    this.animate(shell.querySelector('img')!, { transform: ['translateY(110%)', 'none'] }, LEAVE + 0.15, LEAVE + 0.9);
    this.animate(shell.querySelector('.box')!, { transform: ['translateY(24px)', 'none'], opacity: [0, 1] }, LEAVE + 0.3, LEAVE + 0.95);
    this.timer = setTimeout(() => this.finish(), (LEAVE + 1) * 1000);
  }
}
