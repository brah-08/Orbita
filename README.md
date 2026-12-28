# ORBITA: Junior Astronaut Mission Trainer

Simulador educativo para crianças de 7 a 12 anos. O jogador comanda uma base na Lua ou em Marte por 15 dias e equilibra suporte à vida, energia e segurança. Quem ajuda é a POIA, uma copilota que conversa usando a API do Google Gemini.

## Recursos

- Duas missões, com regras e imprevistos próprios da Lua e de Marte
- Conversa com a POIA, que recebe a situação da missão e responde sem mudar o jogo
- Entrada com conta ou como visitante, que joga até o dia 3
- Centro de Conhecimento e relatório final da missão
- Acessibilidade: tamanho da letra, leitura em voz alta, VLibras, tema claro e menos movimento

## Tecnologias

- **Frontend:** Angular, TypeScript e SCSS
- **Backend:** Node.js e Express
- **IA:** Google Gemini, chamado só pelo backend
- **Banco local:** SQLite, já incluído no Node.js

## Como rodar

Precisa do [Node.js](https://nodejs.org) 22.13 ou mais novo.

```bash
npm run setup     # instala as dependências
npm run build     # gera o jogo
npm start         # abre em http://localhost:3000
```

Para conversar com a POIA, copie `backend/.env.example` para `backend/.env`, coloque sua chave em `GEMINI_API_KEY` e reinicie. O `.env` não vai para o Git.

## Estrutura

```
api/                       funções usadas no site publicado
backend/src/               contas, missões, POIA e consulta à NASA
frontend/src/app/core/     motor do jogo, dados e serviços
frontend/src/app/features/ telas
frontend/src/app/shared/   componentes usados em várias telas
frontend/public/           imagens da POIA e da marca
```

## Dados da NASA

| Fonte | Uso no jogo |
|---|---|
| [DONKI](https://ccmc.gsfc.nasa.gov/tools/DONKI/) | Erupções solares reais, de 23/04 a 10/05/2026, definem o nível do Sol em cada dia da missão |
| DONKI, últimos 30 dias | Painel informativo na tela Eventos |
| OSDR, estudo OSD-269, e Veggie | Conteúdo da estufa |
| Páginas da NASA sobre Lua, Marte, água, poeira e comunicação | Fatos e imprevistos |

A lista completa, com links, está no jogo, em Conhecimento. Os pontos dos indicadores são regras do jogo, e não medições científicas.

## Limites do protótipo

- No site publicado, as contas são demonstrativas e ficam só no navegador de cada pessoa. Rodando com `npm start`, elas ficam no banco do servidor.
- A autorização do responsável por menores de 18 anos é demonstrativa e não tem validade jurídica.
- Os termos do Gemini não permitem aplicativos voltados a menores de 18 anos, e os do VLibras não autorizam uso em atividades educacionais. Este projeto é uma demonstração acadêmica.
