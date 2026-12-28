import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { AuthShell } from './auth-shell';

@Component({
  selector: 'app-offline',
  imports: [AuthShell],
  template: `
    <app-auth-shell image="avatar-preocupada" alt="POIA preocupada" [bust]="true">
      <h1>Sem contato com o servidor</h1>
      <p class="lead">O ORBITA precisa do servidor para abrir a sua conta e a sua missão. Confira se ele está ligado e tente de novo.</p>
      <div class="acts"><button class="btn btn-main" type="button" (click)="retry()">Tentar de novo</button></div>
    </app-auth-shell>`,
  styleUrl: './auth.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Offline {
  private readonly router = inject(Router);
  readonly volta = input<string>();
  protected retry(): void {
    const to = this.volta();
    void this.router.navigateByUrl(to && /^\/(?!\/)/.test(to) ? to : '/');
  }
}
