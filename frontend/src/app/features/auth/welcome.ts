import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { BROWSER_ACCOUNTS } from '../../core/account-mode';
import { GUEST_DAYS } from '../../core/data/destinations';
import { SessionService } from '../../core/services/session.service';
import { SettingsService } from '../../core/services/settings.service';
import { Icon } from '../../shared/icon/icon';
import { AuthShell } from './auth-shell';
import { Opening } from './opening/opening';

/** Primeira tela: entrar, criar conta ou jogar como visitante. */
@Component({
  selector: 'app-welcome',
  imports: [AuthShell, Icon, Opening, RouterLink],
  template: `
    @if (opening()) { <app-opening (done)="opening.set(false)" /> }
    <app-auth-shell [inert]="opening()">
      <h1>Boas-vindas, comandante!</h1>
      <p class="lead">Comande uma base na Lua ou em Marte ao lado da POIA. Como você quer começar?</p>
      <div class="ways">
        <a class="main" routerLink="/login" [queryParams]="volta() ? { volta: volta() } : {}"><app-icon name="lock" [size]="24" /><span><b>Entrar</b>Continue a missão da sua conta.</span><app-icon name="chevron-right" /></a>
        <a routerLink="/cadastro"><app-icon name="user" [size]="24" /><span><b>Criar conta</b>Jogue os 15 dias, converse com a POIA e guarde o progresso.</span><app-icon name="chevron-right" /></a>
        <button type="button" (click)="guest()"><app-icon name="play" [size]="24" /><span><b>Jogar como visitante</b>Experimente até o dia {{ days }}, sem cadastro.</span><app-icon name="chevron-right" /></button>
      </div>
      <p class="hint">{{ local ? 'As contas são demonstrativas. Contas e missões ficam só neste navegador.' : 'No modo visitante, a missão fica só neste navegador.' }} <a href="#/privacidade" target="_blank" rel="noopener noreferrer">Política de Privacidade</a> e <a href="#/termos" target="_blank" rel="noopener noreferrer">Termos de Uso</a>.</p>
    </app-auth-shell>`,
  styleUrl: './auth.scss',
  styles: `
    .ways { display: grid; gap: 0.75rem; margin: 1.75rem 0 1.25rem; }
    .ways > * { display: flex; align-items: center; gap: 1rem; width: 100%; min-height: 76px; padding: 0.8rem 1.1rem; border-radius: 14px; border: 1px solid var(--line); background: var(--surface); color: var(--text); text-align: left; text-decoration: none; }
    .ways > *:hover { border-color: var(--accent); } span { flex: 1; font-size: 0.9375rem; line-height: 1.35; } b { display: block; font-size: 1.125rem; } .ways app-icon:first-child { color: var(--accent-text); }
    .ways > .main { background: var(--accent); border-color: var(--accent); color: var(--on-accent); } .ways > .main:hover { background: color-mix(in srgb, var(--accent) 85%, white); } .ways > .main app-icon { color: inherit; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Welcome {
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);
  private readonly settings = inject(SettingsService);
  /** Vem do endereço: página para onde voltar depois do login. */
  readonly volta = input<string>();
  protected readonly days = GUEST_DAYS;
  protected readonly local = BROWSER_ACCOUNTS;

  /** A abertura toca só quando esta é a primeira tela do acesso, e nunca com menos movimento ou leitura automática ligados. */
  protected readonly opening = signal(
    !this.router.navigated && !this.settings.reduceMotion() && !this.settings.autoRead() && !matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  protected guest(): void {
    this.session.enterAsGuest();
    void this.router.navigateByUrl('/');
  }
}
