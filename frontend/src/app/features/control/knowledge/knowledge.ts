import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { KNOWLEDGE, KnowledgeCard } from '../../../core/data/knowledge';
import { sourceById } from '../../../core/data/sources';
import { MissionStore } from '../../../core/services/mission.store';
import { PoiaService } from '../../../core/services/poia.service';
import { Icon } from '../../../shared/icon/icon';
import { SourcesList } from './sources-list';

@Component({
  selector: 'app-knowledge',
  imports: [Icon, SourcesList],
  template: `
    <div class="page">
      <h1>Centro de conhecimento</h1>
      <p class="page-lead">A ciência por trás da sua missão. Você já leu {{ read().length }} de {{ cards.length }} temas.</p>
      <div class="grid">
        <ul>
          @for (c of cards; track c.id) {
            <li><button type="button" [class.on]="card().id === c.id" [attr.aria-pressed]="card().id === c.id" (click)="open(c)"><app-icon [name]="c.icon" [size]="22" /><span>{{ c.title }}@if (met().has(c.id)) { <small>Apareceu na missão</small> }</span>@if (read().includes(c.id)) { <app-icon class="ok" name="check" [size]="18" /><span class="sr-only">Lido</span> }</button></li>
          }
        </ul>
        @let k = card();
        <article class="panel" id="tema" tabindex="-1">
          <div class="art"><app-icon [name]="k.icon" [size]="60" /><h2>{{ k.title }}</h2><img src="poia/rosto-curiosa.webp" width="586" height="640" alt="POIA curiosa" /></div>
          <p class="big">{{ k.explanation }}</p>
          <div><h3>Você sabia?</h3><p>{{ k.curiosity }}</p></div>
          <div><h3>No jogo</h3><p>{{ k.inGame }}</p></div>
          <button class="btn btn-main" type="button" (click)="poia.open(k.question)"><app-icon name="message-circle" [size]="18" />Perguntar à POIA: {{ k.question }}</button>
          <p class="src">Fontes: @for (s of sources(); track s.id) { <a [href]="s.url" target="_blank" rel="noopener">{{ s.title }}</a>{{ $last ? '.' : '; ' }} }</p>
        </article>
      </div>
      <section class="all"><h2>Dados e fontes científicas</h2><app-sources-list /></section>
    </div>`,
  styles: `
    .grid { display: grid; grid-template-columns: 290px 1fr; gap: 1.25rem; margin-top: 1.25rem; align-items: start; } ul { display: grid; gap: 0.25rem; }
    li button { display: flex; align-items: center; gap: 0.75rem; width: 100%; min-height: 52px; padding: 0.4rem 0.9rem; border-radius: 10px; text-align: left; font-weight: 600; } li button:hover { background: var(--surface); } li .on { background: var(--surface); box-shadow: inset 4px 0 0 var(--accent); } li app-icon { color: var(--accent-text); } small { display: block; font-weight: 400; font-size: 0.8125rem; color: var(--warn); } .ok { margin-left: auto; color: var(--good); }
    article { padding: 0 1.75rem 1.5rem; display: grid; gap: 1.2rem; overflow: hidden; } .art { margin: 0 -1.75rem; padding: 1.5rem 1.75rem; display: flex; align-items: center; gap: 1.25rem; background: var(--ocean-blue); color: var(--space-white); } .art img { width: 104px; height: auto; margin: -0.6rem 0 -0.6rem auto; } .art app-icon { color: var(--amber); } h2 { font-size: 1.4rem; } h3 { font-size: 1rem; }
    .big { font-size: 1.125rem; max-width: 62ch; } article p { max-width: 68ch; } .btn { justify-self: start; text-align: left; } .src { font-size: 0.875rem; color: var(--text-2); }
    .all { margin-top: 3rem; } .all h2 { font-size: 1.15rem; }
    @media (max-width: 860px) { .grid { grid-template-columns: 1fr; } ul { grid-template-columns: 1fr 1fr; } li button { padding-inline: 0.6rem; font-size: 0.875rem; background: var(--surface); height: 100%; } .btn { justify-self: stretch; } article { padding-inline: 1.1rem; } .art { margin-inline: -1.1rem; padding: 1.1rem; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Knowledge {
  private readonly mission = inject(MissionStore);
  protected readonly poia = inject(PoiaService);
  protected readonly cards = KNOWLEDGE;
  protected readonly card = signal<KnowledgeCard>(KNOWLEDGE.find((k) => k.id === this.mission.state()?.destination) ?? KNOWLEDGE[0]);
  protected readonly read = computed(() => this.mission.state()?.knowledgeRead ?? []);
  protected readonly met = computed(() => new Set(this.mission.state()?.decisions.filter((d) => d.kind === 'evento').map((d) => d.topic)));
  protected readonly sources = computed(() => this.card().sources.map((s) => sourceById(s)!));

  constructor() {
    this.mission.markRead(this.card().id);
  }

  protected open(c: KnowledgeCard): void {
    this.card.set(c);
    this.mission.markRead(c.id);
    if (matchMedia('(max-width: 860px)').matches) setTimeout(() => document.getElementById('tema')?.scrollIntoView({ block: 'start' }));
  }
}
