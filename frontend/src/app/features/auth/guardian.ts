import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { BROWSER_ACCOUNTS } from '../../core/account-mode';
import { LGPD_URL } from '../../core/data/legal';
import { SessionService, apiError, errorText } from '../../core/services/session.service';
import { Icon } from '../../shared/icon/icon';
import { AuthShell } from './auth-shell';

/** Pedido ao responsável legal (LGPD, art. 14). Demonstrativo: a identidade de quem responde não é conferida. */
@Component({
  selector: 'app-guardian',
  imports: [AuthShell, Icon],
  template: `
    <app-auth-shell back="/entrada" image="rosto-atenta" alt="POIA atenta" [bust]="true">
      @switch (step()) {
        @case ('carregando') { <p role="status">Abrindo o pedido…</p> }
        @case ('erro') { <h1>Não foi possível abrir o pedido</h1><p class="note bad" role="alert"><app-icon name="triangle-alert" />{{ error() }}</p> }
        @case ('ativa') { <h1>Resposta registrada</h1><p class="lead">{{ name() }} já pode entrar com o e-mail e a senha do cadastro. Você pode fechar esta página.</p><p class="note demo"><app-icon name="info" />Registro demonstrativo: guardamos a data, a versão do pedido e a informação de que a identidade não foi verificada. Não vale como consentimento jurídico.</p><p class="note"><app-icon name="trash-2" />Para voltar atrás, entre na conta e use Minha conta, Apagar conta. Isso remove todos os dados.</p> }
        @case ('recusada') { <h1>Conta apagada</h1><p class="lead">Você não autorizou, então removemos os dados do cadastro. Pode fechar esta página.</p> }
        @default {
          <h1>Pedido ao responsável</h1>
          <p class="lead"><b>{{ name() }}</b> quer usar o ORBITA, um simulador educativo sobre missões na Lua e em Marte.</p>
          <p class="note demo"><app-icon name="triangle-alert" /><span><b>Etapa demonstrativa.</b> O protótipo não confere quem está respondendo, então esta autorização não tem validade jurídica. Não use dados reais de crianças.</span></p>

          <h2 class="sub">O que será tratado</h2>
          <ul class="facts">
            <li><app-icon name="user" /><span><b>Nome de exibição, e-mail e senha</b>, para identificar a conta. A senha é guardada só como hash.</span></li>
            <li><app-icon name="gauge" /><span><b>Progresso da missão</b>, para continuar de onde parou e montar o relatório.</span></li>
            <li><app-icon name="message-circle" /><span><b>Perguntas feitas à POIA</b>, enviadas ao Google Gemini junto com o estado da missão, para gerar a resposta. O nome e o e-mail da conta não vão junto.</span></li>
          </ul>
          <p class="hint">{{ local ? 'A conta e a missão ficam guardadas só neste navegador.' : '' }} Não há publicidade nem venda de dados. A conta pode ser consultada e apagada a qualquer momento. Leia a <a href="#/privacidade" target="_blank" rel="noopener noreferrer">Política de Privacidade do ORBITA</a>, os <a href="#/termos" target="_blank" rel="noopener noreferrer">Termos de Uso</a> e o artigo 14 da <a [href]="lgpd" target="_blank" rel="noopener noreferrer">Lei Geral de Proteção de Dados (LGPD)</a>.</p>

          <div class="docs consent">
            <h2>Autorização específica do responsável</h2>
            <label class="check"><input type="checkbox" name="guardian" [checked]="isGuardian()" (change)="isGuardian.set(!isGuardian())" /><span>Tenho 18 anos ou mais e sou mãe, pai ou responsável legal por {{ name() }}.</span></label>
            <label class="check"><input type="checkbox" name="consent" [checked]="consents()" (change)="consents.set(!consents())" /><span>Autorizo o tratamento dos dados listados acima, só para o uso educativo do ORBITA.</span></label>
          </div>
          @if (error()) { <p class="note bad" role="alert"><app-icon name="triangle-alert" />{{ error() }}</p> }
          <div class="acts">
            <button class="btn btn-main" type="button" [disabled]="busy()" (click)="authorize()">Registrar autorização</button>
            <button class="btn btn-line" type="button" [disabled]="busy()" (click)="decide(false)">Não autorizo, apagar os dados</button>
          </div>
        }
      }
    </app-auth-shell>`,
  styleUrl: './auth.scss',
  styles: `.consent { margin-top: 1.25rem; border: 2px solid var(--accent); } .consent h2 { margin: 0; } .hint { margin-top: 1rem; font-size: 0.9375rem; }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Guardian implements OnInit {
  private readonly session = inject(SessionService);
  /** Vem da rota /responsavel/:token */
  readonly token = input.required<string>();
  protected readonly lgpd = LGPD_URL;
  protected readonly local = BROWSER_ACCOUNTS;
  protected readonly step = signal<string>('carregando');
  protected readonly name = signal('');
  protected readonly error = signal('');
  protected readonly busy = signal(false);
  protected readonly isGuardian = signal(false);
  protected readonly consents = signal(false);

  async ngOnInit(): Promise<void> {
    try {
      this.name.set((await this.session.guardianRequest(this.token())).displayName);
      this.step.set('pedido');
    } catch (e) {
      const { code } = apiError(e);
      this.error.set(errorText(code === 'INVALID_INPUT' ? 'GUARDIAN_LINK_INVALID' : code));
      this.step.set('erro');
    }
  }

  protected authorize(): void {
    if (!this.isGuardian() || !this.consents()) return this.error.set('Para autorizar, marque as duas caixas.');
    void this.decide(true);
  }

  protected async decide(authorize: boolean): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      this.step.set((await this.session.guardianDecision(this.token(), authorize)).status);
      scrollTo({ top: 0 });
    } catch (e) {
      this.error.set(errorText(apiError(e).code));
    } finally {
      this.busy.set(false);
    }
  }
}
