import { ActionDef, ActionId } from '../models/mission.model';

/** Textos das ações. Custos e benefícios são calculados em `previewAction`, no motor. */
export const ACTIONS: ActionDef[] = [
  { id: 'manutencao', title: 'Manutenção preventiva', icon: 'wrench', module: 'habitat', topic: 'habitats', time: '1 dia', description: 'Limpar e ajustar todos os módulos antes que quebrem.', consequence: 'Tudo melhora um pouco, mas nada é consertado de vez.' },
  { id: 'otimizacao', title: 'Otimização energética', icon: 'battery-charging', module: 'energia', topic: 'energia', time: '1 dia', description: 'Desligar luzes e equipamentos não essenciais para encher as baterias.', consequence: 'A estufa e o ar trabalham em ritmo lento por um dia.' },
  { id: 'agua', title: 'Reciclagem de água', icon: 'droplets', module: 'agua', topic: 'agua', time: '1 dia', description: 'Colocar os filtros para trabalhar no máximo.', consequence: 'A equipe ganha água limpa e os filtros se desgastam.' },
  { id: 'inspecao', title: 'Inspeção dos sistemas', icon: 'scan-search', module: 'habitat', topic: 'habitats', time: 'Meio dia', description: 'Procurar problemas escondidos e descobrir o que pode acontecer.', consequence: 'Revela o risco do dia e reduz o impacto dele. Consertar mesmo, só um módulo.' },
  { id: 'protecao', title: 'Reforço da proteção', icon: 'shield', module: 'protecao', topic: 'radiacao', time: '1 dia', description: 'Cobrir a base com mais uma camada contra radiação e impactos.', consequence: 'Usa materiais que podem faltar em um reparo.' },
  { id: 'cultivo', title: 'Cultivo de alimentos', icon: 'sprout', module: 'estufa', topic: 'alimentos', time: '3 dias até a colheita', description: 'Plantar verduras na estufa.', consequence: 'Gasta água e energia agora. A comida só chega depois.' },
  { id: 'reparo', title: 'Reparo de equipamentos', icon: 'hammer', module: 'habitat', topic: 'habitats', time: '1 dia', description: 'Trocar peças do módulo que está pior.', consequence: 'Recupera muito um módulo e deixa os outros para depois.' },
  { id: 'preparacao', title: 'Preparação para eventos', icon: 'umbrella', module: 'protecao', topic: 'radiacao', time: '1 dia, vale por 3', description: 'Guardar equipamentos, testar alarmes e treinar a equipe.', consequence: 'Se nada acontecer, a energia gasta não volta.' },
  { id: 'coleta', title: 'Coleta de materiais', icon: 'pickaxe', module: 'armazem', topic: 'habitats', time: '1 dia', description: 'Sair da base para recolher solo, que vira material de construção.', consequence: 'Do lado de fora, a equipe fica exposta.' },
];

export const actionById = (id: ActionId) => ACTIONS.find((a) => a.id === id)!;
