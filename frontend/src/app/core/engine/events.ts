import { MissionEventDef, MissionState } from '../models/mission.model';
import { archiveDay } from '../data/solar-archive';

const worn = (s: MissionState, id: keyof MissionState['modules'], base = 1) =>
  base + (100 - s.modules[id].health) / 40;

const solarWeight = (s: MissionState, strong: number, moderate: number) => {
  const level = archiveDay(s.solarStart + s.day - 1).level;
  return level === 'forte' ? strong : level === 'moderado' ? moderate : 0;
};

export const EVENTS: MissionEventDef[] = [
  // ───────────── LUA ─────────────
  {
    id: 'lua-radiacao', destination: 'lua', title: 'Aumento da radiação', icon: 'sun-medium', topic: 'radiacao', sourceId: 'donki',
    description: 'O Sol soltou uma erupção. Mais partículas podem chegar à base nas próximas horas.',
    science: 'Erupções solares são explosões de luz e energia no Sol. Às vezes elas vêm com partículas rápidas. Como a Lua quase não tem atmosfera, a proteção depende da base.',
    impact: { safety: -9 }, hint: 'os sensores apontam para o Sol: pode haver mais radiação',
    options: [
      { id: 'abrigo', title: 'Ir para o abrigo', description: 'Toda a equipe fica na sala mais protegida. Os sistemas ficam sem cuidado por um dia.', effects: { safety: 7, life: -5, health: { todos: -4 } }, outcome: 'A equipe ficou protegida, mas os módulos passaram um dia sem cuidados.' },
      { id: 'escudo', title: 'Reforçar o escudo com energia', description: 'Os escudos funcionam no máximo durante a noite.', effects: { safety: 9, energy: -14 }, outcome: 'O escudo segurou bem. As baterias ficaram bem mais vazias.' },
      { id: 'continuar', title: 'Continuar trabalhando', description: 'Manter a rotina e aceitar o risco.', effects: { energy: 3, safety: -8 }, outcome: 'O trabalho andou, mas a base ficou mais exposta.' },
    ],
    earthAdvice: { optionId: 'escudo', text: 'Se as baterias passarem de 40, use a energia no escudo. Se estiverem baixas, o abrigo é melhor.' },
    weight: (s) => solarWeight(s, 9, 1.2),
  },
  {
    id: 'lua-poeira', destination: 'lua', title: 'Poeira lunar nos equipamentos', icon: 'wind', topic: 'lua', sourceId: 'poeira',
    description: 'Uma camada de poeira cinza cobriu os painéis e entrou nas juntas das máquinas.',
    science: 'Na Lua não há vento nem chuva para arredondar os grãos. Eles são afiados e têm carga elétrica, por isso grudam em tudo.',
    impact: { energy: -4, health: { energia: -14, suporte: -6 } }, hint: 'há poeira se juntando nos painéis',
    options: [
      { id: 'limpar', title: 'Sair e limpar à mão', description: 'Resolve bem, mas a equipe fica do lado de fora.', effects: { safety: -7, health: { energia: 18, suporte: 5 } }, outcome: 'Os painéis voltaram a brilhar. A equipe ficou algumas horas exposta.' },
      { id: 'eletrica', title: 'Ligar a limpeza elétrica', description: 'Um campo elétrico empurra a poeira para longe.', effects: { energy: -9, health: { energia: 14, suporte: 4 } }, outcome: 'A poeira saltou dos painéis. Limpar assim custou bastante energia.' },
      { id: 'depois', title: 'Deixar para depois', description: 'Economiza o dia, mas os painéis produzem menos.', effects: { health: { energia: -4 } }, ongoing: { label: 'Poeira nos painéis', daysLeft: 3, solarFactor: 0.72 }, outcome: 'Nada foi gasto hoje, mas os painéis vão render menos por 3 dias.' },
    ],
    earthAdvice: { optionId: 'eletrica', text: 'A limpeza elétrica evita que alguém saia da base. Só escolha a saída se faltar energia.' },
    weight: (s) => worn(s, 'energia', 1.6),
  },
  {
    id: 'lua-oscilacao', destination: 'lua', title: 'Oscilação na energia', icon: 'zap', topic: 'energia', sourceId: 'lua',
    description: 'As luzes piscaram. Um cabo das baterias está falhando.',
    science: 'Baterias guardam a energia dos painéis para os momentos de sombra. Se um cabo falha, parte dessa energia se perde em forma de calor.',
    impact: { energy: -9, health: { energia: -8 } }, hint: 'um cabo das baterias está mais quente que o normal',
    options: [
      { id: 'trocar', title: 'Trocar o cabo', description: 'Conserto completo, usando peças do armazém.', effects: { materials: -2, energy: -2, health: { energia: 18 } }, outcome: 'O cabo novo funcionou de primeira. O armazém ficou com menos peças.' },
      { id: 'desligar', title: 'Desligar a estufa por 2 dias', description: 'Sobra energia, mas as plantas sofrem.', effects: { energy: 9, food: -10, health: { estufa: -10 } }, outcome: 'A energia ficou estável. As plantas sentiram falta de luz.' },
      { id: 'dividir', title: 'Usar a energia dos escudos', description: 'A proteção cede energia para o resto da base.', effects: { energy: 7, safety: -9 }, outcome: 'As luzes voltaram. A proteção ficou mais fraca.' },
    ],
    earthAdvice: { optionId: 'trocar', text: 'Trocar o cabo resolve a causa do problema. As outras escolhas só ganham tempo.' },
    weight: (s) => worn(s, 'energia'),
  },
  {
    id: 'lua-reciclagem', destination: 'lua', title: 'Filtro de água entupido', icon: 'droplets', topic: 'agua', sourceId: 'agua',
    description: 'O sistema de reciclagem está devolvendo menos água do que deveria.',
    science: 'Quase toda a água de uma base precisa ser usada de novo. Um filtro sujo deixa passar menos água limpa.',
    impact: { life: -8, health: { agua: -16 } }, hint: 'a água está passando devagar pelos filtros',
    options: [
      { id: 'trocar', title: 'Montar um filtro novo', description: 'Usa materiais do armazém.', effects: { materials: -2, life: 3, health: { agua: 26 } }, outcome: 'Água limpa de novo! Os materiais diminuíram.' },
      { id: 'racionar', title: 'Racionar a água', description: 'Banho de paninho e menos água para as plantas.', effects: { life: 3, food: -9, health: { agua: 6 } }, outcome: 'A água durou mais. A estufa produziu menos.' },
      { id: 'forcar', title: 'Forçar a bomba', description: 'Mais pressão empurra a sujeira.', effects: { energy: -10, life: 7, health: { agua: -4 } }, outcome: 'A água voltou a correr, com muito gasto de energia e uma bomba cansada.' },
    ],
    earthAdvice: { optionId: 'trocar', text: 'Um filtro novo é o conserto que dura. Guardem 2 materiais para isso sempre que der.' },
    weight: (s) => worn(s, 'agua'),
  },
  {
    id: 'lua-temperatura', destination: 'lua', title: 'Mudança extrema de temperatura', icon: 'thermometer', topic: 'lua', sourceId: 'lua',
    description: 'A sombra chegou e a temperatura do lado de fora despencou.',
    science: 'O ar espalha o calor na Terra. Na Lua quase não há ar, então o lado iluminado ferve e a sombra congela.',
    impact: { energy: -7, health: { habitat: -8 } }, hint: 'a sombra está se aproximando da base',
    options: [
      { id: 'aquecer', title: 'Aquecer toda a base', description: 'Conforto para a equipe e proteção para os canos.', effects: { energy: -11, life: 4, health: { habitat: 6 } }, outcome: 'Todos ficaram aquecidos. As baterias trabalharam muito.' },
      { id: 'reunir', title: 'Aquecer só uma sala', description: 'A equipe se junta e o resto da base esfria.', effects: { life: -6, health: { agua: -8, estufa: -8 } }, outcome: 'A energia foi poupada, mas o frio atingiu os canos e a estufa.' },
      { id: 'isolar', title: 'Isolar as paredes', description: 'Camadas extras seguram o calor.', effects: { materials: -2, safety: 5, energy: -2 }, outcome: 'O calor ficou do lado de dentro. O armazém ficou mais vazio.' },
    ],
    earthAdvice: { optionId: 'isolar', text: 'Isolar as paredes gasta materiais uma vez só. Aquecer tudo gasta muita energia.' },
    weight: () => 1.4,
  },
  {
    id: 'lua-micrometeorito', destination: 'lua', title: 'Impacto de micrometeorito', icon: 'triangle-alert', topic: 'habitats', sourceId: 'lua',
    description: 'Uma pedrinha espacial atingiu a base. O sensor mostra um pequeno vazamento de ar.',
    science: 'Na Terra, pedrinhas assim queimam na atmosfera e viram estrelas cadentes. Na Lua, elas chegam inteiras ao chão.',
    impact: { safety: -7, life: -4, health: { habitat: -12 } }, hint: 'o radar viu pequenas pedras por perto',
    options: [
      { id: 'remendo', title: 'Aplicar um remendo forte', description: 'Conserto seguro, com materiais.', effects: { materials: -2, energy: -3, safety: 6, health: { habitat: 16 } }, outcome: 'O vazamento parou. Gastamos materiais e um pouco de energia.' },
      { id: 'fechar', title: 'Fechar a sala atingida', description: 'Para o vazamento, mas a base perde espaço.', effects: { life: -7, safety: 4 }, outcome: 'O ar parou de escapar. A equipe ficou mais apertada.' },
    ],
    earthAdvice: { optionId: 'remendo', text: 'Se houver materiais, façam o remendo. O ar é mais valioso que as peças.' },
    weight: (s) => worn(s, 'protecao', 0.9),
  },

  // ───────────── MARTE ─────────────
  {
    id: 'marte-tempestade', destination: 'marte', title: 'Tempestade de poeira', icon: 'wind', topic: 'marte', sourceId: 'opportunity',
    description: 'O céu ficou laranja-escuro. A poeira vai bloquear a luz do Sol por alguns dias.',
    science: 'O ar de Marte é fino demais para derrubar uma base, mas levanta poeira muito leve. Ela fica no céu e tampa a luz de que os painéis precisam.',
    impact: { energy: -5, health: { energia: -10 } }, ongoing: { id: 'tempestade', label: 'Tempestade de poeira', daysLeft: 3, solarFactor: 0.6 },
    hint: 'o horizonte está escurecendo: pode ser poeira',
    options: [
      { id: 'economizar', title: 'Modo tempestade', description: 'Só o essencial fica ligado até a poeira baixar.', effects: { energy: 10, life: -5, food: -9 }, outcome: 'A base poupou energia. A estufa e a equipe sentiram a mudança.' },
      { id: 'limpar', title: 'Limpar os painéis todo dia', description: 'A equipe sai no meio da poeira.', effects: { safety: -8, energy: 7, health: { energia: 12 } }, outcome: 'Os painéis renderam um pouco mais. Sair na poeira foi arriscado.' },
      { id: 'manter', title: 'Manter tudo ligado', description: 'Conforto agora, baterias mais vazias depois.', effects: { life: 5, energy: -9 }, outcome: 'A equipe ficou bem, mas as baterias descarregaram rápido.' },
    ],
    earthAdvice: { optionId: 'economizar', text: 'Tempestades podem durar dias. Economizar logo no começo costuma funcionar melhor.' },
    weight: (s) => (s.ongoing.some((o) => o.id === 'tempestade') ? 0 : 2.6),
  },
  {
    id: 'marte-paineis', destination: 'marte', title: 'Painéis produzindo menos', icon: 'battery-low', topic: 'energia', sourceId: 'marte',
    description: 'As baterias amanheceram mais vazias que o esperado.',
    science: 'Marte fica 1,5 vez mais longe do Sol que a Terra. Recebe menos da metade da luz, então qualquer sujeira nos painéis faz falta.',
    impact: { energy: -10, health: { energia: -8 } }, hint: 'os painéis estão rendendo menos',
    options: [
      { id: 'peca', title: 'Trocar as peças gastas', description: 'Conserto completo com materiais.', effects: { materials: -2, health: { energia: 22 }, energy: -1 }, outcome: 'Os painéis melhoraram muito. O armazém ficou com menos peças.' },
      { id: 'escudo', title: 'Desligar parte da proteção', description: 'A energia dos escudos vai para as baterias.', effects: { energy: 10, safety: -10 }, outcome: 'As baterias respiraram. A base ficou menos protegida.' },
      { id: 'luz', title: 'Diminuir a luz da estufa', description: 'Menos luz, menos plantas.', effects: { energy: 8, food: -11 }, outcome: 'Economizamos energia e perdemos parte das verduras.' },
    ],
    earthAdvice: { optionId: 'peca', text: 'As peças gastas são a causa. Troquem se tiverem 2 materiais.' },
    weight: (s) => worn(s, 'energia', 1.2),
  },
  {
    id: 'marte-estufa', destination: 'marte', title: 'Plantas murchando', icon: 'sprout', topic: 'alimentos', sourceId: 'osd269',
    description: 'As folhas da estufa ficaram amareladas. A colheita está em risco.',
    science: 'Plantas precisam de luz, água e nutrientes na medida certa. Dentro de uma estufa fechada, um pequeno erro atinge todas de uma vez.',
    impact: { food: -9, life: -3, health: { estufa: -16 } }, hint: 'algumas folhas da estufa mudaram de cor',
    options: [
      { id: 'agua', title: 'Dar mais água e nutrientes', description: 'A água sai da reserva da equipe.', effects: { life: -7, food: 6, health: { estufa: 22 } }, outcome: 'As folhas ficaram verdes outra vez. A equipe teve menos água.' },
      { id: 'luz', title: 'Aumentar a luz', description: 'Lâmpadas no máximo por dois dias.', effects: { energy: -10, food: 5, health: { estufa: 18 } }, outcome: 'As plantas reagiram bem. A conta veio na energia.' },
      { id: 'colher', title: 'Colher antes da hora', description: 'Salva o que der e a estufa precisa recomeçar.', effects: { food: 9, health: { estufa: -14 } }, outcome: 'Salvamos algumas folhas. A estufa vai demorar a se recuperar.' },
    ],
    earthAdvice: { optionId: 'luz', text: 'Se a energia estiver acima de 45, aumentem a luz. A água da equipe vem primeiro.' },
    weight: (s) => worn(s, 'estufa', 1.3),
  },
  {
    id: 'marte-comunicacao', destination: 'marte', title: 'Contato com a Terra interrompido', icon: 'satellite-dish', topic: 'comunicacao', sourceId: 'atraso',
    description: 'A antena não recebe nenhum sinal. Por enquanto, a base está por conta própria.',
    science: 'Mesmo em dias bons, uma mensagem de Marte pode levar até 22 minutos para chegar. Quando o Sol fica entre os dois planetas, o contato pode até parar.',
    impact: { safety: -4 }, blocksCommDays: 3, hint: 'o sinal da Terra está ficando fraco',
    options: [
      { id: 'antena', title: 'Consertar a antena do lado de fora', description: 'O contato volta mais cedo, com a equipe exposta.', effects: { safety: -6, materials: -1, energy: 5 }, outcome: 'O alinhamento deu certo e a antena passou a gastar menos.' },
      { id: 'potencia', title: 'Aumentar a potência do sinal', description: 'Mais energia para a mensagem chegar mais longe.', effects: { energy: -10, safety: 5 }, outcome: 'A equipe enviou os alertas de segurança. Custou bastante energia.' },
      { id: 'sozinhos', title: 'Seguir o plano sem a Terra', description: 'A equipe se organiza e para um pouco para treinar.', effects: { life: 4, food: -6, energy: -2 }, outcome: 'A equipe ficou mais confiante. O treino gastou comida e tempo.' },
    ],
    earthAdvice: { optionId: 'sozinhos', text: 'Sem contato, confiem no treinamento de vocês.' },
    weight: () => 1.1,
  },
  {
    id: 'marte-habitat', destination: 'marte', title: 'Falha na porta do habitat', icon: 'house', topic: 'habitats', sourceId: 'habitats',
    description: 'A borracha da porta de saída rachou e o ar está escapando devagar.',
    science: 'Do lado de fora, o ar de Marte empurra muito pouco. Dentro, o ar empurra com força. Por isso qualquer rachadura vira vazamento.',
    impact: { life: -7, safety: -5, health: { habitat: -12 } }, hint: 'a pressão do ar oscilou perto da porta',
    options: [
      { id: 'vedar', title: 'Trocar a vedação', description: 'Conserto definitivo com materiais.', effects: { materials: -2, energy: -2, safety: 6, health: { habitat: 18 } }, outcome: 'A porta fechou direitinho. Gastamos materiais.' },
      { id: 'oxigenio', title: 'Produzir mais ar', description: 'Compensa o vazamento, sem consertar.', effects: { energy: -9, life: 8 }, ongoing: { label: 'Porta com vazamento', daysLeft: 3, perDay: { life: -2, safety: -1 } }, outcome: 'Temos ar, mas a porta segue vazando por mais 3 dias.' },
      { id: 'esperar', title: 'Isolar a porta e esperar a Terra', description: 'A instrução chega amanhã. Até lá, ninguém sai.', effects: { life: -5, energy: -3 }, later: { days: 1, label: 'A Terra enviou instruções para a porta', effects: { safety: 7, health: { habitat: 14 } } }, outcome: 'A porta foi isolada. A resposta da Terra só chega amanhã.' },
    ],
    earthAdvice: { optionId: 'vedar', text: 'Troquem a vedação assim que puderem. Produzir mais ar não resolve a causa.' },
    weight: (s) => worn(s, 'habitat', 1),
  },
  {
    id: 'marte-frio', destination: 'marte', title: 'Noite de frio extremo', icon: 'snowflake', topic: 'marte', sourceId: 'marte',
    description: 'A temperatura caiu muito. Os canos de água podem congelar.',
    science: 'A atmosfera fina de Marte quase não segura o calor do dia. A temperatura pode chegar a 153 °C negativos.',
    impact: { energy: -6, life: -3, health: { agua: -10 } }, hint: 'os termômetros mostram uma noite muito fria chegando',
    options: [
      { id: 'aquecer', title: 'Aquecer os canos', description: 'Protege a água com bastante energia.', effects: { energy: -9, life: 4, health: { agua: 12 } }, outcome: 'A água continuou correndo. As baterias pagaram a conta.' },
      { id: 'esvaziar', title: 'Esvaziar os canos', description: 'Nada congela, mas falta água por um dia.', effects: { life: -7, health: { agua: 6 } }, outcome: 'Os canos ficaram inteiros. A equipe passou o dia com pouca água.' },
      { id: 'isolar', title: 'Cobrir os canos com isolante', description: 'Usa materiais e resolve por mais tempo.', effects: { materials: -2, health: { agua: 16 }, life: 1 }, outcome: 'Os canos ficaram protegidos. O armazém tem menos materiais.' },
    ],
    earthAdvice: { optionId: 'isolar', text: 'O isolante é usado uma vez e continua ajudando. É a melhor escolha se houver materiais.' },
    weight: () => 1.3,
  },
];

export const eventById = (id: string | null) => EVENTS.find((e) => e.id === id) ?? null;
