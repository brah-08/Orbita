import { LocationStrategy } from '@angular/common';
import { Injectable } from '@angular/core';

export function isEmbedded(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

/** Guarda a rota na memória, sem usar o histórico do navegador. */
@Injectable()
export class MemoryLocationStrategy extends LocationStrategy {
  private stack: { url: string; state: unknown }[] = [{ url: '/', state: null }];

  path(): string { return this.stack.at(-1)!.url; }
  prepareExternalUrl(internal: string): string { return '#' + internal; }
  getState(): unknown { return this.stack.at(-1)!.state; }
  pushState(state: unknown, _title: string, url: string, query: string): void { this.stack.push({ url: url + (query && '?' + query), state }); }
  replaceState(state: unknown, _title: string, url: string, query: string): void { this.stack[this.stack.length - 1] = { url: url + (query && '?' + query), state }; }
  forward(): void { /* sem histórico para avançar */ }
  back(): void { if (this.stack.length > 1) this.stack.pop(); }
  onPopState(): void { /* não há eventos do navegador */ }
  getBaseHref(): string { return ''; }
}
