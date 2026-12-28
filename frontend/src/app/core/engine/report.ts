import { DestinationId, IndicatorId, MissionState, TopicId } from '../models/mission.model';
import { MODULE_INFO } from '../data/destinations';
import { eventById } from './events';

export const INDICATORS: { id: IndicatorId; name: string; icon: string; help: string }[] = [
  { id: 'life', name: 'Suporte à vida', icon: 'heart-pulse', help: 'Ar, água e comida para a equipe.' },
  { id: 'energy', name: 'Energia', icon: 'zap', help: 'A carga guardada nas baterias.' },
  { id: 'safety', name: 'Segurança da base', icon: 'shield', help: 'Proteção contra radiação e danos.' },
];

export interface Skill { name: string; icon: string; level: 1 | 2 | 3; text: string }

export interface MissionReport {
  title: string;
  destination: DestinationId;
  days: number;
  averages: Record<IndicatorId, number>;
  hardest: { name: string; day: number; value: number };
  troubled: string[];
  skills: Skill[];
  topics: TopicId[];
  bestChoice: string | null;
  nextTry: string;
}

const level = (value: number, mid: number, high: number): 1 | 2 | 3 => (value >= high ? 3 : value >= mid ? 2 : 1);

/** Avaliação educativa: olha para as escolhas feitas, e não só para o resultado. */
export function buildReport(s: MissionState): MissionReport {
  const days = Math.max(1, s.history.length - 1);
  const points = s.history.slice(1).length ? s.history.slice(1) : s.history;
  const avg = (k: IndicatorId) => Math.round(points.reduce((t, p) => t + p[k], 0) / points.length);
  const hardest = INDICATORS.flatMap((i) => points.map((p) => ({ name: i.name, day: p.day, value: Math.round(p[i.id]) }))).sort((a, b) => a.value - b.value)[0];

  const actions = s.decisions.filter((d) => d.kind === 'acao');
  const events = s.decisions.filter((d) => d.kind === 'evento');
  const planned = actions.filter((a) => ['preparacao', 'inspecao', 'manutencao', 'cultivo'].includes(a.refId)).length;
  const variety = new Set(actions.map((a) => a.refId)).size;
  const stable = points.filter((p) => Math.min(p.life, p.energy, p.safety) >= 30).length / points.length;
  const curiosity = s.knowledgeRead.length + Math.min(5, s.poiaQuestions);

  const skills: Skill[] = [
    { name: 'Planejamento', icon: 'compass', level: level(planned, 2, 4), text: planned ? `Você pensou no futuro em ${planned} ${planned === 1 ? 'dia' : 'dias'}: preparou, inspecionou, cuidou ou plantou antes do problema.` : 'Inspecionar e preparar a base antes dos problemas diminui os danos.' },
    { name: 'Equilíbrio', icon: 'gauge', level: level(stable, 0.6, 0.9), text: `Em ${Math.round(stable * points.length)} de ${points.length} dias, nenhum indicador ficou crítico.` },
    { name: 'Autonomia', icon: 'flag', level: level(events.length, 2, 5), text: `Você resolveu ${events.length} ${events.length === 1 ? 'imprevisto' : 'imprevistos'} e pediu ajuda à Terra ${s.comm.total} ${s.comm.total === 1 ? 'vez' : 'vezes'}.` },
    { name: 'Estratégia', icon: 'lightbulb', level: level(variety, 4, 6), text: `Você usou ${variety} ${variety === 1 ? 'tipo' : 'tipos'} de ação. Variar ajuda, porque repetir a mesma rende menos.` },
    { name: 'Curiosidade', icon: 'book-open', level: level(curiosity, 3, 7), text: curiosity ? `Você leu ${s.knowledgeRead.length} ${s.knowledgeRead.length === 1 ? 'tema' : 'temas'} e fez ${s.poiaQuestions} ${s.poiaQuestions === 1 ? 'pergunta' : 'perguntas'} à POIA.` : 'A tela Conhecimento e a POIA explicam a ciência por trás de cada decisão.' },
  ];

  const best = [...s.decisions].sort((a, b) => sum(b.delta) - sum(a.delta))[0];
  const lowest = (['life', 'energy', 'safety'] as IndicatorId[]).sort((a, b) => avg(a) - avg(b))[0];
  const tips: Record<IndicatorId, string> = {
    life: 'Na próxima missão, experimente cultivar nos primeiros dias e manter os filtros de água em ordem.',
    energy: 'Na próxima missão, experimente poupar energia antes de ela ficar abaixo de 40.',
    safety: 'Na próxima missão, experimente guardar 3 materiais para reforçar a proteção.',
  };

  return {
    title: s.result === 'sucesso' ? 'Missão concluída com sucesso' : s.result === 'dificuldades' ? 'Missão concluída com dificuldades' : s.result === 'encerrada' ? 'Missão encerrada antes do previsto' : 'Missão em andamento',
    destination: s.destination, days,
    averages: { life: avg('life'), energy: avg('energy'), safety: avg('safety') },
    hardest, troubled: s.troubledModules.map((id) => MODULE_INFO[id].name), skills,
    topics: [...new Set(s.decisions.map((d) => d.topic))],
    bestChoice: best && sum(best.delta) > 0 ? `${best.choice}, no dia ${best.day}` : null,
    nextTry: tips[lowest],
  };
}

const sum = (d: Record<IndicatorId, number>) => d.life + d.energy + d.safety;

export function eventTitle(id: string): string {
  return eventById(id)?.title ?? id;
}
