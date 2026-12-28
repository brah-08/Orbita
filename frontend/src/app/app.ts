import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { BackService } from './core/services/back.service';
import { isEmbedded } from './core/services/memory-location';
import { ReaderService } from './core/services/reader.service';
import { SettingsService } from './core/services/settings.service';
import { VlibrasService } from './core/services/vlibras.service';
import { ReaderBar } from './shared/accessibility/reader-bar';

@Component({ selector: 'app-root', imports: [RouterOutlet, ReaderBar], template: '<router-outlet /><app-reader-bar />', changeDetection: ChangeDetectionStrategy.OnPush })
export class App {
  protected readonly settings = inject(SettingsService);

  constructor() {
    inject(BackService); // começa a lembrar as telas desde a primeira
    inject(ReaderService);
    inject(VlibrasService);
    if (!isEmbedded()) return;
    // Dentro de um iframe (prévia), os documentos abrem na mesma página, porque uma nova aba perderia o endereço.
    const router = inject(Router);
    document.addEventListener('click', (e) => {
      const href = (e.target as Element).closest?.('a[href^="#/"]')?.getAttribute('href');
      if (!href) return;
      e.preventDefault();
      void router.navigateByUrl(href.slice(1));
    }, true);
  }
}
