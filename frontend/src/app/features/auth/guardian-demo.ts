import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { BROWSER_ACCOUNTS } from '../../core/account-mode';
import { Icon } from '../../shared/icon/icon';

/** Aviso mostrado enquanto a conta de um menor espera a resposta do responsável. */
@Component({
  selector: 'app-guardian-demo',
  imports: [Icon],
  template: `
    <div class="note demo" role="status"><app-icon name="users" />
      <div>
        <p><b>Falta a resposta de um responsável.</b> A conta só abre depois que mãe, pai ou responsável legal ler o pedido e autorizar. Sem resposta em 7 dias, os dados são apagados.</p>
        <p><b>Etapa demonstrativa.</b> Este protótipo não envia mensagens nem confere a identidade do responsável. Por isso o link aparece aqui{{ local ? ' e só abre neste navegador' : '' }}, e a resposta não vale como consentimento jurídico.</p>
        <a class="btn btn-line" [href]="'#/responsavel/' + token()" target="_blank" rel="noopener noreferrer">Abrir a página do responsável</a>
      </div>
    </div>`,
  styleUrl: './auth.scss',
  styles: `p + p { margin-top: 0.6rem; } .btn { margin-top: 0.9rem; border-color: var(--warn); }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GuardianDemo {
  readonly token = input.required<string>();
  protected readonly local = BROWSER_ACCOUNTS;
}
