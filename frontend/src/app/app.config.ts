import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideRouter, withComponentInputBinding, withHashLocation, withInMemoryScrolling } from '@angular/router';
import { LocationStrategy } from '@angular/common';
import { MemoryLocationStrategy, isEmbedded } from './core/services/memory-location';
import { accountProviders } from './core/account-mode';
import { sessionInterceptor } from './core/services/session.interceptor';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch(), withInterceptors([sessionInterceptor])),
    ...accountProviders,
    provideRouter(routes, withHashLocation(), withComponentInputBinding(), withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    // Dentro de um iframe (prévia), a navegação não depende do endereço do navegador.
    ...(isEmbedded() ? [{ provide: LocationStrategy, useClass: MemoryLocationStrategy }] : []),
  ],
};
