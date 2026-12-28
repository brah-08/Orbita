import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { eventImpact, impactFactor, optionBlocked, solarToday } from '../../../core/engine/engine';
import { sourceById } from '../../../core/data/sources';
import { MissionStore } from '../../../core/services/mission.store';
import { PoiaService } from '../../../core/services/poia.service';
import { EffectsList } from '../../../shared/effects/effects-list';
import { Icon } from '../../../shared/icon/icon';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-event-card',
  imports: [Icon, EffectsList, DatePipe],
  template: `
    @if (mission.event(); as e) {
      <div class="banner"><app-icon [name]="e.icon" [size]="34" /><h2>{{ e.title }}</h2></div>
      <div class="in">
        <p>{{ e.description }}</p>
        @if (solar(); as sun) { <p class="real"><b>Registro real da NASA:</b> em {{ sun.date | date: 'dd/MM/yyyy' : 'UTC' }}, o DONKI anotou uma erupção {{ sun.strongest }}. O efeito na base é uma regra do jogo.</p> }
        <div class="impact"><h3>Impacto na base</h3><app-effects [effects]="impact()" />
          @if (reduced()) { <p class="ok"><app-icon name="umbrella" [size]="16" />Reduzido porque a base estava preparada.</p> }
          @if (e.ongoing; as o) { <p><app-icon name="clock" [size]="16" />{{ o.label }} por {{ o.daysLeft }} dias: os painéis produzem menos.</p> }
        </div>
        <details><summary>A ciência por trás</summary><p>{{ e.science }}</p>@if (source(); as s) { <a [href]="s.url" target="_blank" rel="noopener">{{ s.title }}</a> }</details>
        <button class="btn btn-line btn-block ask" type="button" (click)="askPoia()"><app-icon name="message-circle" [size]="18" />Pedir explicação à POIA</button>

        <h3 id="opt">O que vamos fazer?</h3>
        <div role="radiogroup" aria-labelledby="opt" class="opts">
          @for (o of options(); track o.option.id) {
            <button type="button" role="radio" [attr.aria-checked]="choice() === o.option.id" [disabled]="!!o.blocked" (click)="choice.set(o.option.id)">
              <span class="dot"></span>
              <span class="c"><b>{{ o.option.title }}</b>
                @if (mission.state()!.comm.recommendedOption === o.option.id) { <span class="earth">Sugestão da Terra</span> }
                <span class="d">{{ o.blocked ?? o.option.description }}</span>
                <app-effects [effects]="o.option.effects" />
                @if (o.option.ongoing; as g) { <span class="d">Continua por {{ g.daysLeft }} dias: {{ g.label.toLowerCase() }}.</span> }
                @if (o.option.later; as l) { <span class="d">Amanhã: {{ l.label }}.</span> }
              </span>
            </button>
          }
        </div>
        <button class="btn btn-main btn-block" type="button" [disabled]="!choice()" (click)="decide()">{{ choice() ? 'Confirmar decisão' : 'Escolha uma alternativa' }}</button>
      </div>
    }`,
  styles: `
    :host { display: block; }
    .banner { display: flex; align-items: center; gap: 0.9rem; padding: 1.1rem 1.25rem; background: var(--amber); color: #14243a; } h2 { font-size: 1.15rem; }
    .in { padding: 1.1rem 1.25rem; display: grid; gap: 1rem; } h3 { font-size: 1rem; }
    .impact { display: grid; gap: 0.5rem; } .impact p { display: flex; gap: 0.4rem; align-items: center; font-size: 0.875rem; } .ok { color: var(--good); }
    .real { font-size: 0.875rem; background: var(--surface-2); padding: 0.7rem 0.9rem; border-radius: 10px; }
    details { border-block: 1px solid var(--line); padding: 0.3rem 0; } summary { font-weight: 600; cursor: pointer; min-height: 40px; display: list-item; align-content: center; } details p { margin: 0.2rem 0 0.4rem; } details a { font-size: 0.875rem; display: inline-block; margin-bottom: 0.5rem; }
    .ask { min-height: 44px; }
    .opts { display: grid; gap: 0.5rem; } .opts button { display: flex; gap: 0.75rem; text-align: left; border: 1px solid var(--line); border-radius: 12px; padding: 0.8rem; background: var(--bg); } .opts button:hover:not(:disabled) { border-color: var(--accent); }
    .opts [aria-checked='true'] { border-color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); } .opts :disabled { opacity: 0.6; }
    .dot { flex: none; width: 20px; height: 20px; border-radius: 50%; border: 2px solid var(--text-2); margin-top: 0.15rem; } [aria-checked='true'] .dot { border: 6px solid var(--accent); }
    .c { display: grid; gap: 0.35rem; } .d { font-size: 0.9rem; color: var(--text-2); } .earth { font-size: 0.8125rem; font-weight: 600; color: var(--accent-text); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EventCard {
  protected readonly mission = inject(MissionStore);
  private readonly poia = inject(PoiaService);
  protected readonly choice = signal<string | null>(null);

  protected readonly impact = computed(() => eventImpact(this.mission.state()!, this.mission.event()!));
  protected readonly reduced = computed(() => impactFactor(this.mission.state()!) < 1);
  protected readonly source = computed(() => sourceById(this.mission.event()?.sourceId ?? ''));
  protected readonly solar = computed(() => {
    const sun = solarToday(this.mission.state()!);
    return this.mission.event()?.id === 'lua-radiacao' && sun.strongest ? sun : null;
  });
  protected readonly options = computed(() =>
    this.mission.event()!.options.map((option) => ({ option, blocked: optionBlocked(this.mission.state()!, option.effects) })));

  protected askPoia(): void {
    this.poia.open('O que este evento significa e o que cada alternativa ganha e custa?');
  }

  protected decide(): void {
    const id = this.choice();
    if (id) this.mission.respond(id);
  }
}
