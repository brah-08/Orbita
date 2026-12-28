import { BROWSER_ACCOUNTS } from '../account-mode';

/** Versão em vigor de cada documento. Ao mudar um texto, mude aqui e em backend/src/config/documents.js. */
const WITH_SERVER = {
  termos: '1.1',
  privacidade: '1.3',
  responsavel: '1.0-demo',
};
/** Na versão da Vercel as contas ficam no navegador, então os textos são outros. */
const IN_BROWSER = { termos: '1.2-navegador', privacidade: '1.4-navegador', responsavel: '1.1-demo-navegador' };
export const DOCUMENT_VERSIONS = BROWSER_ACCOUNTS ? IN_BROWSER : WITH_SERVER;

/** Escolhe o texto que descreve onde as contas ficam de verdade nesta versão. */
const pick = <T>(server: T, browser: T): T => (BROWSER_ACCOUNTS ? browser : server);

export const LGPD_URL = 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm';

export interface LegalSection { title: string; text?: string[]; list?: string[] }
export interface LegalDoc { id: 'termos' | 'privacidade'; title: string; summary: string; sections: LegalSection[] }

export const LEGAL_DATE = '27/12/2026';

/** Os textos descrevem o que o código faz hoje. Se o código mudar, o texto muda junto. */
export const LEGAL_DOCS: Record<LegalDoc['id'], LegalDoc> = {
  termos: {
    id: 'termos',
    title: 'Termos de Uso',
    summary: 'O ORBITA é um jogo para aprender. Trate bem os outros, cuide da sua senha e lembre que a simulação e a POIA podem errar.',
    sections: [
      { title: 'Para que serve o ORBITA', text: ['O ORBITA: Junior Astronaut Mission Trainer é um simulador educativo, pensado para o público de 7 a 12 anos. Ele ensina, por meio de um jogo, como funciona uma base na Lua ou em Marte.', 'É o protótipo de um projeto acadêmico. Não é um produto comercial e não é um serviço da NASA.'] },
      { title: 'Como o simulador funciona', list: ['Sem conta, você pode jogar como visitante até o dia 3. Para seguir até o dia 15 e conversar com a POIA, é preciso criar uma conta.', 'Você escolhe Lua ou Marte e comanda uma base por 15 dias.', 'A cada dia, escolhe uma ação e responde aos eventos que aparecerem.', 'Suas decisões mudam o suporte à vida, a energia e a segurança da base.', 'No fim, um relatório mostra o que aconteceu e o que você aprendeu.'] },
      { title: 'Regras de uso', list: ['Use o ORBITA para aprender e se divertir.', 'Escolha um nome de exibição respeitoso.', 'Não tente entrar na conta de outra pessoa, nem atrapalhar o funcionamento do sistema.', 'Não escreva dados pessoais, seus ou de outras pessoas, na conversa com a POIA.'] },
      { title: 'Suas responsabilidades', list: ['Informar um e-mail que você possa usar e dizer a verdade sobre a sua faixa de idade.', 'Guardar a sua senha e sair da conta em computadores compartilhados.', 'Se você tem menos de 18 anos, usar o ORBITA com a autorização de mãe, pai ou responsável legal.'] },
      { title: 'Limites da simulação', text: ['O jogo simplifica a realidade. Os pontos dos indicadores são regras de jogo, e não medições científicas. Não use o ORBITA para decisões de saúde, segurança ou engenharia.', 'Os registros do Sol usados na missão são dados reais da NASA, de um período já passado, e aparecem identificados como arquivo.', pick('Por ser um protótipo, o ORBITA pode ter falhas, ficar fora do ar ou perder dados.', 'Por ser um protótipo, o ORBITA pode ter falhas, ficar fora do ar ou perder dados. As contas são demonstrativas: ficam só no navegador em que foram criadas, não abrem em outro aparelho e somem se os dados do site forem limpos.')] },
      { title: 'A POIA e a inteligência artificial', text: ['As respostas da POIA na conversa são criadas pelo Google Gemini, um serviço de inteligência artificial. Elas podem conter erros. Confira o que for importante com um adulto ou nas fontes do Centro de Conhecimento.', 'A POIA dá sugestões, mas não toma decisões nem muda o resultado do jogo.', 'Quando a inteligência artificial está desligada ou sem conexão, o jogo avisa e continua funcionando.', 'As regras atuais do Google não permitem usar a API do Gemini em aplicativos voltados a menores de 18 anos. Por isso, este protótipo é para demonstração a adultos. Antes de abrir o ORBITA para crianças, a equipe precisa resolver esse ponto.'] },
      { title: 'Uso do conteúdo educativo', text: ['Você pode usar o conteúdo para estudar e em atividades escolares, citando as fontes mostradas no Centro de Conhecimento. As fontes externas têm regras próprias de uso.', 'A marca ORBITA e a personagem POIA pertencem aos seus autores e não devem ser usadas em outros projetos sem autorização.'] },
      { title: 'Encerrar a conta', text: ['Você pode apagar a conta quando quiser, em Minha conta. Se estes termos mudarem, o documento recebe uma nova versão.'] },
    ],
  },
  privacidade: {
    id: 'privacidade',
    title: 'Política de Privacidade',
    summary: pick('Guardamos só o que faz a sua conta e a sua missão funcionarem. Não há publicidade nem venda de dados, e você pode apagar tudo.', 'A sua conta e a sua missão ficam só no seu navegador. Não há publicidade nem venda de dados, e você pode apagar tudo.'),
    sections: [
      { title: 'Quem cuida dos dados', text: [pick('A equipe do projeto acadêmico ORBITA. Os dados ficam no computador em que o servidor do ORBITA está instalado, sob o cuidado de quem o administra.', 'A equipe do projeto acadêmico ORBITA. Nesta versão, a conta e a missão ficam no navegador do aparelho que você usa, e a equipe não tem acesso a elas. O site e a função que atende a POIA ficam hospedados na Vercel.')] },
      { title: 'Quais dados coletamos e por quê', list: [
        'Nome de exibição: para mostrar quem está na conta. Pode ser um apelido.',
        'E-mail: para entrar na conta. Não enviamos mensagens.',
        'Senha: para proteger a conta. Guardamos só o hash, um código do qual não dá para ler a senha.',
        'Faixa de idade (18 anos ou mais, ou menos de 18): para saber se é preciso pedir a participação de um responsável. Não pedimos a data de nascimento.',
        'Aceites: qual documento, qual versão, data e hora. Servem para mostrar o que foi aceito.',
        'Progresso da missão: destino, dia, decisões e indicadores, para você continuar de onde parou.',
        pick('Sessão: um código temporário que mantém você na conta.', 'Sessão: um registro com prazo, que mantém você na conta.'),
      ] },
      { title: 'Modo visitante', text: [pick('O visitante não informa nome, e-mail nem senha. A missão fica só no navegador, e nada dela é enviado ao servidor ou à inteligência artificial. Quem usa o mesmo navegador pode continuar essa missão.', 'O visitante não informa nome, e-mail nem senha. A missão fica só no navegador, e nada dela é enviado à inteligência artificial. Quem usa o mesmo navegador pode continuar essa missão.'), pick('Se você entrar em uma conta, a missão de visitante passa a ser guardada nela e a cópia do navegador é apagada. Para apagar uma missão de visitante sem criar conta, use Recomeçar missão, em Configurações, ou limpe os dados do site no navegador.', 'Se você entrar em uma conta, a missão de visitante passa a fazer parte dela. Para apagar uma missão de visitante sem criar conta, use Recomeçar missão, em Configurações, ou limpe os dados do site no navegador.')] },
      { title: 'O que não coletamos', text: ['Não pedimos nome completo, endereço, telefone, localização nem documentos. Não usamos publicidade, rastreadores ou ferramentas de análise de comportamento, e não vendemos dados.'] },
      { title: 'A conversa com a POIA', text: [
        'Quando você fala com a POIA, o servidor envia ao Google Gemini a sua mensagem, as últimas mensagens da conversa e o estado da missão. Também há envio quando o jogo pede um comentário da POIA sobre o dia ou sobre o relatório. O nome e o e-mail da conta não são enviados.',
        'O servidor tenta remover e-mails, telefones e CPFs escritos na mensagem, mas não reconhece tudo. Por isso, não conte dados pessoais à POIA.',
        'O ORBITA não guarda a conversa: ela some quando a página é fechada ou recarregada. O Google recebe as mensagens e as trata conforme as regras dele, o que pode acontecer fora do Brasil. No plano gratuito da API, o Google pode usar e revisar esse conteúdo.',
        'Dá para jogar sem conversar com a POIA e desligar os comentários do fim do dia em Acessibilidade.',
      ] },
      { title: 'Leitura em voz alta e VLibras', text: [
        'A leitura em voz alta usa a voz do seu navegador ou aparelho. O ORBITA não usa o microfone e não grava áudio. Algumas vozes funcionam pela internet: nesse caso, o texto da página é enviado à empresa do navegador. O painel de acessibilidade mostra quais são.',
        'O VLibras é o tradutor de Libras do governo federal. Ele só é baixado se você ligar. A partir daí, os servidores do VLibras recebem o seu endereço de rede (IP) e cada texto em que você clicar, para fazer a tradução. Segundo a política deles, esses textos são descartados depois do uso. Não clique em dados pessoais com ele ligado.',
        'O VLibras guarda as próprias preferências no seu navegador, e o ORBITA as apaga quando você o desliga. Ele também tenta carregar uma ferramenta de estatísticas de outra empresa, que o ORBITA bloqueia.',
      ] },
      { title: 'Onde e como os dados são guardados', text: pick(['Conta, aceites, sessões e missão ficam em um banco de dados SQLite, em um arquivo no computador do servidor. O seu navegador guarda o cookie da sessão, necessário para o login, e as preferências de acessibilidade e comentários da POIA.'], ['Conta, aceites, sessão, missão e preferências ficam no armazenamento local do seu navegador (localStorage). Eles não são enviados a um banco de dados do ORBITA. A exceção é a conversa com a POIA, explicada acima: o estado da missão vai junto com a pergunta.', 'Por isso, a conta não abre em outro navegador ou aparelho, e limpar os dados do site apaga tudo. Se o navegador tiver a sincronização ou cópias próprias, valem as regras dele.', 'A Vercel, que hospeda o site, recebe dados técnicos de cada acesso, como o endereço de rede (IP), e os trata conforme as regras dela, o que pode acontecer fora do Brasil.']) },
      { title: 'Como protegemos', list: pick([
        'A senha passa pelo algoritmo scrypt, com um sal diferente para cada conta.',
        'O cookie da sessão não pode ser lido pelo código da página, e o banco guarda só o hash dele.',
        'O servidor confere a sessão em cada pedido e entrega apenas os dados da própria conta.',
        'Muitas tentativas de senha errada bloqueiam novas tentativas por alguns minutos. Para isso, o endereço de rede (IP) é usado na memória do servidor e não é gravado no banco.',
      ], [
        'A senha passa pelo algoritmo PBKDF2, com um sal diferente para cada conta. O navegador guarda só o resultado, e nunca a senha.',
        'Tudo o que trafega entre o site e a Vercel usa conexão HTTPS.',
        'A chave da inteligência artificial fica só no servidor.',
        'O servidor limita quantas perguntas à POIA cada endereço de rede (IP) faz por minuto. O IP é usado na memória e não é gravado pelo ORBITA.',
      ]) },
      { title: 'O que ainda não temos', text: [pick('O arquivo do banco não é criptografado, e o protótipo não inclui conexão HTTPS, cópias de segurança nem confirmação de e-mail. Ele serve para demonstração. Não cadastre dados sensíveis nem dados reais de crianças.', 'O login desta versão é demonstrativo. Ele separa as missões de quem divide o mesmo navegador, mas não é uma proteção forte: os dados ficam sem criptografia, e uma pessoa com conhecimento técnico e acesso ao aparelho consegue vê-los. Também não há cópias de segurança, confirmação de e-mail nem recuperação de senha. Não use uma senha de outro serviço, e não cadastre dados sensíveis nem dados reais de crianças.')] },
      { title: 'Por quanto tempo guardamos', list: [
        pick('Conta, aceites e missão: até você apagar a conta.', 'Conta, aceites e missão: até você apagar a conta ou limpar os dados do site no navegador.'),
        'Sessão: até você sair, ou por no máximo 7 dias.',
        pick('Conta de menor de 18 anos sem resposta do responsável: 7 dias. Depois disso, é apagada enquanto o servidor estiver ligado ou assim que ele voltar.', 'Conta de menor de 18 anos sem resposta do responsável: 7 dias. Depois disso, é apagada na próxima vez que o ORBITA for aberto neste navegador.'),
        'Se o responsável não autorizar, os dados são apagados na hora.',
      ] },
      { title: 'Seus direitos', text: ['A LGPD garante, entre outros, o direito de saber quais dados existem, corrigi-los e pedir que sejam apagados. Em Minha conta você pode:'], list: [
        'ver e baixar todos os dados da conta;',
        'corrigir o nome de exibição e trocar a senha;',
        'apagar a conta, com a missão e os aceites, de forma definitiva.',
        'Para trocar o e-mail, apague a conta e crie outra. Contato: contato@orbita.example (e-mail ilustrativo, não recebe mensagens). Neste protótipo, fale com a equipe que apresentou o projeto a você.',
      ] },
      { title: 'Crianças e adolescentes', text: [
        'O artigo 14 da LGPD exige que o tratamento de dados de crianças seja feito no melhor interesse delas e com o consentimento específico e em destaque de pelo menos um dos pais ou do responsável legal.',
        'No ORBITA, quem informa ter menos de 18 anos só entra depois que o pedido ao responsável é respondido. As caixas marcadas pela criança no cadastro não substituem essa autorização.',
        'Essa etapa é demonstrativa. O protótipo não envia o pedido por um canal próprio nem confere a identidade de quem responde, e grava essa informação junto com o aceite. Portanto, ela não cumpre sozinha a exigência da lei. Uma versão pública precisa de um método de verificação do responsável e de revisão jurídica.',
      ] },
      { title: 'Mudanças nesta política', text: ['Se a política mudar, o documento recebe uma nova versão, e novos cadastros registram a versão nova.'] },
    ],
  },
};
