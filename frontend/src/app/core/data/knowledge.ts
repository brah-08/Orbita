import { TopicId } from '../models/mission.model';

export interface KnowledgeCard {
  id: TopicId;
  title: string;
  icon: string;
  explanation: string;
  curiosity: string;
  inGame: string;
  question: string;
  sources: string[];
}

export const KNOWLEDGE: KnowledgeCard[] = [
  { id: 'lua', title: 'Lua', icon: 'moon', explanation: 'A Lua quase não tem atmosfera. Por isso não há ar para respirar, nem uma camada que proteja o chão da radiação do Sol e de pequenas pedras espaciais.', curiosity: 'Quando o Sol bate em cheio, o chão da Lua chega a 127 °C. É mais quente que água fervendo.', inGame: 'Na Lua, a segurança cai mais rápido e a poeira desgasta os equipamentos.', question: 'Por que a Lua não tem ar?', sources: ['lua', 'poeira'] },
  { id: 'marte', title: 'Marte', icon: 'wind', explanation: 'Marte é frio e tem uma atmosfera muito fina, feita quase toda de gás carbônico. Ninguém conseguiria respirar ali sem um traje.', curiosity: 'Um dia em Marte dura 24,6 horas, quase igual ao da Terra. A temperatura vai de 20 °C a 153 °C negativos.', inGame: 'Em Marte, a energia e a comida são os maiores desafios.', question: 'Como é um dia em Marte?', sources: ['marte', 'trek'] },
  { id: 'energia', title: 'Energia espacial', icon: 'zap', explanation: 'Painéis solares transformam luz em eletricidade. Baterias guardam o que sobra para quando falta luz. Se a base gasta mais do que produz, a reserva diminui.', curiosity: 'Em 2018, uma tempestade em Marte cobriu 35 milhões de km². O céu escureceu tanto que o robô Opportunity, movido a luz solar, parou de responder.', inGame: 'Quando a energia fica abaixo de 25, o ar e a água funcionam pior.', question: 'Como um painel solar funciona?', sources: ['opportunity', 'marte'] },
  { id: 'radiacao', title: 'Radiação', icon: 'sun-medium', explanation: 'Radiação espacial são partículas muito rápidas e invisíveis que vêm do Sol e de estrelas distantes. Em grande quantidade, elas fazem mal à saúde.', curiosity: 'Uma sonda mediu cerca de 60 microsieverts por hora no solo da Lua, umas 200 vezes mais que no chão da Terra. Microsievert é a unidade que mede quanto a radiação afeta o corpo.', inGame: 'O nível do Sol em cada dia vem de erupções reais registradas pela NASA em 2026. Um bom escudo reduz a perda de segurança.', question: 'O que é uma erupção solar?', sources: ['change4', 'rad', 'donki', 'radlab'] },
  { id: 'suporte', title: 'Suporte à vida', icon: 'heart-pulse', explanation: 'É o conjunto de máquinas que mantém a equipe viva: produz oxigênio, retira o gás carbônico do ar e fornece água limpa.', curiosity: 'Na Estação Espacial, cada astronauta precisa de quase 4 litros de água por dia para beber, preparar comida e se limpar.', inGame: 'A equipe gasta ar e água todos os dias. Se os módulos estiverem com problemas, a reposição não dá conta.', question: 'De onde vem o oxigênio da base?', sources: ['agua'] },
  { id: 'alimentos', title: 'Produção de alimentos', icon: 'sprout', explanation: 'Levar comida da Terra é caro e ela não dura para sempre. Uma estufa cultiva plantas frescas com luz artificial, água e nutrientes.', curiosity: 'Em 10 de agosto de 2015, astronautas comeram a primeira alface cultivada na horta Veggie. As luzes e os ventiladores dela gastam uns 70 watts.', inGame: 'Cultivar custa energia hoje e só rende comida três dias depois.', question: 'Quais plantas crescem no espaço?', sources: ['veggie', 'osd269', 'csa'] },
  { id: 'agua', title: 'Reciclagem de água', icon: 'droplets', explanation: 'No espaço, cada gota conta. O suor, o vapor da respiração e até o xixi passam por filtros e voltam a ser água limpa.', curiosity: 'A Estação Espacial já conseguiu recuperar 98% da água usada pela equipe.', inGame: 'Reciclar mais água melhora o suporte à vida, mas gasta energia e desgasta os filtros.', question: 'Como o suor vira água limpa?', sources: ['agua'] },
  { id: 'comunicacao', title: 'Comunicação espacial', icon: 'satellite-dish', explanation: 'As mensagens viajam na velocidade da luz, que é a maior que existe. Mesmo assim, demoram quando a distância é enorme.', curiosity: 'Da Lua, o sinal leva cerca de 1,3 segundo. De Marte, ida e volta podem somar até 44 minutos quando os planetas estão mais afastados.', inGame: 'Na Lua, a Terra responde no mesmo dia. Em Marte, só no dia seguinte. Esses tempos são simplificados.', question: 'Por que a Terra demora a responder?', sources: ['atraso', 'lua'] },
  { id: 'habitats', title: 'Engenharia de habitats', icon: 'house', explanation: 'Um habitat precisa segurar o ar, aguentar calor, frio e pequenos impactos, e bloquear parte da radiação.', curiosity: 'A NASA estuda usar o próprio solo da Lua e de Marte para imprimir paredes em 3D. Na Terra, uma casa impressa assim já recebe equipes que simulam viver um ano em Marte.', inGame: 'Coletar solo rende material de construção, mas quem sai da base fica exposto.', question: 'Como se constrói uma casa em Marte?', sources: ['habitats'] },
];

export const topicById = (id: TopicId) => KNOWLEDGE.find((k) => k.id === id)!;
