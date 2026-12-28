import { Injectable, inject, signal } from '@angular/core';
import { isEmbedded } from './memory-location';
import { MissionStore } from './mission.store';
import { SettingsService } from './settings.service';

const APP = 'https://vlibras.gov.br/app';

declare global {
  interface Window {
    VLibrasWidget?: { open?: () => void };
    VLibras?: { Widget: new (options: { rootPath: string; position: 'L' | 'R' }) => unknown };
  }
}

/**
 * VLibras, o tradutor de Libras do governo federal. Só é baixado quando a pessoa liga.
 * Com a janela dele aberta, um clique em um texto traduz em vez de acionar; o próprio VLibras oferece um botão para acionar.
 */
@Injectable({ providedIn: 'root' })
export class VlibrasService {
  private readonly settings = inject(SettingsService);
  private readonly mission = inject(MissionStore);
  readonly state = signal<'desligado' | 'carregando' | 'ligado'>('desligado');
  readonly problem = signal('');

  constructor() {
    if (this.settings.vlibras()) this.load();
  }

  turnOn(): void {
    this.settings.vlibras.set(true);
    this.load();
  }

  /** O VLibras não oferece como desligar, então a página recarrega sem ele. */
  async turnOff(): Promise<void> {
    this.problem.set('');
    if (!(await this.mission.flush())) return this.problem.set('Seu último avanço ainda não foi salvo. Tente desligar daqui a pouco.');
    this.settings.vlibras.set(false);
    this.settings.save();
    try {
      for (const key of Object.keys(localStorage)) if (key.startsWith('@vlibras')) localStorage.removeItem(key);
    } catch {
      /* armazenamento indisponível */
    }
    location.reload();
  }

  private load(): void {
    if (this.state() !== 'desligado') return;
    this.state.set('carregando');
    this.problem.set('');
    const script = document.createElement('script');
    script.src = `${APP}/vlibras-plugin.js`;
    script.onload = () => {
      this.state.set('ligado');
      addEventListener('click', beforeVlibras, true);
      document.documentElement.classList.add('libras'); // abre espaço à direita, para a janela não cobrir a página
      if (window.VLibras) new window.VLibras.Widget({ rootPath: APP, position: 'R' });
      window.VLibrasWidget?.open?.();
    };
    script.onerror = () => {
      script.remove();
      this.settings.vlibras.set(false);
      this.state.set('desligado');
      this.problem.set(isEmbedded()
        ? 'O VLibras não abre nesta prévia, que bloqueia conteúdo de outros sites. Ele funciona no site publicado.'
        : 'Não foi possível carregar o VLibras. Confira a internet, desligue bloqueadores de anúncios nesta página e tente de novo.');
    };
    document.body.append(script);
  }
}

/** Dois ajustes feitos antes de o VLibras receber o clique. */
function beforeVlibras(e: Event): void {
  if (!(e.target instanceof HTMLElement)) return;
  // Botão só com ícone não tem texto para traduzir: esta classe faz o VLibras deixar o clique passar.
  const button = e.target.closest<HTMLElement>('button, a');
  button?.classList.toggle('vlibras-links', !button.innerText.trim());
  // Ao clicar no texto de uma opção, o VLibras marca a primeira opção do grupo, e não a clicada. Aqui a marcação é desfeita e vale a opção certa.
  const label = e.target;
  if (!(label instanceof HTMLLabelElement) || !label.control) return;
  const before = [...(label.parentElement?.querySelectorAll<HTMLInputElement>('input[type="radio"], input[type="checkbox"]') ?? [])].map((input) => ({ input, checked: input.checked }));
  setTimeout(() => {
    if (!e.defaultPrevented) return; // o VLibras não interferiu
    for (const { input, checked } of before) input.checked = checked;
    label.control?.click();
  });
}
