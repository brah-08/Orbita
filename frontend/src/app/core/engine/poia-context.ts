import { MissionState } from '../models/mission.model';
import { DESTINATIONS, MISSION_DAYS, MODULE_IDS, MODULE_INFO } from '../data/destinations';
import { computeBalance, forecastText, indicatorStatus, listActions, missionStatus, solarToday, solarTomorrow, sumLines } from './engine';
import { eventById } from './events';

/**
 * Retrato da missão enviado à IA. É só leitura: a IA recebe este resumo e devolve texto.
 * Não existe caminho da resposta da IA de volta para o estado da simulação.
 */
export function buildPoiaContext(s: MissionState) {
  const cfg = DESTINATIONS[s.destination];
  const balance = computeBalance(s);
  const event = eventById(s.activeEvent);
  const solar = solarToday(s);
  const pct = (v: number) => Math.round(v);
  const last = s.summaries.at(-1);
  return {
    destino: cfg.name,
    missao: s.missionName,
    dia: s.day,
    totalDeDias: MISSION_DAYS,
    situacaoGeral: missionStatus(s),
    etapaDoDia: s.result ? 'missão terminada' : s.phase === 'acao' ? 'escolher a ação do dia' : s.phase === 'evento' ? 'responder ao evento' : 'encerrar o dia',
    indicadores: {
      suporteAVida: { valor: pct(s.life), estado: indicatorStatus(s.life), variacaoPorDia: sumLines(balance.life) },
      energia: { valor: pct(s.energy), estado: indicatorStatus(s.energy), variacaoPorDia: sumLines(balance.energy) },
      seguranca: { valor: pct(s.safety), estado: indicatorStatus(s.safety), variacaoPorDia: sumLines(balance.safety) },
    },
    reservas: { alimentos: pct(s.food), materiais: s.materials },
    balancoDeEnergia: balance.energy.map((l) => `${l.label}: ${l.value > 0 ? '+' : ''}${l.value}`),
    modulos: MODULE_IDS.map((id) => ({ nome: MODULE_INFO[id].name, condicao: pct(s.modules[id].health), estado: indicatorStatus(s.modules[id].health) })),
    efeitosAtivos: s.ongoing.map((o) => `${o.label} (faltam ${o.daysLeft} dias)`),
    chegandoEmBreve: s.delayed.map((d) => `${d.label} no fim do dia ${d.day}`),
    sol: { nivelHoje: solar.level, nivelAmanha: solarTomorrow(s).level, registroDeArquivo: `${solar.date}${solar.strongest ? ', erupção mais forte ' + solar.strongest : ', sem erupção listada'}` },
    previsaoRevelada: forecastText(s),
    eventoAtivo: event ? {
      titulo: event.title, descricao: event.description, ciencia: event.science,
      alternativas: event.options.map((o) => ({ titulo: o.title, descricao: o.description, efeitos: JSON.stringify(o.effects) })),
    } : null,
    acoesDisponiveis: s.phase === 'acao' && !s.result ? listActions(s).filter((a) => a.available).map((a) => ({ titulo: a.action.title, efeitos: JSON.stringify(a.effects) })) : [],
    comunicacaoComATerra: s.comm.status,
    ultimasDecisoes: s.decisions.slice(-6).map((d) => `Dia ${d.day}, ${d.title}: ${d.choice}`),
    resumoDoUltimoDia: last ? { dia: last.day, antes: last.before, depois: last.after, avisos: last.notes } : null,
    resultado: s.result ? { tipo: s.result, motivo: s.endReason } : null,
  };
}
export type PoiaContext = ReturnType<typeof buildPoiaContext>;
