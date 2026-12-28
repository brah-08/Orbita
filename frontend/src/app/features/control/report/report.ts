import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { topicById } from '../../../core/data/knowledge';
import { MISSION_DAYS } from '../../../core/data/destinations';
import { INDICATORS, buildReport } from '../../../core/engine/report';
import { MissionStore } from '../../../core/services/mission.store';
import { PoiaService } from '../../../core/services/poia.service';
import { Icon } from '../../../shared/icon/icon';
import { Indicator } from '../../../shared/indicator/indicator';
import { TrendChart } from './trend-chart';

@Component({
  selector: 'app-report',
  imports: [Icon, Indicator, TrendChart, RouterLink],
  templateUrl: './report.html',
  styleUrl: './report.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Report {
  protected readonly mission = inject(MissionStore);
  protected readonly poia = inject(PoiaService);
  protected readonly indicators = INDICATORS;
  protected readonly days = MISSION_DAYS;
  protected readonly report = computed(() => buildReport(this.mission.state()!));
  protected readonly topics = computed(() => this.report().topics.map((t) => topicById(t)));
  protected readonly comment = signal<string | null>(null);
  protected readonly asking = signal(false);
  protected readonly failed = signal(false);
  /** Imagem da POIA conforme o resultado. */
  protected readonly portrait = { sucesso: 'rosto-feliz', dificuldades: 'avatar-confiante', encerrada: 'avatar-preocupada', andamento: 'rosto-atenta' };
  protected readonly levels = ['', 'Começando', 'Bom', 'Excelente'];

  protected async askComment(): Promise<void> {
    this.asking.set(true);
    this.failed.set(false);
    if (this.poia.status() !== 'online') await this.poia.checkStatus();
    const text = await this.poia.comment('relatorio');
    this.comment.set(text);
    this.failed.set(!text);
    this.asking.set(false);
  }
}
