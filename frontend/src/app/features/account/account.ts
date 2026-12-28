import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BROWSER_ACCOUNTS } from '../../core/account-mode';
import { MissionStore } from '../../core/services/mission.store';
import { AccountData, SessionService, apiError, errorText } from '../../core/services/session.service';
import { confirmError, nameError, passwordError } from '../../core/validation';
import { Back } from '../../shared/back/back';
import { DialogDirective } from '../../shared/dialog.directive';
import { Field } from '../../shared/field';
import { Icon } from '../../shared/icon/icon';
import { Logo } from '../../shared/logo/logo';
import { Accessibility } from '../../shared/accessibility/accessibility';
import { UserMenu } from '../../shared/user-menu/user-menu';

const DOC_NAME = { termos: 'Termos de Uso', privacidade: 'Política de Privacidade e LGPD', responsavel: 'Autorização do responsável' };

/** Dados da conta: consultar, corrigir, baixar e apagar. */
@Component({
  selector: 'app-account',
  imports: [Back, Logo, Accessibility, UserMenu, RouterLink, Field, FormsModule, Icon, DialogDirective, DatePipe],
  template: `
    <header><app-back /><a class="home" routerLink="/" aria-label="Ir para o início"><app-logo /></a><div class="tools"><app-accessibility /><app-user-menu /></div></header>
    <main>
      <h1>Minha conta</h1>
      @if (session.user(); as u) { <p class="muted vlibras-links" data-nao-ler>{{ u.email }}</p> }
      @if (local) { <p class="muted">Conta demonstrativa, guardada só neste navegador. Limpar os dados do site também apaga a conta.</p> }

      <form (ngSubmit)="saveName()" novalidate>
        <h2>Nome de exibição</h2>
        <app-field name="displayName" label="Como a central chama você" [max]="30" autocomplete="nickname" [(value)]="name" [error]="nameErr()" />
        @if (nameOk()) { <p class="ok" role="status">Nome salvo.</p> }
        <button class="btn btn-line" type="submit">Salvar nome</button>
      </form>

      <form (ngSubmit)="savePassword()" novalidate>
        <h2>Trocar senha</h2>
        <app-field name="current" label="Senha atual" type="password" autocomplete="current-password" [(value)]="current" [error]="passErr().current" />
        <app-field name="password" label="Nova senha" type="password" hint="Pelo menos 8 caracteres." autocomplete="new-password" [(value)]="password" [error]="passErr().password" />
        <app-field name="confirm" label="Confirmar nova senha" type="password" autocomplete="new-password" [(value)]="confirm" [error]="passErr().confirm" />
        @if (passOk()) { <p class="ok" role="status">{{ local ? 'Senha trocada.' : 'Senha trocada. As outras sessões foram encerradas.' }}</p> }
        <button class="btn btn-line" type="submit">Trocar senha</button>
      </form>

      <section>
        <h2>Seus dados e aceites</h2>
        @if (data(); as d) {
          <p>Conta criada em {{ d.account.createdAt | date: 'dd/MM/yyyy, HH:mm' }}. Faixa de idade informada: {{ d.account.ageGroup === 'menor' ? 'menos de 18 anos' : '18 anos ou mais' }}.</p>
          <ul>@for (c of d.consents; track $index) { <li><app-icon name="check" [size]="18" /><span><b>{{ docName[c.document] }}</b>Versão {{ c.version }}, em {{ c.acceptedAt | date: 'dd/MM/yyyy, HH:mm' }}{{ c.givenBy === 'responsavel-nao-verificado' ? '. Registro demonstrativo, sem verificação de identidade' : '' }}</span></li> }</ul>
        }
        @if (dataErr()) { <p class="err" role="alert">{{ dataErr() }}</p> }
        <div class="acts"><button class="btn btn-line" type="button" (click)="download()"><app-icon name="download" />Baixar meus dados</button><a class="btn btn-line" href="#/privacidade" target="_blank" rel="noopener noreferrer">Política de Privacidade</a><a class="btn btn-line" href="#/termos" target="_blank" rel="noopener noreferrer">Termos de Uso</a></div>
      </section>

      <section>
        <h2>Apagar conta</h2>
        <p>Remove a conta, a missão e os aceites. Não dá para desfazer.</p>
        <div class="acts"><button class="btn danger" type="button" (click)="deleting.set(true)"><app-icon name="trash-2" />Apagar conta</button></div>
      </section>
    </main>

    <dialog [appOpen]="deleting()" (closed)="deleting.set(false)" aria-labelledby="del">
      <form class="in" (ngSubmit)="remove()" novalidate>
        <h2 id="del">Apagar esta conta?</h2>
        <p>Todos os dados serão removidos agora, inclusive o progresso da missão.</p>
        <app-field name="deletePassword" label="Digite a sua senha para confirmar" type="password" autocomplete="current-password" [(value)]="deletePassword" [error]="deleteErr()" />
        <div class="acts"><button class="btn danger" type="submit">Apagar conta</button><button class="btn btn-line" type="button" (click)="deleting.set(false)">Manter conta</button></div>
      </form>
    </dialog>`,
  styles: `
    :host { display: block; min-height: 100dvh; } header { display: flex; gap: 0.75rem; align-items: center; padding: 1rem clamp(1rem, 4vw, 3rem); } .home { width: 170px; min-width: 0; margin-right: auto; } .tools { display: flex; gap: 0.5rem; }
    main { max-width: 640px; margin: 0 auto; padding: 1rem clamp(1rem, 4vw, 2rem) 4rem; } h1 { font-size: clamp(1.5rem, 3vw, 2rem); }
    main > form, section { display: grid; gap: 1rem; margin-top: 2rem; padding-top: 1.75rem; border-top: 1px solid var(--line); } h2 { font: 650 1.1875rem/1.3 var(--body); } form > .btn { justify-self: start; }
    ul { display: grid; gap: 0.7rem; } li { display: flex; gap: 0.6rem; } li app-icon { color: var(--good); margin-top: 0.15rem; } li span { color: var(--text-2); font-size: 0.9375rem; } li b { display: block; color: var(--text); font-size: 1rem; }
    .acts { display: flex; flex-wrap: wrap; gap: 0.75rem; } .ok { color: var(--good); font-weight: 600; } .err { color: var(--bad); } .danger { border-color: var(--bad); color: var(--bad); } .danger:hover { background: var(--bad-bg); } .in { padding: 1.75rem; display: grid; gap: 1rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Account {
  private readonly mission = inject(MissionStore);
  protected readonly session = inject(SessionService);
  protected readonly docName = DOC_NAME;
  protected readonly local = BROWSER_ACCOUNTS;
  protected readonly data = signal<AccountData | null>(null);
  protected readonly dataErr = signal('');
  protected readonly name = signal(this.session.user()?.displayName ?? '');
  protected readonly nameErr = signal('');
  protected readonly nameOk = signal(false);
  protected readonly current = signal('');
  protected readonly password = signal('');
  protected readonly confirm = signal('');
  protected readonly passErr = signal<{ current?: string; password?: string; confirm?: string }>({});
  protected readonly passOk = signal(false);
  protected readonly deleting = signal(false);
  protected readonly deletePassword = signal('');
  protected readonly deleteErr = signal('');

  constructor() {
    void this.loadData();
  }

  private async loadData(): Promise<AccountData | null> {
    try {
      const d = await this.session.accountData();
      this.data.set(d);
      this.dataErr.set('');
      return d;
    } catch (e) {
      this.dataErr.set(errorText(apiError(e).code));
      return null;
    }
  }

  protected async saveName(): Promise<void> {
    this.nameOk.set(false);
    this.nameErr.set(nameError(this.name()));
    if (this.nameErr()) return;
    try {
      await this.session.rename(this.name().trim());
      this.nameOk.set(true);
    } catch (e) {
      this.nameErr.set(errorText(apiError(e).code));
    }
  }

  protected async savePassword(): Promise<void> {
    this.passOk.set(false);
    const err = { current: this.current() ? '' : 'Escreva a senha atual.', password: passwordError(this.password()), confirm: confirmError(this.confirm(), this.password()) };
    this.passErr.set(err);
    if (Object.values(err).some(Boolean)) return;
    try {
      await this.session.changePassword(this.current(), this.password());
      for (const f of [this.current, this.password, this.confirm]) f.set('');
      this.passOk.set(true);
    } catch (e) {
      this.passErr.set({ current: errorText(apiError(e).code) });
    }
  }

  protected async download(): Promise<void> {
    await this.mission.flush();
    const d = await this.loadData();
    if (!d) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: 'orbita-meus-dados.json' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  protected async remove(): Promise<void> {
    if (!this.deletePassword()) return this.deleteErr.set('Escreva a senha.');
    try {
      await this.session.deleteAccount(this.deletePassword());
    } catch (e) {
      this.deleteErr.set(errorText(apiError(e).code));
    }
  }
}
