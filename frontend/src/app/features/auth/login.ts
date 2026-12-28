import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SessionService, apiError, errorText } from '../../core/services/session.service';
import { emailError } from '../../core/validation';
import { Field } from '../../shared/field';
import { Icon } from '../../shared/icon/icon';
import { AuthShell } from './auth-shell';
import { GuardianDemo } from './guardian-demo';

@Component({
  selector: 'app-login',
  imports: [AuthShell, Field, FormsModule, RouterLink, Icon, GuardianDemo],
  template: `
    <app-auth-shell back="/entrada">
      <h1>Boas-vindas de volta!</h1>
      <p class="lead">Entre na sua conta para continuar a missão com a POIA.</p>
      @if (session.guest()) { <p class="note"><app-icon name="play" />A missão que você começou como visitante vai junto para a sua conta.</p> }
      @if (sessao() === 'expirada') { <p class="note"><app-icon name="clock" />Sua sessão terminou. Entre de novo para continuar de onde parou.</p> }
      <form (ngSubmit)="submit()" novalidate>
        <app-field name="email" label="E-mail" type="email" autocomplete="username" [max]="120" [(value)]="email" [error]="tried() ? emailErr() : ''" />
        <app-field name="password" label="Senha" type="password" autocomplete="current-password" [(value)]="password" [error]="tried() && !password() ? 'Escreva a senha.' : ''" />
        @if (error()) { <p class="note bad" role="alert"><app-icon name="triangle-alert" />{{ error() }}</p> }
        <button class="btn btn-main btn-block" type="submit" [disabled]="busy()">{{ busy() ? 'ENTRANDO…' : 'ENTRAR' }}</button>
      </form>
      @if (guardian(); as token) { <app-guardian-demo [token]="token" /> }
      <p class="switch">Ainda não tem conta? <a routerLink="/cadastro">Criar conta</a></p>
      <p><a routerLink="/recuperar-senha">Esqueci minha senha</a></p>
      <p><a routerLink="/entrada">Ver outras opções</a></p>
    </app-auth-shell>`,
  styleUrl: './auth.scss',
  styles: `p + p > a { display: inline-block; padding: 0.6rem 0; }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  private readonly router = inject(Router);
  protected readonly session = inject(SessionService);
  /** Vêm do endereço: página para onde voltar e motivo da saída. */
  readonly volta = input<string>();
  readonly sessao = input<string>();
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly tried = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly guardian = signal<string | null>(null);
  protected readonly emailErr = () => emailError(this.email());

  protected async submit(): Promise<void> {
    this.tried.set(true);
    this.error.set('');
    this.guardian.set(null);
    if (this.emailErr() || !this.password() || this.busy()) return;
    this.busy.set(true);
    try {
      await this.session.login(this.email().trim(), this.password());
      this.go();
    } catch (e) {
      const { code, guardianToken } = apiError(e);
      if (code === 'GUARDIAN_PENDING') this.guardian.set(guardianToken!);
      else this.error.set(errorText(code));
      this.password.set('');
      this.tried.set(false);
    } finally {
      this.busy.set(false);
    }
  }

  private go(): void {
    const to = this.volta();
    void this.router.navigateByUrl(to && /^\/(?!\/)/.test(to) ? to : '/');
  }
}
