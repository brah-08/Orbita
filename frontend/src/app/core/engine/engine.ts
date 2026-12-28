import {
  ActionId, ActionPreview, Balance, BalanceLine, DestinationId, Effects, IndicatorId, IndicatorStatus,
  MissionEventDef, MissionState, ModuleId, SolarDay, SolarLevel,
} from '../models/mission.model';
import { DESTINATIONS, MISSION_DAYS, MODULE_IDS, MODULE_INFO } from '../data/destinations';
import { archiveDay } from '../data/solar-archive';
import { ACTIONS, actionById } from './actions';
import { EVENTS, eventById } from './events';
import { nextRandom, randomBetween } from './rng';

/**
 * Motor de simulação do ORBITA.
 * Funções puras: recebem um estado e devolvem outro. Não conhecem a interface nem a IA.
 * Todos os números são parâmetros simplificados de jogo, e não medições científicas.
 */

export const STATE_VERSION = 1;
export const MATERIALS_MAX = 12;
export const COMM_COST = 3;
const LOW_ENERGY = 25;

const clamp = (v: number, min = 0, max = 100) => Math.min(max, Math.max(min, v));
const round1 = (v: number) => Math.round(v * 10) / 10;
const clone = (s: MissionState): MissionState => structuredClone(s);

export function indicatorStatus(value: number): IndicatorStatus {
  return value >= 55 ? 'estavel' : value >= 30 ? 'atencao' : 'critico';
}

export function missionStatus(s: MissionState): IndicatorStatus {
  return indicatorStatus(Math.min(s.life, s.energy, s.safety));
}

export function solarToday(s: MissionState): SolarDay {
  return archiveDay(s.solarStart + s.day - 1);
}

export function solarTomorrow(s: MissionState): SolarDay {
  return archiveDay(s.solarStart + s.day);
}

export function worstModule(s: MissionState): ModuleId {
  return MODULE_IDS.reduce((a, b) => (s.modules[b].health < s.modules[a].health ? b : a));
}

// ───────────── Criação ─────────────

export function createMission(destination: DestinationId, seed = Math.floor(Math.random() * 2 ** 31)): MissionState {
  const cfg = DESTINATIONS[destination];
  const start = { life: cfg.start.life, energy: cfg.start.energy, safety: cfg.start.safety };
  const state: MissionState = {
    version: STATE_VERSION, seed, rng: seed, destination, missionName: cfg.missionName,
    day: 1, phase: 'acao', ...cfg.start,
    modules: Object.fromEntries(MODULE_IDS.map((id) => [id, { health: cfg.startModules[id] ?? 90 }])) as MissionState['modules'],
    ongoing: [], delayed: [], preparedDays: 0, forecastRevealed: false, plannedEvent: null, activeEvent: null,
    dayStart: start, todayAction: null, todayEvent: null, lastAction: null,
    eventLog: [], decisions: [], history: [{ day: 0, ...start }], summaries: [], troubledModules: [],
    comm: { status: 'livre', sentDay: null, arrivesDay: null, eventId: null, reply: null, recommendedOption: null, blockedUntil: 0, total: 0 },
    solarStart: 0, knowledgeRead: [], poiaQuestions: 0, result: null, endReason: null,
  };
  state.solarStart = Math.floor(nextRandom(state) * 18);
  for (const id of MODULE_IDS) state.modules[id].health = Math.round(clamp(state.modules[id].health + randomBetween(state, -5, 5)));
  state.plannedEvent = planEvent(state);
  return state;
}

// ───────────── Seleção de eventos ─────────────

/** Escolhe se haverá um evento hoje e qual, conforme a situação da base e o dia. */
function planEvent(s: MissionState): string | null {
  const last = s.eventLog.at(-1);
  const gap = last ? s.day - last.day : s.day;
  const strongSun = s.destination === 'lua' && solarToday(s).level === 'forte';
  const chance = gap <= 1 ? 0.25 : gap === 2 ? 0.65 : 0.9;
  if (!strongSun && nextRandom(s) > chance) return null;

  const pool = EVENTS.filter((e) => e.destination === s.destination)
    .map((e) => {
      const past = s.eventLog.filter((l) => l.eventId === e.id);
      const recent = past.some((l) => s.day - l.day < 4);
      return { e, w: past.length >= 2 || recent ? 0 : e.weight(s) / (1 + past.length * 2) };
    })
    .filter((x) => x.w > 0);
  const total = pool.reduce((sum, x) => sum + x.w, 0);
  if (!total) return null;
  let roll = nextRandom(s) * total;
  for (const x of pool) if ((roll -= x.w) <= 0) return x.e.id;
  return pool.at(-1)!.e.id;
}

// ───────────── Aplicação de efeitos ─────────────

export function scaleNegative(e: Effects, factor: number): Effects {
  const f = (v?: number) => (v === undefined ? undefined : v < 0 ? round1(v * factor) : v);
  const out: Effects = { ...e, life: f(e.life), energy: f(e.energy), safety: f(e.safety), food: f(e.food) };
  if (e.health) out.health = Object.fromEntries(Object.entries(e.health).map(([k, v]) => [k, f(v)!]));
  return out;
}

function apply(s: MissionState, e: Effects, target?: ModuleId): void {
  s.life = clamp(s.life + (e.life ?? 0));
  s.energy = clamp(s.energy + (e.energy ?? 0));
  s.safety = clamp(s.safety + (e.safety ?? 0));
  s.food = clamp(s.food + (e.food ?? 0));
  s.materials = clamp(s.materials + (e.materials ?? 0), 0, MATERIALS_MAX);
  for (const [key, delta] of Object.entries(e.health ?? {})) {
    const ids = key === 'todos' ? MODULE_IDS : key === 'pior' ? [target ?? worstModule(s)] : [key as ModuleId];
    for (const id of ids) s.modules[id].health = clamp(s.modules[id].health + delta!);
  }
  for (const id of MODULE_IDS)
    if (s.modules[id].health < 40 && !s.troubledModules.includes(id)) s.troubledModules.push(id);
}

const snapshot = (s: MissionState) => ({ life: s.life, energy: s.energy, safety: s.safety });
const diff = (a: Record<IndicatorId, number>, b: Record<IndicatorId, number>) => ({
  life: round1(b.life - a.life), energy: round1(b.energy - a.energy), safety: round1(b.safety - a.safety),
});

// ───────────── Ações ─────────────

function rawAction(s: MissionState, id: ActionId, target?: ModuleId): Pick<ActionPreview, 'effects' | 'ongoing' | 'later' | 'targetModule'> {
  const worst = target ?? worstModule(s);
  const moon = s.destination === 'lua';
  switch (id) {
    case 'manutencao': return { effects: { energy: -5, materials: -1, health: { todos: 9 } } };
    case 'otimizacao': return { effects: { energy: 17, life: -5, food: -5, health: { estufa: -3 } } };
    case 'agua': return { effects: { energy: -8, life: 15, health: { agua: -5 } } };
    case 'inspecao': return { effects: { energy: -4, safety: 3, health: { pior: 14 } }, targetModule: worst };
    case 'protecao': return { effects: { energy: -6, materials: -3, safety: 17, health: { protecao: 10 } } };
    case 'cultivo': return {
      effects: { energy: -7, life: -3 },
      later: { days: 3, label: 'Colheita da estufa', effects: { food: Math.round(12 + 14 * (s.modules.estufa.health / 100)), life: 8 } },
    };
    case 'reparo': return { effects: { energy: -4, materials: -2, health: { pior: 42 } }, targetModule: worst };
    case 'preparacao': return { effects: { energy: -6, safety: 5 } };
    case 'coleta': return { effects: { energy: -6, safety: moon ? -7 : -5, materials: moon ? 6 : 5 } };
  }
}

function blockedReason(s: MissionState, id: ActionId, e: Effects, target?: ModuleId): string | undefined {
  if (s.phase !== 'acao') return 'A ação de hoje já foi escolhida.';
  const energyCost = -(e.energy ?? 0);
  if (energyCost > 0 && s.energy < energyCost) return `Faltam ${Math.ceil(energyCost - s.energy)} de energia.`;
  const materials = -(e.materials ?? 0);
  if (materials > 0 && s.materials < materials) return `Precisa de ${materials} materiais. Você tem ${s.materials}.`;
  if (id === 'reparo' && s.modules[target!].health >= 75) return 'Nenhum módulo precisa de reparo agora.';
  if (id === 'cultivo' && s.modules.estufa.health < 35) return 'A estufa está danificada. Conserte antes de plantar.';
  if (id === 'cultivo' && s.delayed.some((d) => d.label === 'Colheita da estufa')) return 'Já existe uma plantação crescendo.';
  if (id === 'agua' && s.modules.agua.health < 25) return 'Os filtros estão danificados. Conserte antes.';
  if (id === 'coleta' && s.materials >= MATERIALS_MAX) return 'O armazém está cheio.';
  if (id === 'coleta' && s.ongoing.some((o) => o.id === 'tempestade')) return 'Não dá para sair durante a tempestade.';
  if (id === 'preparacao' && s.preparedDays > 0) return 'A base já está preparada.';
  return undefined;
}

/** Calcula custos e benefícios antes de o jogador confirmar. */
export function previewAction(s: MissionState, id: ActionId, target?: ModuleId): ActionPreview {
  const raw = rawAction(s, id, target);
  const repeated = s.lastAction === id;
  const gain = (v?: number) => (v !== undefined && v > 0 ? round1(v * 0.65) : v);
  let effects = raw.effects;
  if (repeated) {
    effects = { ...effects, life: gain(effects.life), energy: gain(effects.energy), safety: gain(effects.safety), materials: effects.materials && effects.materials > 0 ? Math.floor(effects.materials * 0.65) : effects.materials };
    if (effects.health) effects.health = Object.fromEntries(Object.entries(effects.health).map(([k, v]) => [k, gain(v)!]));
  }
  const reason = blockedReason(s, id, effects, raw.targetModule);
  return { ...raw, effects, action: actionById(id), repeated, available: !reason, blockedReason: reason, recommended: false };
}

/** Lista contextualizada: sinaliza as ações ligadas ao maior problema do momento. */
export function listActions(s: MissionState): ActionPreview[] {
  const list = ACTIONS.map((a) => previewAction(s, a.id));
  const need: ActionId[] = [];
  const lowest = (['life', 'energy', 'safety'] as IndicatorId[]).sort((a, b) => s[a] - s[b])[0];
  if (s[lowest] < 55) need.push(({ life: 'agua', energy: 'otimizacao', safety: 'protecao' } as const)[lowest]);
  if (s.modules[worstModule(s)].health < 50) need.push('reparo');
  if (s.food < 30) need.push('cultivo');
  if (s.destination === 'lua' && solarTomorrow(s).level === 'forte') need.push('preparacao');
  for (const p of list) p.recommended = p.available && need.includes(p.action.id);
  return list;
}

export function applyAction(prev: MissionState, id: ActionId, target?: ModuleId): MissionState {
  const p = previewAction(prev, id, target);
  if (!p.available) return prev;
  const s = clone(prev);
  const before = snapshot(s);
  apply(s, p.effects, p.targetModule);
  if (p.later) s.delayed.push({ day: s.day + p.later.days, label: p.later.label, effects: p.later.effects });
  if (id === 'preparacao') s.preparedDays = 3;
  if (id === 'inspecao') s.forecastRevealed = true;
  s.todayAction = id;
  const where = p.targetModule ? `: ${MODULE_INFO[p.targetModule].name}` : '';
  s.decisions.push({ day: s.day, kind: 'acao', refId: id, title: 'Ação do dia', choice: p.action.title + where, delta: diff(before, snapshot(s)), topic: p.action.topic });
  return isLost(s) ? finish(s) : triggerEvent(s);
}

// ───────────── Eventos ─────────────

/** Quanto o impacto do evento é reduzido por preparação e inspeção. */
export function impactFactor(s: MissionState): number {
  return (s.preparedDays > 0 ? 0.45 : 1) * (s.todayAction === 'inspecao' ? 0.7 : 1);
}

export function eventImpact(s: MissionState, e: MissionEventDef): Effects {
  return scaleNegative(e.impact, impactFactor(s));
}

function triggerEvent(s: MissionState): MissionState {
  const event = eventById(s.plannedEvent);
  if (!event) { s.phase = 'fechamento'; return s; }
  s.phase = 'evento';
  s.activeEvent = event.id;
  s.todayEvent = event.id;
  s.eventLog.push({ day: s.day, eventId: event.id, optionId: null, ...(event.id === 'lua-radiacao' ? { solar: solarToday(s) } : {}) });
  if (event.blocksCommDays) {
    s.comm.blockedUntil = s.day + event.blocksCommDays - 1;
    if (s.comm.status === 'aguardando') s.comm = { ...s.comm, status: 'livre', arrivesDay: null, eventId: null };
  }
  return s;
}

export function optionBlocked(s: MissionState, effects: Effects): string | undefined {
  const materials = -(effects.materials ?? 0);
  if (materials > 0 && s.materials < materials) return `Precisa de ${materials} ${materials === 1 ? 'material' : 'materiais'}. Você tem ${s.materials}.`;
  const energy = -(effects.energy ?? 0);
  if (energy >= 5 && s.energy < energy) return `Faltam ${Math.ceil(energy - s.energy)} de energia.`;
  return undefined;
}

export function respondEvent(prev: MissionState, optionId: string): MissionState {
  const event = eventById(prev.activeEvent);
  const option = event?.options.find((o) => o.id === optionId);
  if (!event || !option || optionBlocked(prev, option.effects)) return prev;
  const s = clone(prev);
  const before = snapshot(s);
  const factor = impactFactor(s);
  apply(s, scaleNegative(event.impact, factor));
  apply(s, option.effects);
  if (event.ongoing) s.ongoing.push({ ...event.ongoing });
  if (option.ongoing) s.ongoing.push({ ...option.ongoing, id: option.ongoing.id ?? `${event.id}-${option.id}` });
  if (option.later) s.delayed.push({ day: s.day + option.later.days, label: option.later.label, effects: option.later.effects });
  s.eventLog.at(-1)!.optionId = optionId;
  s.decisions.push({ day: s.day, kind: 'evento', refId: event.id, title: event.title, choice: option.title, delta: diff(before, snapshot(s)), topic: event.topic });
  s.activeEvent = null;
  s.preparedDays = 0;
  s.phase = 'fechamento';
  return isLost(s) ? finish(s) : s;
}

// ───────────── Comunicação com a Terra ─────────────

export function commBlocked(s: MissionState): string | undefined {
  if (s.result) return 'A missão terminou.';
  if (s.day <= s.comm.blockedUntil) return `Sem sinal até o dia ${s.comm.blockedUntil}.`;
  if (s.comm.status === 'aguardando') return 'Já há uma mensagem a caminho.';
  if (s.comm.sentDay === s.day) return 'Só uma mensagem por dia.';
  if (s.energy < COMM_COST + 1) return 'Falta energia para a antena.';
  return undefined;
}

export function contactEarth(prev: MissionState): MissionState {
  if (commBlocked(prev)) return prev;
  const s = clone(prev);
  s.energy = clamp(s.energy - COMM_COST);
  s.comm = { ...s.comm, status: 'aguardando', sentDay: s.day, arrivesDay: s.day + DESTINATIONS[s.destination].rules.commDays, eventId: s.activeEvent, reply: null, recommendedOption: null, total: s.comm.total + 1 };
  return s;
}

/** Entrega a resposta. Na Lua acontece no mesmo dia; em Marte, na virada do dia. */
export function receiveReply(prev: MissionState): MissionState {
  if (prev.comm.status !== 'aguardando' || prev.day < (prev.comm.arrivesDay ?? Infinity)) return prev;
  const s = clone(prev);
  const asked = eventById(s.comm.eventId);
  const parts: string[] = [];
  let recommended: string | null = null;
  if (asked) {
    const option = asked.options.find((o) => o.id === asked.earthAdvice.optionId)!;
    if (s.activeEvent === asked.id) {
      recommended = option.id;
      parts.push(`Sobre "${asked.title}": sugerimos "${option.title}". ${asked.earthAdvice.text}`);
    } else {
      parts.push(`Recebemos seu pedido sobre "${asked.title}". Nossa sugestão era "${option.title}". Vocês decidiram sem nós, e isso faz parte de uma missão longe da Terra.`);
    }
  }
  if (s.phase === 'acao') {
    s.forecastRevealed = true;
    const next = eventById(s.plannedEvent);
    parts.push(next ? `Olhando os dados da base, ${next.hint}. Preparem-se hoje.` : 'Olhando os dados da base, não vemos nenhum problema para hoje.');
  } else if (!asked) {
    parts.push(`O módulo que mais precisa de atenção é ${MODULE_INFO[worstModule(s)].name}.`);
  }
  s.comm = { ...s.comm, status: 'respondida', reply: parts.join(' '), recommendedOption: recommended };
  return s;
}

/** Previsão para hoje, quando a inspeção ou a Terra já a revelou. */
export function forecastText(s: MissionState): string | null {
  if (!s.forecastRevealed || s.phase !== 'acao') return null;
  const e = eventById(s.plannedEvent);
  return e ? e.hint[0].toUpperCase() + e.hint.slice(1) + '.' : 'Nenhum problema à vista para hoje.';
}

// ───────────── Balanço diário ─────────────

export function powerFactor(s: MissionState): number {
  return s.energy >= LOW_ENERGY ? 1 : s.energy > 0 ? 0.7 : 0.3;
}

/** Tudo o que a base ganha e gasta em um dia. Usado no fechamento e na tela Sistemas. */
export function computeBalance(s: MissionState): Balance {
  const { rules } = DESTINATIONS[s.destination];
  const h = (id: ModuleId) => s.modules[id].health / 100;
  const power = powerFactor(s);
  const sun = s.ongoing.reduce((f, o) => f * (o.solarFactor ?? 1), 1);
  const solar: SolarLevel = solarToday(s).level;
  const line = (label: string, value: number): BalanceLine => ({ label, value: round1(value) });
  const extra = (key: 'life' | 'energy' | 'safety' | 'food') =>
    s.ongoing.filter((o) => o.perDay?.[key]).map((o) => line(o.label, o.perDay![key]!));

  const energy = [
    line(sun < 1 ? 'Painéis solares (com menos luz)' : 'Painéis solares', rules.solar * (0.45 + 0.55 * h('energia')) * sun),
    ...(Object.entries(rules.consumption) as [ModuleId, number][]).map(([id, v]) => line(MODULE_INFO[id].name, -v)),
    line('Aquecimento', -rules.heating),
    ...extra('energy'),
  ];
  const life = [
    line('Consumo da equipe', -10.5),
    line('Oxigênio produzido', 7 * h('suporte') * power),
    line('Água reciclada', 5 * h('agua') * power),
    ...(s.food <= 0 ? [line('Falta de comida', -8)] : s.food < 25 ? [line('Pouca comida', -2.5)] : []),
    ...(h('habitat') < 0.5 ? [line('Habitat danificado', -2)] : []),
    ...extra('life'),
  ];
  const safety = [
    line('Desgaste do ambiente', -rules.environmentWear),
    line('Escudo ativo', 1.5 * h('protecao') * power),
    ...(rules.solarHit[solar] ? [line(`Sol ${solar}`, -rules.solarHit[solar] * (1 - 0.6 * h('protecao')))] : []),
    ...(h('habitat') < 0.5 ? [line('Rachaduras no habitat', -2)] : []),
    ...extra('safety'),
  ];
  const food = [
    line('Refeições da equipe', -5),
    line('Produção da estufa', rules.greenhouseYield * h('estufa') * power * (0.5 + sun / 2)),
    ...extra('food'),
  ];
  return { life, energy, safety, food };
}

export const sumLines = (lines: BalanceLine[]) => round1(lines.reduce((t, l) => t + l.value, 0));

// ───────────── Fechamento do dia ─────────────

export function endDay(prev: MissionState): MissionState {
  if (prev.phase !== 'fechamento' || prev.result) return prev;
  let s = clone(prev);
  const { rules } = DESTINATIONS[s.destination];
  const notes: string[] = [];
  const balance = computeBalance(s);

  apply(s, { life: sumLines(balance.life), energy: sumLines(balance.energy), safety: sumLines(balance.safety), food: sumLines(balance.food) });

  // Desgaste natural dos módulos.
  for (const id of MODULE_IDS) {
    const loss = randomBetween(s, ...rules.wear) + (rules.extraWear[id] ?? 0);
    apply(s, { health: { [id]: -loss } });
  }
  if (powerFactor(prev) < 1) notes.push('Com pouca energia, o ar e a água funcionaram pior.');
  if (s.food < 25 && s.food > 0) notes.push('A comida está acabando.');
  if (s.food <= 0) notes.push('A comida acabou.');
  const worst = worstModule(s);
  if (s.modules[worst].health < 45) notes.push(`${MODULE_INFO[worst].name} precisa de reparo.`);

  for (const o of s.ongoing) o.daysLeft -= 1;
  for (const o of s.ongoing.filter((x) => x.daysLeft <= 0)) notes.push(`Terminou: ${o.label.toLowerCase()}.`);
  s.ongoing = s.ongoing.filter((o) => o.daysLeft > 0);

  // Consequências de decisões anteriores.
  for (const d of s.delayed.filter((x) => x.day <= s.day)) { apply(s, d.effects); notes.push(`${d.label}!`); }
  s.delayed = s.delayed.filter((d) => d.day > s.day);

  s.summaries.push({
    day: s.day, before: s.dayStart, after: snapshot(s), balance, notes,
    action: s.todayAction ? actionById(s.todayAction).title : null,
    event: eventById(s.todayEvent)?.title ?? null,
  });
  s.history.push({ day: s.day, ...snapshot(s) });

  if (isLost(s) || s.day >= MISSION_DAYS) return finish(s);

  s.day += 1;
  s.phase = 'acao';
  s.dayStart = snapshot(s);
  s.lastAction = s.todayAction;
  s.todayAction = null;
  s.todayEvent = null;
  s.forecastRevealed = false;
  s.preparedDays = Math.max(0, s.preparedDays - 1);
  if (s.comm.status === 'respondida') s.comm = { ...s.comm, status: 'livre', recommendedOption: null };
  s.plannedEvent = planEvent(s);
  s = receiveReply(s);
  return s;
}

const isLost = (s: MissionState) => s.life <= 0 || s.safety <= 0;

function finish(s: MissionState): MissionState {
  if (s.history.at(-1)!.day !== s.day) s.history.push({ day: s.day, ...snapshot(s) });
  s.activeEvent = null;
  s.phase = 'fechamento';
  if (isLost(s)) {
    s.result = 'encerrada';
    s.endReason = s.life <= 0
      ? 'O suporte à vida chegou a zero e a equipe precisou voltar para casa mais cedo. Todos estão bem.'
      : 'A segurança chegou a zero e a equipe precisou deixar a base. Todos estão bem.';
    return s;
  }
  const lowest = Math.min(s.life, s.energy, s.safety);
  const hardDays = s.history.filter((p) => Math.min(p.life, p.energy, p.safety) < 30).length;
  s.result = lowest >= 30 && hardDays <= 4 ? 'sucesso' : 'dificuldades';
  s.endReason = s.result === 'sucesso'
    ? 'A base chegou ao dia 15 funcionando bem. A próxima equipe já pode vir.'
    : 'A base chegou ao dia 15, mas com sistemas no limite. A próxima equipe vai precisar de ajuda.';
  return s;
}
