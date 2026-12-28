export interface ScienceSource {
  id: string;
  title: string;
  org: string;
  url: string;
  /** Natureza do dado: importante para não confundir arquivo com tempo real. */
  kind: 'arquivo' | 'artigo' | 'referencia';
  use: string;
  why: string;
}

export const SOURCES: ScienceSource[] = [
  { id: 'donki', title: 'DONKI: banco de dados de clima espacial', org: 'NASA / CCMC', url: 'https://ccmc.gsfc.nasa.gov/tools/DONKI/', kind: 'arquivo', use: 'Erupções solares registradas de 23/04 a 10/05/2026 definem se o Sol está calmo, moderado ou forte em cada dia da missão. A tela Eventos também consulta os registros mais recentes quando há internet.', why: 'Os alertas solares do jogo seguem o comportamento real do Sol, e não números inventados. Uma erupção não mede a dose de radiação da base: a perda de segurança é uma regra do jogo. São dados preliminares, para pesquisa.' },
  { id: 'osd269', title: 'Estudo OSD-269: alface cultivada na Estação Espacial', org: 'NASA OSDR', url: 'https://osdr.nasa.gov/bio/repo/data/studies/OSD-269', kind: 'artigo', use: 'Base das explicações sobre a estufa.', why: 'Mostra que verduras cultivadas no espaço podem ser seguras e completar a dieta da equipe.' },
  { id: 'veggie', title: 'Veggie: a horta da Estação Espacial', org: 'NASA', url: 'https://www.nasa.gov/wp-content/uploads/2019/04/veggie_fact_sheet_508.pdf', kind: 'referencia', use: 'Consumo de energia da horta e a primeira colheita comida no espaço.', why: 'Liga a escolha "plantar gasta energia" a um equipamento de verdade.' },
  { id: 'agua', title: 'Estação Espacial recupera 98% da água', org: 'NASA', url: 'https://www.nasa.gov/missions/station/iss-research/nasa-achieves-water-recovery-milestone-on-international-space-station', kind: 'referencia', use: 'Explicações sobre reciclagem de água.', why: 'É o recorde real que inspira o módulo de reciclagem.' },
  { id: 'lua', title: 'Fatos sobre a Lua', org: 'NASA Science', url: 'https://science.nasa.gov/moon/facts/', kind: 'referencia', use: 'Temperatura, falta de ar e distância até a Terra.', why: 'Define os desafios do destino Lua.' },
  { id: 'poeira', title: 'Os perigos da poeira lunar', org: 'NASA Science', url: 'https://science.nasa.gov/biological-physical/what-hazards-are-caused-by-lunar-regolith', kind: 'referencia', use: 'Evento de poeira lunar e desgaste maior dos equipamentos.', why: 'Nas missões Apollo, a poeira gastou botas e entupiu mecanismos.' },
  { id: 'change4', title: 'Radiação medida na superfície da Lua', org: 'Missão Chang’e 4, em Phys.org', url: 'https://phys.org/news/2020-10-humans-moon-earth.html', kind: 'artigo', use: 'Comparação da radiação entre a Lua e a Terra.', why: 'É uma medição feita no próprio solo lunar.' },
  { id: 'marte', title: 'Fatos sobre Marte', org: 'NASA Science', url: 'https://science.nasa.gov/mars/facts/', kind: 'referencia', use: 'Temperatura, atmosfera, distância do Sol e tempestades.', why: 'Define os desafios do destino Marte.' },
  { id: 'opportunity', title: 'Opportunity e a tempestade de 2018', org: 'NASA / JPL', url: 'https://www.jpl.nasa.gov/news/opportunity-hunkers-down-during-dust-storm/', kind: 'referencia', use: 'Evento de tempestade de poeira.', why: 'Um robô movido a luz solar parou de responder durante uma tempestade real.' },
  { id: 'rad', title: 'Radiação medida pelo robô Curiosity', org: 'Instrumento RAD, em Phys.org', url: 'https://phys.org/news/2013-12-scientists-publish-surface-mars.amp', kind: 'artigo', use: 'Radiação na superfície de Marte.', why: 'É uma medição feita no próprio solo marciano, de 2012 a 2013.' },
  { id: 'atraso', title: 'Atrasos de comunicação em missões a Marte', org: 'NASA NTRS', url: 'https://ntrs.nasa.gov/citations/20250000703', kind: 'artigo', use: 'Mecânica de mensagens para a Terra.', why: 'Ida e volta podem somar até 44 minutos. No jogo, isso vira um dia de espera.' },
  { id: 'habitats', title: 'Construção na Lua e em Marte', org: 'NASA', url: 'https://www.nasa.gov/directorates/stmd/nasa-enables-construction-technology-for-moon-and-mars-exploration/', kind: 'referencia', use: 'Coleta de solo e reforço da proteção.', why: 'A NASA estuda usar o solo local para fazer paredes e escudos.' },
  { id: 'radlab', title: 'RadLab: radiação medida na Estação Espacial', org: 'NASA OSDR', url: 'https://visualization.osdr.nasa.gov/radlab/gui/data-api/', kind: 'referencia', use: 'Indicado para quem quer explorar medições de radiação em órbita. O jogo não usa esses números.', why: 'A Estação Espacial fica perto da Terra: suas medições não valem para o solo da Lua ou de Marte.' },
  { id: 'trek', title: 'Mars Trek: mapa interativo de Marte', org: 'NASA / JPL', url: 'https://trek.nasa.gov/mars/', kind: 'referencia', use: 'Sugestão de passeio pelo terreno real de Marte.', why: 'A paisagem do jogo é uma ilustração. No Mars Trek dá para ver imagens reais.' },
  { id: 'csa', title: 'Produção de alimentos no espaço', org: 'Agência Espacial Canadense (CSA)', url: 'https://www.asc-csa.gc.ca/eng/youth-educators/toolkits/food-production/', kind: 'referencia', use: 'Atividades para continuar aprendendo em casa ou na escola.', why: 'Material gratuito feito para jovens e educadores.' },
];

export const sourceById = (id: string) => SOURCES.find((s) => s.id === id);
