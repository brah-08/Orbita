import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MISSION_DAYS } from '../../../core/data/destinations';
import { archiveDay } from '../../../core/data/solar-archive';
import { eventById } from '../../../core/engine/events';
import { isEmbedded } from '../../../core/services/memory-location';
import { MissionStore } from '../../../core/services/mission.store';
import { SpaceWeatherService } from '../../../core/services/space-weather.service';
import { EffectsList } from '../../../shared/effects/effects-list';
import { Icon } from '../../../shared/icon/icon';

@Component({
  selector: 'app-events',
  imports: [Icon, EffectsList, RouterLink, DatePipe],
  template: `
    @if (mission.state(); as s) {
      <div class="page">
        <h1>Eventos</h1>
        @if (mission.event(); as e) {
          <a class="now" routerLink="/missao/visao-geral"><app-icon [name]="e.icon" [size]="26" /><span><b>{{ e.title }}</b>Aguardando a sua decisão</span><app-icon name="chevron-right" /></a>
        }
        <div class="cols">
          <section>
            <h2>O que já aconteceu</h2>
            <ol>
              @for (l of log(); track l.day) {
                <li><span class="d">Dia {{ l.day }}</span><div><h3><app-icon [name]="l.event.icon" [size]="20" />{{ l.event.title }}</h3>
                  @if (l.choice) { <p>Você escolheu: <b>{{ l.choice }}</b></p><app-effects [effects]="l.delta!" /> }
                  <p class="muted">{{ l.event.science }}</p></div></li>
              } @empty { <li class="muted">Nenhum imprevisto até agora.</li> }
            </ol>
          </section>
          <aside>
            <section class="panel">
              <h2>O Sol nesta missão</h2>
              <p class="muted">Cada dia usa um dia real do arquivo DONKI, da NASA (abril e maio de 2026).</p>
              <ol class="sun" aria-label="Nível do Sol por dia">
                @for (d of sun(); track d.day) { <li [class]="d.level" [class.today]="d.day === s.day"><span class="bar"></span><small>{{ d.day }}</small><span class="sr-only">{{ d.known ? 'Sol ' + d.level : 'ainda não previsto' }}</span></li> }
              </ol>
              <p class="legend"><span class="calmo">Calmo</span><span class="moderado">Moderado</span><span class="forte">Forte</span></p>
              @if (mission.solarToday(); as t) { <p>Registro usado neste dia: <b>{{ t.date | date: 'dd/MM/yyyy' : 'UTC' }}</b>. @if (t.strongest) { Erupção mais forte: <a [href]="t.link" target="_blank" rel="noopener">{{ t.strongest }}</a>. } @else { Nenhuma erupção listada. }</p> }
              <p class="muted fine">As letras C, M e X indicam a força da erupção. X é a mais forte. Isso não mede a dose de radiação na base.</p>
            </section>
            <section class="panel">
              <h2>O Sol de verdade, agora</h2>
              @switch (weather.state()) {
                @case ('pronto') {
                  @let w = weather.data()!;
                  <p class="muted">Erupções dos últimos 30 dias, consultadas no DONKI em {{ w.fetchedAt | date: 'dd/MM, HH:mm' }}. Não mudam o jogo.</p>
                  <ul class="flares">@for (f of w.flares; track $index) { <li><b>{{ f.classType }}</b><span>{{ f.peakTime | date: 'dd/MM HH:mm' : 'UTC' }} (hora universal)</span>@if (f.link) { <a [href]="f.link" target="_blank" rel="noopener">Ver registro</a> }</li> } @empty { <li>O Sol está calmo: nenhuma erupção registrada neste período.</li> }</ul>
                }
                @case ('indisponivel') { 
                  @if (preview) { <p class="muted">Esta prévia não consegue consultar a NASA. No site publicado, aparecem aqui as erupções dos últimos 30 dias.</p> }
                  @else { <p class="muted">A NASA não respondeu agora. O jogo continua com os dados de arquivo.</p><button class="btn btn-line" type="button" (click)="weather.load()">Tentar de novo</button> }
                }
                @default { <p class="muted" role="status">Consultando a NASA…</p> }
              }
            </section>
          </aside>
        </div>
      </div>
    }`,
  styles: `
    .cols { display: grid; grid-template-columns: 1.3fr 1fr; gap: 2rem; margin-top: 1.25rem; align-items: start; } h2 { font: 650 1.0625rem var(--body); margin-bottom: 0.7rem; } h3 { font-size: 1rem; display: flex; gap: 0.5rem; } h3 app-icon { color: var(--warn); }
    .now { display: flex; align-items: center; gap: 1rem; background: var(--amber); color: #14243a; border-radius: 12px; padding: 0.9rem 1.1rem; text-decoration: none; margin-top: 1rem; } .now span { flex: 1; } .now b { display: block; }
    section > ol:not(.sun) > li { display: grid; grid-template-columns: 4rem 1fr; gap: 0.75rem; padding: 1rem 0; border-top: 1px solid var(--line); } section > ol > li.muted { display: block !important; } li div { display: grid; gap: 0.45rem; } .d { font-weight: 600; color: var(--accent-text); }
    aside { display: grid; gap: 1.25rem; } .panel { padding: 1.2rem; display: grid; gap: 0.7rem; } .panel h2 { margin: 0; } .fine { font-size: 0.8125rem; }
    .sun { display: flex; align-items: end; gap: 4px; height: 82px; } .sun li { flex: 1; display: grid; justify-items: center; gap: 0.2rem; } .bar { width: 100%; height: 14px; border-radius: 4px 4px 0 0; background: var(--good); } .moderado .bar { height: 32px; background: var(--warn); } .forte .bar { height: 56px; background: var(--bad); } .oculto .bar { height: 6px; background: var(--line); }
    .sun small { font-size: 0.75rem; color: var(--text-2); } .sun .today small { color: var(--text); font-weight: 700; text-decoration: underline; }
    .legend { display: flex; gap: 1rem; font-size: 0.8125rem; } .legend span::before { content: ''; display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 0.35rem; background: var(--good); } .legend .moderado::before { background: var(--warn); } .legend .forte::before { background: var(--bad); }
    .flares li { display: flex; gap: 0.75rem; padding: 0.35rem 0; border-top: 1px solid var(--line); font-size: 0.9375rem; } .flares b { width: 3.2rem; } .flares a { margin-left: auto; }
    @media (max-width: 860px) { .cols { grid-template-columns: 1fr; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Events {
  protected readonly mission = inject(MissionStore);
  protected readonly weather = inject(SpaceWeatherService);
  protected readonly preview = isEmbedded();

  protected readonly log = computed(() => {
    const s = this.mission.state()!;
    return [...s.eventLog].reverse().map((l) => {
      const event = eventById(l.eventId)!;
      const decision = s.decisions.find((d) => d.kind === 'evento' && d.day === l.day);
      return { day: l.day, event, choice: decision?.choice, delta: decision?.delta };
    });
  });

  /** Mostra os dias passados, hoje e a previsão de amanhã. O resto fica oculto. */
  protected readonly sun = computed(() => {
    const s = this.mission.state()!;
    return Array.from({ length: MISSION_DAYS }, (_, i) => {
      const known = i + 1 <= s.day + 1;
      return { day: i + 1, known, level: known ? archiveDay(s.solarStart + i).level : 'oculto' };
    });
  });

  constructor() {
    void this.weather.load();
  }
}
