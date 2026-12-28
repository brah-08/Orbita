/** Jogadores automáticos usados só nos testes, para medir o equilíbrio do jogo. */
import { MissionState } from '../models/mission.model';
import { eventById } from './events';
import * as E from './engine';
import { nextRandom } from './rng';

export type Bot = (s: MissionState, r: { rng: number }) => MissionState;

const open = (s: MissionState) => eventById(s.activeEvent)!.options.filter((o) => !E.optionBlocked(s, o.effects));
export const random: Bot = (s, r) => {
  if (s.phase === 'acao') { const a = E.listActions(s).filter((p) => p.available); return E.applyAction(s, a[Math.floor(nextRandom(r) * a.length)].action.id); }
  if (s.phase === 'evento') { const o = open(s); return E.respondEvent(s, o[Math.floor(nextRandom(r) * o.length)].id); }
  return E.endDay(s);
};
const value = (s: MissionState) => {
  const u = (v: number) => -((100 - v) ** 2) / 100;
  const health = Object.values(s.modules).reduce((t, m) => t + u(m.health), 0) / 7;
  return u(s.life) + u(s.energy) + u(s.safety) + health * 1.5 + u(Math.min(100, s.food + 30 + (s.delayed.length ? 25 : 0))) * 0.6 + s.materials * 0.8 + (s.result === 'encerrada' ? -999 : 0);
};
/** Jogador atento: compara as opções visíveis e escolhe a que deixa a base mais equilibrada. */
export const careful: Bot = (s) => {
  if (s.phase === 'acao') {
    return E.listActions(s).filter((p) => p.available).map((p) => E.applyAction({ ...s, plannedEvent: null }, p.action.id)).map((n) => ({ n, v: value(n) })).sort((a, b) => b.v - a.v)
      .map(({ n }) => E.applyAction(s, n.todayAction!))[0];
  }
  if (s.phase === 'evento') return open(s).map((o) => E.respondEvent(s, o.id)).sort((a, b) => value(b) - value(a))[0];
  return E.endDay(s);
};
export const same: Bot = (s) => {
  if (s.phase === 'acao') { const l = E.listActions(s).filter((p) => p.available); return E.applyAction(s, (l.find((p) => p.action.id === 'otimizacao') ?? l[0]).action.id); }
  if (s.phase === 'evento') return E.respondEvent(s, open(s)[0].id);
  return E.endDay(s);
};
export function play(dest: 'lua' | 'marte', seed: number, bot: Bot) {
  let s = E.createMission(dest, seed); const r = { rng: seed + 7 };
  for (let i = 0; i < 100 && !s.result; i++) s = bot(s, r);
  return s;
}
export function rates(dest: 'lua' | 'marte', bot: Bot, n = 100) {
  const c = { sucesso: 0, dificuldades: 0, encerrada: 0 }; let ev = 0;
  for (let i = 0; i < n; i++) { const s = play(dest, i * 977 + 3, bot); c[s.result!]++; ev += s.eventLog.length; }
  return { ...c, eventos: ev / n };
}

