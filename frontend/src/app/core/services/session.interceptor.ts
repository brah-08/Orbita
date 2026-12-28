import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { SessionService } from './session.service';

/** Sessão vencida no meio do jogo: volta para o login e guarda a página para retornar depois. */
export const sessionInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router), session = inject(SessionService);
  return next(req).pipe(tap({
    error: (e) => {
      if (!(e instanceof HttpErrorResponse) || e.error?.error?.code !== 'NOT_AUTHENTICATED' || !session.user()) return;
      session.expire();
      void router.navigate(['/login'], { queryParams: { sessao: 'expirada', volta: router.url } });
    },
  }));
};
