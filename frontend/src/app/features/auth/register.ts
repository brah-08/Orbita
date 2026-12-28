import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BROWSER_ACCOUNTS } from '../../core/account-mode';
import { LGPD_URL } from '../../core/data/legal';
import { SessionService, apiError, errorText } from '../../core/services/session.service';
import { confirmError, emailError, nameError, passwordError } from '../../core/validation';
import { Field } from '../../shared/field';
import { Icon } from '../../shared/icon/icon';
import { AuthShell } from './auth-shell';
import { GuardianDemo } from './guardian-demo';

@Component({
  selector: 'app-register',
  imports: [AuthShell, Field, FormsModule, RouterLink, Icon, GuardianDemo],
  template: `
    @if (done(); as d) {
      <app-auth-shell back="/entrada" image="rosto-feliz" alt="POIA feliz" [bust]="true">
        <h1>Cadastro realizado!</h1>
        @if (d.status === 'ativa') { <p class="lead">Sua conta está pronta, {{ name().trim() }}. {{ session.guest() ? 'Entre para continuar a sua missão.' : 'Entre para escolher o destino da missão.' }}</p> }
        @else { <p class="lead">Guardamos o pedido de conta de {{ name().trim() }}.</p><app-guardian-demo [token]="d.guardianToken" /> }
        <div class="acts"><a class="btn btn-main" routerLink="/login">Ir para o login</a></div>
      </app-auth-shell>
    } @else {
      <app-auth-shell back="/entrada">
        <h1>Criar conta</h1>
        <p class="lead">Pedimos só o necessário para guardar a sua missão.</p>
        @if (local) { <p class="note demo"><app-icon name="info" /><span><b>Conta demonstrativa.</b> Ela fica guardada só neste navegador e não abre em outro aparelho. Não use uma senha que você já usa em outro lugar.</span></p> }
        @if (session.guest()) { <p class="note"><app-icon name="play" />A missão que você começou como visitante continua na conta nova, assim que você entrar.</p> }
        <form (ngSubmit)="submit()" novalidate>
          <app-field name="displayName" label="Nome de exibição" hint="Pode ser um apelido. Não precisa ser o nome completo." autocomplete="nickname" [max]="30" [(value)]="name" [error]="show(errors().name)" />
          <app-field name="email" label="E-mail" type="email" autocomplete="username" [max]="120" [(value)]="email" [error]="show(errors().email)" />
          <app-field name="password" label="Senha" type="password" hint="Pelo menos 8 caracteres." autocomplete="new-password" [(value)]="password" [error]="show(errors().password)" />
          <app-field name="confirm" label="Confirmar senha" type="password" autocomplete="new-password" [(value)]="confirm" [error]="show(errors().confirm)" />

          <fieldset>
            <legend>Quem vai usar esta conta?</legend>
            <div class="ages">
              <label><input type="radio" name="age" value="adulto" [checked]="age() === 'adulto'" (change)="age.set('adulto')" />Tenho 18 anos ou mais</label>
              <label><input type="radio" name="age" value="menor" [checked]="age() === 'menor'" (change)="age.set('menor')" />Tenho menos de 18 anos</label>
            </div>
            @if (show(errors().age)) { <p class="err">{{ errors().age }}</p> }
            @else if (age() === 'menor') { <p class="hint">Antes do primeiro acesso, mãe, pai ou responsável legal vai precisar autorizar. As caixas abaixo não substituem essa autorização.</p> }
          </fieldset>

          <div class="docs">
            <section>
              <h2>Termos de Uso</h2>
              <label class="check"><input type="checkbox" name="terms" [checked]="terms()" (change)="terms.set(!terms())" /><span>Li e aceito os <a href="#/termos" target="_blank" rel="noopener noreferrer">Termos de Uso do ORBITA</a>.</span></label>
              @if (show(errors().terms)) { <p class="err">{{ errors().terms }}</p> }
            </section>
            <section>
              <h2>Política de Privacidade e LGPD</h2>
              <label class="check"><input type="checkbox" name="privacy" [checked]="privacy()" (change)="privacy.set(!privacy())" /><span>Li e estou ciente da <a href="#/privacidade" target="_blank" rel="noopener noreferrer">Política de Privacidade do ORBITA</a> e da <a [href]="lgpd" target="_blank" rel="noopener noreferrer">Lei Geral de Proteção de Dados (LGPD)</a>.</span></label>
              @if (show(errors().privacy)) { <p class="err">{{ errors().privacy }}</p> }
            </section>
          </div>

          @if (tried() && invalid()) { <p class="note bad" role="alert"><app-icon name="triangle-alert" />Confira os campos marcados.</p> }
          @if (error()) { <p class="note bad" role="alert"><app-icon name="triangle-alert" />{{ error() }}</p> }
          <button class="btn btn-main btn-block" type="submit" [disabled]="busy()">{{ busy() ? 'Criando conta…' : 'Criar conta' }}</button>
        </form>
        <p class="switch">Já tem conta? <a routerLink="/login">Entrar</a></p>
        <p class="other"><a routerLink="/entrada">Ver outras opções</a></p>
      </app-auth-shell>
    }`,
  styleUrl: './auth.scss',
  styles: `.other a { display: inline-block; padding: 0.6rem 0; }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Register {
  protected readonly session = inject(SessionService);
  protected readonly local = BROWSER_ACCOUNTS;
  protected readonly lgpd = LGPD_URL;
  protected readonly name = signal('');
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly confirm = signal('');
  protected readonly age = signal<'adulto' | 'menor' | null>(null);
  protected readonly terms = signal(false);
  protected readonly privacy = signal(false);
  protected readonly tried = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly done = signal<Awaited<ReturnType<SessionService['register']>> | null>(null);

  protected readonly errors = computed(() => ({
    name: nameError(this.name()),
    email: emailError(this.email()),
    password: passwordError(this.password()),
    confirm: confirmError(this.confirm(), this.password()),
    age: this.age() ? '' : 'Escolha uma das opções.',
    terms: this.terms() ? '' : 'Para criar a conta, leia e aceite os Termos de Uso.',
    privacy: this.privacy() ? '' : 'Para criar a conta, leia a Política de Privacidade e marque esta caixa.',
  }));
  protected readonly invalid = computed(() => Object.values(this.errors()).some(Boolean));
  protected readonly show = (message: string) => (this.tried() ? message : '');

  protected async submit(): Promise<void> {
    this.tried.set(true);
    this.error.set('');
    if (this.busy()) return;
    if (this.invalid()) {
      setTimeout(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    this.busy.set(true);
    try {
      this.done.set(await this.session.register(
        { displayName: this.name().trim(), email: this.email().trim(), password: this.password(), passwordConfirmation: this.confirm(), ageGroup: this.age()! },
        { termos: this.terms(), privacidade: this.privacy() },
      ));
      this.password.set('');
      this.confirm.set('');
      scrollTo({ top: 0 });
    } catch (e) {
      this.error.set(errorText(apiError(e).code));
    } finally {
      this.busy.set(false);
    }
  }
}
