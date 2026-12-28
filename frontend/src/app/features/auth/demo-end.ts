import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GUEST_DAYS, MISSION_DAYS } from '../../core/data/destinations';
import { INDICATORS } from '../../core/engine/report';
import { MissionStore } from '../../core/services/mission.store';
import { Indicator } from '../../shared/indicator/indicator';
import { AuthShell } from './auth-shell';

/** Fim da demonstração: a partir daqui, a missão continua com uma conta. */
@Component({
  selector: 'app-demo-end',
  imports: [AuthShell, RouterLink, Indicator],
  template: `
    <app-auth-shell back="/" image="rosto-feliz" alt="POIA feliz" [bust]="true">
      @if (mission.state(); as s) {
        <h1>Você chegou ao dia {{ s.day }}!</h1>
        <p class="lead">O modo visitante vai até o dia {{ guestDays }}. Crie uma conta para levar a {{ mission.config().baseName }} até o dia {{ days }}. A missão continua deste ponto.</p>
        <div class="meters">@for (i of indicators; track i.id) { <app-indicator [name]="i.name" [icon]="i.icon" [value]="s[i.id]" /> }</div>
        <div class="acts"><a class="btn btn-main" routerLink="/cadastro">Criar conta e continuar</a><a class="btn btn-line" routerLink="/login">Já tenho conta</a></div>
        <p class="switch"><a routerLink="/destino">Começar outra demonstração</a></p>
      }
    </app-auth-shell>`,
  styleUrl: './auth.scss',
  styles: `.meters { display: grid; gap: 1rem; margin: 1.75rem 0; }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DemoEnd {
  protected readonly mission = inject(MissionStore);
  protected readonly guestDays = GUEST_DAYS;
  protected readonly days = MISSION_DAYS;
  protected readonly indicators = INDICATORS;
}
