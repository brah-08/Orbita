import { Injectable, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';

const inMission = (url: string) => url.startsWith('/missao');

/** Lembra as telas visitadas para o botão Voltar. Não mexe na missão, que é salva a cada avanço. */
@Injectable({ providedIn: 'root' })
export class BackService {
  private readonly router = inject(Router);
  private readonly visited: string[] = [];

  constructor() {
    this.router.events.subscribe((e) => {
      if (!(e instanceof NavigationEnd)) return;
      const url = e.urlAfterRedirects;
      if (this.visited.at(-2) === url) this.visited.pop(); // voltou, por aqui ou pelo navegador
      else if (this.visited.at(-1) !== url) this.visited.push(url);
    });
  }

  /** Sem tela anterior, como depois de recarregar a página, usa o destino indicado. */
  go(fallback: string): void {
    const previous = this.visited.at(-2);
    // Da Central para fora dela, volta sempre ao início: o briefing começaria a missão de novo.
    // E, no fim da demonstração, a Central está bloqueada para o visitante.
    const at = this.router.url, skip = at.startsWith('/continuar') || (inMission(at) && !inMission(previous ?? ''));
    if (!previous && this.newTab()) window.close(); // devolve a pessoa à aba de onde ela abriu o documento
    void this.router.navigateByUrl(previous && !skip ? previous : fallback);
  }

  private newTab(): boolean {
    return history.length === 1 && /^\/(termos|privacidade|responsavel)/.test(this.router.url);
  }
}
