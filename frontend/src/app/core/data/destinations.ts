import { DestinationId, ModuleId, SolarLevel } from '../models/mission.model';

export interface DestinationConfig {
  id: DestinationId;
  name: string;
  /** "na Lua" / "em Marte" */
  at: string;
  missionName: string;
  baseName: string;
  tagline: string;
  intro: string;
  challenges: { icon: string; title: string; text: string }[];
  strategy: string;
  commLabel: string;
  commReal: string;
  start: { life: number; energy: number; safety: number; food: number; materials: number };
  startModules: Partial<Record<ModuleId, number>>;
  /** Parâmetros simplificados do jogo. NÃO são medições científicas. */
  rules: {
    solar: number;
    consumption: Record<Exclude<ModuleId, 'energia'>, number>;
    heating: number;
    greenhouseYield: number;
    environmentWear: number;
    solarHit: Record<SolarLevel, number>;
    wear: [number, number];
    extraWear: Partial<Record<ModuleId, number>>;
    commDays: number;
  };
}

export const MISSION_DAYS = 15;
/** Até que dia dá para jogar sem conta. */
export const GUEST_DAYS = 3;

export const DESTINATIONS: Record<DestinationId, DestinationConfig> = {
  lua: {
    id: 'lua',
    name: 'Lua',
    at: 'na Lua',
    missionName: 'Missão Mar da Serenidade',
    baseName: 'Base Selene',
    tagline: 'Perto da Terra, mas sem escudo natural contra a radiação.',
    intro:
      'A Lua não tem ar para respirar nem para proteger a base. No sol, o chão pode chegar a 127 °C. Aqui, cuidar da proteção é cuidar da equipe.',
    challenges: [
      { icon: 'sun-medium', title: 'Radiação', text: 'Sem atmosfera, as partículas que vêm do espaço chegam direto à superfície.' },
      { icon: 'wind', title: 'Poeira lunar', text: 'Os grãos são afiados e grudam em tudo. Eles desgastam os equipamentos.' },
      { icon: 'thermometer', title: 'Calor e frio extremos', text: 'A temperatura muda muito entre o sol e a sombra.' },
    ],
    strategy: 'Fique de olho no Sol e mantenha a segurança alta. A Terra responde rápido.',
    commLabel: 'Resposta da Terra no mesmo dia',
    commReal: 'A luz leva cerca de 1,3 segundo para ir da Lua à Terra.',
    start: { life: 78, energy: 74, safety: 66, food: 70, materials: 8 },
    startModules: { protecao: 78 },
    rules: {
      solar: 27,
      consumption: { habitat: 4, suporte: 6, agua: 4, estufa: 4, protecao: 4, armazem: 1 },
      heating: 1,
      greenhouseYield: 4,
      environmentWear: 1.4,
      solarHit: { calmo: 0, moderado: 2, forte: 6 },
      wear: [1, 3],
      extraWear: { energia: 1, protecao: 1 },
      commDays: 0,
    },
  },
  marte: {
    id: 'marte',
    name: 'Marte',
    at: 'em Marte',
    missionName: 'Missão Planície Vermelha',
    baseName: 'Base Ares',
    tagline: 'Longe de casa: menos luz, menos comida e respostas que demoram.',
    intro:
      'Marte tem uma atmosfera muito fina, quase toda de gás carbônico. Recebe menos da metade da luz do Sol que chega à Terra, e tempestades de poeira podem escurecer o céu por vários dias.',
    challenges: [
      { icon: 'wind', title: 'Tempestades de poeira', text: 'A poeira no ar bloqueia a luz e os painéis solares produzem menos.' },
      { icon: 'sprout', title: 'Produção de alimentos', text: 'A base chega com pouca comida. A estufa é essencial.' },
      { icon: 'satellite-dish', title: 'Demora na comunicação', text: 'Uma mensagem pode levar até 22 minutos só na ida.' },
    ],
    strategy: 'Guarde energia, cultive cedo e decida sem esperar a Terra.',
    commLabel: 'Resposta da Terra no dia seguinte',
    commReal: 'Uma mensagem leva de poucos minutos a cerca de 22 minutos só na ida, conforme a posição dos planetas.',
    start: { life: 76, energy: 78, safety: 74, food: 42, materials: 9 },
    startModules: { estufa: 72 },
    rules: {
      solar: 24.5,
      consumption: { habitat: 4, suporte: 5, agua: 4, estufa: 3, protecao: 2, armazem: 1 },
      heating: 2,
      greenhouseYield: 2.5,
      environmentWear: 1,
      solarHit: { calmo: 0, moderado: 1, forte: 3 },
      wear: [1, 3],
      extraWear: { energia: 1.5, estufa: 1 },
      commDays: 1,
    },
  },
};

export const MODULE_INFO: Record<
  ModuleId,
  { name: string; short: string; icon: string; role: string; action: string[] }
> = {
  habitat: { name: 'Habitat', short: 'Habitat', icon: 'house', role: 'É a casa da equipe. Mantém o ar dentro e o vazio do espaço do lado de fora.', action: ['manutencao', 'reparo', 'inspecao'] },
  energia: { name: 'Energia', short: 'Energia', icon: 'zap', role: 'Painéis solares transformam luz em eletricidade e baterias guardam o que sobra.', action: ['otimizacao', 'reparo', 'manutencao'] },
  suporte: { name: 'Suporte à vida', short: 'Suporte', icon: 'heart-pulse', role: 'Produz oxigênio e limpa o ar que a equipe respira.', action: ['manutencao', 'reparo', 'inspecao'] },
  agua: { name: 'Reciclagem de água', short: 'Água', icon: 'droplets', role: 'Limpa a água usada, até o suor e o vapor do ar, para ela ser usada de novo.', action: ['agua', 'reparo'] },
  estufa: { name: 'Estufa', short: 'Estufa', icon: 'sprout', role: 'Cultiva plantas com luz artificial. Elas viram comida fresca.', action: ['cultivo', 'reparo'] },
  protecao: { name: 'Proteção', short: 'Proteção', icon: 'shield', role: 'Barreiras que diminuem a radiação e seguram pequenos impactos.', action: ['protecao', 'preparacao', 'reparo'] },
  armazem: { name: 'Armazenamento', short: 'Armazém', icon: 'package', role: 'Guarda comida, peças e materiais de construção.', action: ['coleta', 'manutencao'] },
};

export const MODULE_IDS = Object.keys(MODULE_INFO) as ModuleId[];
