import { Injectable, effect, inject, signal } from '@angular/core';
import { StorageService } from './storage.service';

export type Theme = 'dark' | 'light';
export type TextSize = 'normal' | 'grande' | 'maior';
export type ReadingSpeed = 'devagar' | 'normal' | 'rapida';

interface Settings {
  theme: Theme;
  poiaComments: boolean;
  reduceMotion: boolean;
  textSize: TextSize;
  /** Nome da voz escolhida. Vazio: a primeira em português. */
  voice: string;
  readingSpeed: ReadingSpeed;
  autoRead: boolean;
  vlibras: boolean;
}

const one = <T extends string>(value: unknown, options: readonly T[], fallback: T): T => (options.includes(value as T) ? (value as T) : fallback);

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly storage = inject(StorageService);
  private readonly saved = this.storage.read<Partial<Settings>>('settings') ?? {};

  readonly theme = signal<Theme>(this.saved.theme === 'light' ? 'light' : 'dark');
  /** A POIA comenta o fim de cada dia (uma chamada à IA por dia). */
  readonly poiaComments = signal(this.saved.poiaComments ?? true);
  readonly reduceMotion = signal(this.saved.reduceMotion ?? false);
  readonly textSize = signal<TextSize>(one(this.saved.textSize, ['normal', 'grande', 'maior'], 'normal'));
  readonly voice = signal(String(this.saved.voice ?? ''));
  readonly readingSpeed = signal<ReadingSpeed>(one(this.saved.readingSpeed, ['devagar', 'normal', 'rapida'], 'normal'));
  /** Lê cada página assim que ela abre. */
  readonly autoRead = signal(this.saved.autoRead === true);
  readonly vlibras = signal(this.saved.vlibras === true);

  constructor() {
    effect(() => {
      const root = document.documentElement;
      root.dataset['theme'] = this.theme();
      root.dataset['text'] = this.textSize();
      root.classList.toggle('calm', this.reduceMotion());
      this.save();
    });
  }

  save(): void {
    this.storage.write('settings', {
      theme: this.theme(), poiaComments: this.poiaComments(), reduceMotion: this.reduceMotion(), textSize: this.textSize(),
      voice: this.voice(), readingSpeed: this.readingSpeed(), autoRead: this.autoRead(), vlibras: this.vlibras(),
    } satisfies Settings);
  }

  toggleTheme(): void {
    this.theme.update((t) => (t === 'dark' ? 'light' : 'dark'));
  }
}
