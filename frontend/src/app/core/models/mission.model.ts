/** Tipos centrais da simulação. Nenhum deles depende de Angular ou da IA. */

export type DestinationId = 'lua' | 'marte';
export type IndicatorId = 'life' | 'energy' | 'safety';
export type IndicatorStatus = 'estavel' | 'atencao' | 'critico';

export type ModuleId =
  | 'habitat'
  | 'energia'
  | 'suporte'
  | 'agua'
  | 'estufa'
  | 'protecao'
  | 'armazem';

export type ActionId =
  | 'manutencao'
  | 'otimizacao'
  | 'agua'
  | 'inspecao'
  | 'protecao'
  | 'cultivo'
  | 'reparo'
  | 'preparacao'
  | 'coleta';

export type SolarLevel = 'calmo' | 'moderado' | 'forte';
export type TopicId =
  | 'lua'
  | 'marte'
  | 'energia'
  | 'radiacao'
  | 'suporte'
  | 'alimentos'
  | 'agua'
  | 'comunicacao'
  | 'habitats';

/** Alterações que uma ação, evento ou consequência aplica na base. */
export interface Effects {
  life?: number;
  energy?: number;
  safety?: number;
  food?: number;
  materials?: number;
  /** Mudança na condição de módulos. `pior` atinge o módulo mais desgastado. */
  health?: Partial<Record<ModuleId | 'todos' | 'pior', number>>;
}

/** Consequência que continua por alguns dias. */
export interface OngoingEffect {
  id: string;
  label: string;
  daysLeft: number;
  perDay?: Effects;
  /** Multiplica a energia produzida pelos painéis (0.5 = metade). */
  solarFactor?: number;
}

/** Consequência que acontece uma única vez, no futuro. */
export interface DelayedEffect {
  day: number;
  label: string;
  effects: Effects;
}

export interface EventOption {
  id: string;
  title: string;
  description: string;
  effects: Effects;
  ongoing?: Omit<OngoingEffect, 'id'> & { id?: string };
  later?: { days: number; label: string; effects: Effects };
  /** O que aconteceu, contado depois da escolha. */
  outcome: string;
}

export interface MissionEventDef {
  id: string;
  destination: DestinationId;
  title: string;
  icon: string;
  topic: TopicId;
  description: string;
  science: string;
  sourceId: string;
  /** Impacto imediato, reduzido quando a base está preparada. */
  impact: Effects;
  /** Efeito contínuo que o evento traz, qualquer que seja a escolha. */
  ongoing?: OngoingEffect;
  options: EventOption[];
  /** Opinião da equipe na Terra (texto do jogo, não é IA). */
  earthAdvice: { optionId: string; text: string };
  /** Pista mostrada quando uma inspeção ou a Terra antecipa o evento. */
  hint: string;
  /** Peso na seleção, calculado a partir da situação da base. */
  weight: (state: MissionState) => number;
  /** Bloqueia o contato com a Terra pelos próximos dias. */
  blocksCommDays?: number;
}

export interface ActionDef {
  id: ActionId;
  title: string;
  icon: string;
  module: ModuleId;
  topic: TopicId;
  time: string;
  description: string;
  consequence: string;
}

export interface ActionPreview {
  action: ActionDef;
  effects: Effects;
  ongoing?: OngoingEffect;
  later?: { days: number; label: string; effects: Effects };
  targetModule?: ModuleId;
  available: boolean;
  /** Motivo de estar bloqueada. */
  blockedReason?: string;
  /** Repetir a mesma ação em dias seguidos rende menos. */
  repeated: boolean;
  recommended: boolean;
}

export interface ModuleState {
  health: number;
}

export interface SolarDay {
  /** Data real do arquivo DONKI usada neste dia da missão. */
  date: string;
  level: SolarLevel;
  strongest: string | null;
  flares: number;
  link: string | null;
}

export interface Decision {
  day: number;
  kind: 'acao' | 'evento';
  refId: string;
  title: string;
  choice: string;
  delta: Record<IndicatorId, number>;
  topic: TopicId;
}

export interface BalanceLine {
  label: string;
  value: number;
}

export interface Balance {
  life: BalanceLine[];
  energy: BalanceLine[];
  safety: BalanceLine[];
  food: BalanceLine[];
}

export interface DaySummary {
  day: number;
  before: Record<IndicatorId, number>;
  after: Record<IndicatorId, number>;
  balance: Balance;
  notes: string[];
  action: string | null;
  event: string | null;
}

export interface CommState {
  status: 'livre' | 'aguardando' | 'respondida';
  sentDay: number | null;
  arrivesDay: number | null;
  eventId: string | null;
  reply: string | null;
  /** Option recomendada pela Terra para o evento ativo. */
  recommendedOption: string | null;
  blockedUntil: number;
  total: number;
}

export type MissionPhase = 'acao' | 'evento' | 'fechamento';
export type MissionResult = 'sucesso' | 'dificuldades' | 'encerrada';

export interface IndicatorPoint {
  day: number;
  life: number;
  energy: number;
  safety: number;
}

export interface MissionState {
  version: number;
  seed: number;
  rng: number;
  destination: DestinationId;
  missionName: string;
  day: number;
  phase: MissionPhase;
  life: number;
  energy: number;
  safety: number;
  food: number;
  materials: number;
  modules: Record<ModuleId, ModuleState>;
  ongoing: OngoingEffect[];
  delayed: DelayedEffect[];
  /** Dias restantes de preparação (reduz o impacto do próximo evento). */
  preparedDays: number;
  /** A inspeção ou a Terra revelou o que o motor planejou para hoje. */
  forecastRevealed: boolean;
  plannedEvent: string | null;
  activeEvent: string | null;
  /** Início do dia, para calcular a variação mostrada no resumo. */
  dayStart: Record<IndicatorId, number>;
  todayAction: ActionId | null;
  todayEvent: string | null;
  lastAction: ActionId | null;
  eventLog: { day: number; eventId: string; optionId: string | null; solar?: SolarDay }[];
  decisions: Decision[];
  history: IndicatorPoint[];
  summaries: DaySummary[];
  /** Módulos que chegaram a ficar em estado crítico. */
  troubledModules: ModuleId[];
  comm: CommState;
  solarStart: number;
  knowledgeRead: TopicId[];
  poiaQuestions: number;
  result: MissionResult | null;
  endReason: string | null;
}
