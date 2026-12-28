import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { GUEST_DAYS, MISSION_DAYS } from '../../core/data/destinations';
import { MissionStore } from '../../core/services/mission.store';
import { SessionService } from '../../core/services/session.service';
import { Icon } from '../../shared/icon/icon';
import { STATUS_ICON, STATUS_LABEL } from '../../shared/indicator/indicator';
import { Back } from '../../shared/back/back';
import { Logo } from '../../shared/logo/logo';
import { Accessibility } from '../../shared/accessibility/accessibility';
import { UserMenu } from '../../shared/user-menu/user-menu';
import { PoiaDock } from './poia-dock/poia-dock';
import { SettingsDialog } from './settings-dialog/settings-dialog';

/** Moldura da Central de Controle: barra superior, menu lateral e POIA. */
@Component({
  selector: 'app-control',
  imports: [Back, RouterOutlet, RouterLink, RouterLinkActive, Logo, Icon, Accessibility, UserMenu, PoiaDock, SettingsDialog],
  templateUrl: './control.html',
  styleUrl: './control.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Control {
  protected readonly mission = inject(MissionStore);
  protected readonly settingsOpen = signal(false);
  protected readonly session = inject(SessionService);
  protected readonly guestDays = GUEST_DAYS;
  protected readonly days = MISSION_DAYS;
  protected readonly label = STATUS_LABEL;
  protected readonly icon = STATUS_ICON;
  protected readonly nav = [
    { path: 'visao-geral', icon: 'layout-dashboard', label: 'Visão geral', short: 'Base' },
    { path: 'infraestrutura', icon: 'boxes', label: 'Infraestrutura', short: 'Módulos' },
    { path: 'sistemas', icon: 'activity', label: 'Sistemas', short: 'Sistemas' },
    { path: 'eventos', icon: 'triangle-alert', label: 'Eventos', short: 'Eventos' },
    { path: 'conhecimento', icon: 'book-open', label: 'Conhecimento', short: 'Ciência' },
    { path: 'relatorio', icon: 'file-text', label: 'Relatório', short: 'Relatório' },
  ];
  protected readonly track = computed(() => {
    const day = this.mission.state()?.day ?? 1;
    return Array.from({ length: MISSION_DAYS }, (_, i) => (i + 1 < day ? 'past' : i + 1 === day ? 'now' : 'next'));
  });
}
