import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ActionPreview } from '../../../core/models/mission.model';
import { EffectsList } from '../../../shared/effects/effects-list';
import { Icon } from '../../../shared/icon/icon';

/** Uma ação: resumo de ganhos e custos, detalhes ao abrir e botão para confirmar. */
@Component({
  selector: 'app-action-card',
  imports: [Icon, EffectsList],
  template: `
    @let p = preview();
    <article [class.open]="open()" [class.off]="!p.available">
      <button class="head" type="button" [attr.aria-expanded]="open()" (click)="toggle.emit()">
        <app-icon [name]="p.available ? p.action.icon : 'lock'" [size]="22" />
        <span class="t"><b>{{ p.action.title }}</b>
          @if (p.recommended) { <span class="tip">Ajuda no problema de agora</span> }
          @if (!p.available) { <span class="why">{{ p.blockedReason }}</span> }
        </span>
        <app-icon class="chev" name="chevron-right" [size]="18" />
      </button>
      @if (open()) {
        <div class="more">
          <p>{{ p.action.description }}</p>
          <app-effects [effects]="p.effects" [target]="p.targetModule" />
          @if (p.later) { <div class="later"><app-icon name="clock" [size]="16" /><span>Daqui a {{ p.later.days }} dias:</span><app-effects [effects]="p.later.effects" /></div> }
          <p class="line"><b>Atenção:</b> {{ p.action.consequence }}</p>
          <p class="line"><b>Tempo:</b> {{ p.action.time }}</p>
          @if (p.repeated) { <p class="line rep">Você fez isso ontem. Repetir rende menos.</p> }
          @if (p.available) { <button class="btn btn-main btn-block" type="button" (click)="confirm.emit()">Confirmar: {{ p.action.title.toLowerCase() }}</button> }
        </div>
      } @else if (p.available) {
        <div class="mini"><app-effects [effects]="p.effects" [target]="p.targetModule" />
          @if (p.later) { <div class="later"><app-icon name="clock" [size]="16" /><span>Em {{ p.later.days }} dias:</span><app-effects [effects]="p.later.effects" /></div> }</div>
      }
    </article>`,
  styles: `
    article { border: 1px solid var(--line); border-radius: 12px; background: var(--bg); } article.open { border-color: var(--accent); }
    .head { width: 100%; display: flex; align-items: center; gap: 0.75rem; text-align: left; padding: 0.7rem 0.8rem; min-height: 48px; } .head > app-icon:first-child { color: var(--accent-text); }
    .t { flex: 1; } .t b { display: block; font-weight: 600; } .tip { font-size: 0.8125rem; color: var(--warn); font-weight: 600; } .why { font-size: 0.8125rem; color: var(--text-2); }
    .off .head b, .off .head app-icon { color: var(--text-2); } .chev { transition: transform 0.15s; color: var(--text-2); } .open .chev { transform: rotate(90deg); }
    .mini { display: grid; gap: 0.4rem; padding: 0 0.8rem 0.75rem 2.9rem; margin-top: -0.2rem; }
    .more { padding: 0 0.8rem 0.9rem; display: grid; gap: 0.7rem; font-size: 0.9375rem; } .line { color: var(--text-2); } .line b { color: var(--text); } .rep { color: var(--warn); }
    .later { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem; font-size: 0.875rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActionCard {
  readonly preview = input.required<ActionPreview>();
  readonly open = input(false);
  readonly toggle = output<void>();
  readonly confirm = output<void>();
}
