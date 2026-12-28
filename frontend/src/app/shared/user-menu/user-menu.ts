import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GUEST_DAYS } from '../../core/data/destinations';
import { MissionStore } from '../../core/services/mission.store';
import { SessionService } from '../../core/services/session.service';
import { Icon } from '../icon/icon';

/** Mostra quem está na conta e permite sair. */
@Component({
  selector: 'app-user-menu',
  imports: [Icon, RouterLink],
  host: { '(document:click)': 'outside($event)', '(keydown.escape)': 'open.set(false)' },
  template: `
    @if (session.user(); as u) {
      <button class="who" type="button" [attr.aria-expanded]="open()" [attr.aria-label]="'Conta de ' + u.displayName" (click)="open.set(!open())"><app-icon name="user" /><span>{{ u.displayName }}</span></button>
      @if (open()) {
        <div class="menu">
          <p><b>{{ u.displayName }}</b>{{ session.guest() ? 'Demonstração até o dia ' + guestDays : u.email }}</p>
          @if (session.guest()) {
            <a routerLink="/cadastro"><app-icon name="user" />Criar conta</a>
            <a routerLink="/login"><app-icon name="lock" />Entrar</a>
            <button type="button" (click)="session.leaveGuest()"><app-icon name="log-out" />Sair do modo visitante</button>
          } @else {
            <a routerLink="/conta" (click)="open.set(false)"><app-icon name="settings" />Minha conta</a>
            <button type="button" [disabled]="leaving()" (click)="leave()"><app-icon name="log-out" />{{ leaving() ? 'Saindo…' : 'Sair' }}</button>
            @if (failed()) { <p class="err" role="alert">{{ failed() }}</p> }
          }
        </div>
      }
    }`,
  styles: `
    :host { position: relative; display: block; }
    .who { display: flex; align-items: center; justify-content: center; gap: 0.5rem; min-width: 44px; height: 44px; padding: 0 0.7rem; border-radius: 10px; border: 1px solid var(--line); background: var(--surface); font-size: 0.9375rem; font-weight: 600; } .who:hover { border-color: var(--accent); }
    .who span { max-width: 14ch; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .menu { position: absolute; z-index: 40; right: 0; top: 50px; width: max-content; min-width: 220px; max-width: min(300px, calc(100vw - 1.5rem)); padding: 0.5rem; border-radius: 12px; background: var(--surface); border: 1px solid var(--line); box-shadow: var(--shadow); }
    p { padding: 0.5rem 0.7rem 0.7rem; font-size: 0.875rem; color: var(--text-2); overflow-wrap: anywhere; } b { display: block; color: var(--text); font-size: 1rem; } .err { color: var(--bad); }
    .menu a, .menu button { display: flex; align-items: center; gap: 0.7rem; width: 100%; min-height: 46px; padding: 0 0.7rem; border-radius: 8px; color: var(--text); text-decoration: none; font-weight: 550; } .menu a:hover, .menu button:hover { background: var(--surface-2); }
    @media (max-width: 900px) { .who span { display: none; } .who { padding: 0; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserMenu {
  protected readonly guestDays = GUEST_DAYS;
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly mission = inject(MissionStore);
  protected readonly session = inject(SessionService);
  protected readonly open = signal(false);
  protected readonly leaving = signal(false);
  protected readonly failed = signal('');

  protected outside(e: MouseEvent): void {
    if (!this.el.contains(e.target as Node)) this.open.set(false);
  }

  protected async leave(): Promise<void> {
    this.leaving.set(true);
    this.failed.set('');
    try {
      if (!(await this.mission.flush())) throw new Error('unsaved');
      await this.session.logout();
    } catch {
      this.failed.set('O servidor não respondeu, então a conta continua aberta. Tente de novo.');
      this.leaving.set(false);
    }
  }
}
