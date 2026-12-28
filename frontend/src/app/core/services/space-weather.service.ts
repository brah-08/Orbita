import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom, timeout } from 'rxjs';

export interface RecentFlare { classType: string; peakTime: string; link: string | null }
export interface SpaceWeather { mode: 'recente'; from: string; to: string; fetchedAt: string; flares: RecentFlare[] }

/** Registros mais recentes do DONKI, só como informação. Eles não mudam a simulação. */
@Injectable({ providedIn: 'root' })
export class SpaceWeatherService {
  private readonly http = inject(HttpClient);
  readonly data = signal<SpaceWeather | null>(null);
  readonly state = signal<'parado' | 'carregando' | 'pronto' | 'indisponivel'>('parado');

  async load(): Promise<void> {
    if (this.state() === 'carregando' || this.state() === 'pronto') return;
    this.state.set('carregando');
    try {
      const r = await firstValueFrom(this.http.get<SpaceWeather>('api/science/space-weather').pipe(timeout(20_000)));
      if (!r?.flares) throw new Error('formato');
      this.data.set(r);
      this.state.set('pronto');
    } catch {
      this.state.set('indisponivel');
    }
  }
}
