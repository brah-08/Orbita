import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { MissionStore } from './core/services/mission.store';
import { SessionService } from './core/services/session.service';

/** Páginas internas: exigem conta ou modo visitante, com o progresso já carregado. */
const inside: CanActivateFn = async (_route, state) => {
  const router = inject(Router), session = inject(SessionService), mission = inject(MissionStore);
  const queryParams = state.url === '/' ? {} : { volta: state.url };
  if (!(await session.ready())) return router.createUrlTree(['/entrada'], { queryParams });
  try {
    await mission.load();
  } catch {
    return router.createUrlTree([session.user() ? '/sem-servidor' : '/login'], { queryParams });
  }
  return true;
};
/** Entrada, login e cadastro: não fazem sentido para quem já está em uma conta. */
const noAccount: CanActivateFn = async () => {
  const router = inject(Router), session = inject(SessionService);
  return (await session.ready()) && !session.guest() ? router.createUrlTree(['/']) : true;
};
const accountOnly: CanActivateFn = () => (inject(SessionService).guest() ? inject(Router).createUrlTree(['/cadastro']) : true);
const canPlay: CanActivateFn = () => {
  const router = inject(Router), mission = inject(MissionStore);
  if (!mission.state()) return router.createUrlTree(['/destino']);
  return mission.guestLocked() ? router.createUrlTree(['/continuar']) : true;
};
const demoEnded: CanActivateFn = () => (inject(MissionStore).guestLocked() ? true : inject(Router).createUrlTree(['/']));

export const routes: Routes = [
  { path: 'entrada', canActivate: [noAccount], loadComponent: () => import('./features/auth/welcome').then((m) => m.Welcome) },
  { path: 'login', canActivate: [noAccount], loadComponent: () => import('./features/auth/login').then((m) => m.Login) },
  { path: 'cadastro', canActivate: [noAccount], loadComponent: () => import('./features/auth/register').then((m) => m.Register) },
  { path: 'recuperar-senha', loadComponent: () => import('./features/auth/recover').then((m) => m.Recover) },
  { path: 'responsavel/:token', loadComponent: () => import('./features/auth/guardian').then((m) => m.Guardian) },
  { path: 'sem-servidor', loadComponent: () => import('./features/auth/offline').then((m) => m.Offline) },
  { path: 'termos', data: { doc: 'termos' }, loadComponent: () => import('./features/legal/legal').then((m) => m.Legal) },
  { path: 'privacidade', data: { doc: 'privacidade' }, loadComponent: () => import('./features/legal/legal').then((m) => m.Legal) },
  {
    path: '',
    canActivate: [inside],
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./features/home/home').then((m) => m.Home) },
      { path: 'conta', canActivate: [accountOnly], loadComponent: () => import('./features/account/account').then((m) => m.Account) },
      { path: 'continuar', canActivate: [demoEnded], loadComponent: () => import('./features/auth/demo-end').then((m) => m.DemoEnd) },
      { path: 'destino', loadComponent: () => import('./features/destination/destination').then((m) => m.Destination) },
      { path: 'briefing/:id', loadComponent: () => import('./features/briefing/briefing').then((m) => m.Briefing) },
      {
        path: 'missao',
        canActivate: [canPlay],
        canActivateChild: [canPlay],
        loadComponent: () => import('./features/control/control').then((m) => m.Control),
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'visao-geral' },
          { path: 'visao-geral', loadComponent: () => import('./features/control/overview/overview').then((m) => m.Overview) },
          { path: 'infraestrutura', loadComponent: () => import('./features/control/infrastructure/infrastructure').then((m) => m.Infrastructure) },
          { path: 'sistemas', loadComponent: () => import('./features/control/systems/systems').then((m) => m.Systems) },
          { path: 'eventos', loadComponent: () => import('./features/control/events/events').then((m) => m.Events) },
          { path: 'conhecimento', loadComponent: () => import('./features/control/knowledge/knowledge').then((m) => m.Knowledge) },
          { path: 'relatorio', loadComponent: () => import('./features/control/report/report').then((m) => m.Report) },
        ],
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
