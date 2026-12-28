import { Injectable } from '@angular/core';

/** localStorage com proteção: em janelas privadas o jogo continua, só não guarda o progresso. */
@Injectable({ providedIn: 'root' })
export class StorageService {
  read<T>(key: string): T | null {
    try {
      const raw = localStorage.getItem(`orbita.${key}`);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }

  write(key: string, value: unknown): void {
    try {
      localStorage.setItem(`orbita.${key}`, JSON.stringify(value));
    } catch {
      /* armazenamento indisponível */
    }
  }

  remove(key: string): void {
    try {
      localStorage.removeItem(`orbita.${key}`);
    } catch {
      /* armazenamento indisponível */
    }
  }
}
