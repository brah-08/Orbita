import { HttpBackend } from '@angular/common/http';
import { Provider } from '@angular/core';
import { BrowserAccounts } from './services/browser-accounts';

/** Contas demonstrativas, guardadas só no navegador. Usado por "npm run build:vercel". */
export const BROWSER_ACCOUNTS: boolean = true;
export const accountProviders: Provider[] = [{ provide: HttpBackend, useClass: BrowserAccounts }];
