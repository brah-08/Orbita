import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BROWSER_ACCOUNTS } from '../../core/account-mode';
import { AuthShell } from './auth-shell';

@Component({
  selector: 'app-recover',
  imports: [AuthShell, RouterLink],
  template: `
    <app-auth-shell back="/login" image="avatar-curiosa" alt="POIA curiosa" [bust]="true">
      <h1>Esqueceu a senha?</h1>
      <p class="lead">Este protótipo não envia e-mails, então a troca não acontece por aqui.</p>
      <p class="sub">Como recuperar o acesso</p>
      @if (local) {
        <p>A sua conta existe só neste navegador, e nem a equipe do ORBITA consegue ver ou trocar a senha dela.</p>
        <p>Você pode criar outra conta com um e-mail diferente. Para usar o mesmo e-mail, limpe os dados deste site nas configurações do navegador e faça o cadastro de novo. Isso apaga todas as contas e missões guardadas aqui.</p>
      } @else {
      <p>Peça ajuda a quem cuida do servidor do ORBITA, como a equipe do projeto. Essa pessoa gera uma senha provisória com este comando, na pasta do projeto:</p>
      <pre>npm run reset-password -- seu@email.com</pre>
      <p>Entre com a senha provisória e crie uma nova em Minha conta. Ninguém consegue ver a sua senha antiga.</p>
      }
      <div class="acts"><a class="btn btn-main" routerLink="/login">Voltar para o login</a></div>
    </app-auth-shell>`,
  styleUrl: './auth.scss',
  styles: `p + p:not(.sub) { margin-top: 0.7rem; } pre { margin: 1rem 0; padding: 0.9rem 1rem; border-radius: 10px; background: var(--surface-2); white-space: pre-wrap; overflow-wrap: anywhere; font-size: 0.9375rem; }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Recover {
  protected readonly local = BROWSER_ACCOUNTS;
}
