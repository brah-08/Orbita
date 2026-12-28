import { Injectable, inject, signal } from '@angular/core';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';
import { ReadingSpeed, SettingsService } from './settings.service';

interface Piece { el: Element; text: string }

const RATE: Record<ReadingSpeed, number> = { devagar: 0.75, normal: 1, rapida: 1.3 };
/** Vozes on-line param no meio de falas longas, então cada fala é curta. */
const MAX = 180;

/** Lê a página com a voz do navegador ou do sistema (Web Speech API). Não usa a IA da POIA. */
@Injectable({ providedIn: 'root' })
export class ReaderService {
  private readonly settings = inject(SettingsService);
  private readonly synth: SpeechSynthesis | undefined = window.speechSynthesis;
  private pieces: Piece[] = [];
  private index = 0;
  /** Muda a cada início ou parada: avisos de uma fala antiga são ignorados. */
  private run = 0;
  private marked: Element | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;

  readonly state = signal<'parado' | 'lendo' | 'pausado'>('parado');
  readonly problem = signal('');
  readonly voices = signal<SpeechSynthesisVoice[]>([]);

  constructor() {
    this.loadVoices();
    this.synth?.addEventListener?.('voiceschanged', () => this.loadVoices());
    addEventListener('pagehide', () => this.synth?.cancel()); // sem isto, o Chrome segue falando depois de recarregar
    inject(Router).events.subscribe((e) => {
      if (e instanceof NavigationStart) this.stop();
      if (e instanceof NavigationEnd) this.opened();
    });
  }

  /** Uma página ou janela acabou de abrir. */
  opened(): void {
    clearTimeout(this.timer);
    if (this.settings.autoRead()) this.timer = setTimeout(() => void this.read(), 600);
  }

  voice(): SpeechSynthesisVoice | undefined {
    return this.voices().find((v) => v.name === this.settings.voice()) ?? this.voices()[0];
  }

  /** Lê a janela aberta por cima ou, sem nenhuma, o conteúdo principal da página. */
  async read(): Promise<void> {
    this.stop();
    this.problem.set('');
    const run = this.run;
    if (!this.synth) return this.problem.set('Este navegador não tem leitura em voz alta.');
    for (let i = 0; i < 10 && !this.voices().length; i++) await new Promise((r) => setTimeout(r, 150));
    if (run !== this.run) return;
    if (!this.voices().length) return this.problem.set('Este navegador não tem voz em português. Tente pelo Chrome ou pelo Edge, ou instale uma voz em português no aparelho.');
    const root = [...document.querySelectorAll('dialog')].filter((d) => d.checkVisibility()).at(-1) ?? document.querySelector('main');
    this.pieces = root ? collect(root) : [];
    this.index = 0;
    if (!this.pieces.length) return;
    this.state.set('lendo');
    this.next();
  }

  /** Guarda o trecho e cancela a fala, porque a pausa nativa falha em celulares Android. */
  pause(): void {
    this.run++;
    this.synth?.cancel();
    this.state.set('pausado');
  }

  resume(): void {
    this.state.set('lendo');
    this.next();
  }

  stop(): void {
    clearTimeout(this.timer);
    this.run++;
    this.synth?.cancel();
    this.mark(null);
    this.state.set('parado');
  }

  private next(): void {
    const piece = this.pieces[this.index];
    if (!piece) return this.stop();
    this.mark(piece.el);
    const run = ++this.run, voice = this.voice()!;
    const speech = new SpeechSynthesisUtterance(piece.text);
    speech.voice = voice;
    speech.lang = voice.lang;
    speech.rate = RATE[this.settings.readingSpeed()];
    speech.onend = () => {
      if (run !== this.run) return;
      this.index++;
      this.next();
    };
    speech.onerror = (e) => {
      if (run !== this.run) return;
      this.stop();
      // "not-allowed": a página acabou de recarregar e o navegador espera um clique antes de falar.
      if (e.error !== 'not-allowed') this.problem.set('A voz parou de funcionar. Escolha outra voz ou tente de novo.');
    };
    this.synth!.speak(speech);
  }

  private mark(el: Element | null): void {
    this.marked?.classList.remove('reading');
    this.marked = el;
    el?.classList.add('reading');
    el?.scrollIntoView({ block: 'nearest', behavior: 'auto' });
  }

  /** Só vozes em português: primeiro as do Brasil e, entre elas, as que funcionam sem enviar o texto pela internet. */
  private loadVoices(): void {
    const score = (v: SpeechSynthesisVoice) => (/^pt[-_]br/i.test(v.lang) ? 0 : 2) + (v.localService ? 0 : 1);
    this.voices.set((this.synth?.getVoices() ?? []).filter((v) => /^pt/i.test(v.lang)).sort((a, b) => score(a) - score(b)));
  }
}

/** Texto visível da página, em ordem, separado por bloco. Ícones, desenhos e dados pessoais marcados ficam de fora. */
function collect(root: Element): Piece[] {
  const blocks: Piece[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode.textContent!.replace(/\s+/g, ' ').trim(), parent = walker.currentNode.parentElement!;
    if (!text || parent.closest('[aria-hidden="true"], svg, [data-nao-ler]') || !parent.checkVisibility({ visibilityProperty: true })) continue;
    let el = parent;
    while (el !== root && !el.matches('button, .btn') && /^(inline|contents)/.test(getComputedStyle(el).display)) el = el.parentElement!;
    const last = blocks.at(-1);
    if (last?.el === el) last.text += ' ' + text;
    else blocks.push({ el, text });
  }
  return blocks.flatMap(({ el, text }) => split(text.replace(/ ([.,;:!?])/g, '$1')).map((t) => ({ el, text: t })));
}

function split(text: string): string[] {
  const out: string[] = [];
  for (const word of text.split(' ')) {
    const last = out.at(-1);
    if (last === undefined || last.length + word.length >= MAX || (last.length > MAX / 2 && /[.!?;]$/.test(last))) out.push(word);
    else out[out.length - 1] = `${last} ${word}`;
  }
  return out;
}
