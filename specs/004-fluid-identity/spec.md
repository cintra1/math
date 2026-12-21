# Feature Specification: Identidade fluida (inspirada em plataformas Apple, não um clone)

**Feature Branch**: `004-fluid-identity`

**Created**: 2026-12-21

**Status**: Implemented

**Input**: User description: "o design que eu falei era na intenção de ser inspirado, a parte de fluidez e etc, o que temos agora é um clone do design system, veja sistemas como notchnook da empresa lo.cafe que eles usam um design bem fluido e inspirado para plataformas apple"

## Contexto

A feature 003 reproduziu o design system do iOS (cinza de sistema, listas agrupadas do app Ajustes,
azul do sistema, chevrons). O resultado é limpo, mas genérico e sem personalidade: parece um app de
configurações, não um jogo. A referência pedida (NotchNook / lo.cafe) mostra outro caminho:
**identidade própria** (cor de marca saturada, granulação, ilustração, mascote) somada à **sensação**
das plataformas Apple (molas, morphing, materiais, tipografia leve e grande, a "ilha" que se expande).

### O que aprendemos com a referência (medido no site, 21/12/2026)

| Aspecto | Referência | Leitura para o Math Sprint |
|---|---|---|
| Fundo | campo de cor saturada (violeta) com granulação de filme e brilhos difusos | campo de cor **própria** (âmbar/brasa — "sprint", calor, velocidade), granulação sutil, brilho que reage ao jogo |
| Tipografia | Geist 300, 95 px, `letter-spacing -0.055em`; corpo Geist 400 | Geist (OFL, embarcada) — display leve e enorme; números em Geist com `tabular-nums` |
| Superfícies | cartões translúcidos, borda 1 px clara, raio 24; botões pílula brancos | idem como linguagem, com a nossa cor |
| Elemento assinatura | pílula preta "notch" com brilho colorido | **a Ilha**: pílula preta que vive no topo do jogo e se transforma (tempo → +pontos → combo → contagem) |
| Movimento | `transform 0.55s linear(…)` molas com overshoot; blur-in (`opacity`+`filter`+`transform`) escalonado; `clip-path` reveal | sistema de molas em `linear()`; entradas blur-in escalonadas; morph entre telas com View Transitions |
| Detalhe lúdico | partículas, gato ilustrado, mascote | partículas de dígitos ao bater recorde; mascote-símbolo do app (um "×" com rastro de velocidade) |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A Ilha (Priority: P1)

Durante a partida, o HUD deixa de ser uma linha de números e vira **a Ilha**: uma pílula preta
no topo, centralizada. Em repouso mostra tempo e pontos. Ela **se transforma** com molas:
- acerto: expande levemente e mostra "+30" que sobe e some; volta ao repouso;
- combo (a cada 5 acertos): expande mais, mostra "Combo ×1,5" com a chama; brilho da cor de marca por baixo;
- erro: tremida curta e brilho vermelho;
- contagem inicial 3-2-1: a Ilha nasce grande no centro e encolhe até o topo quando o jogo começa;
- fim: a Ilha cresce e vira o cartão de resultado (morph).

**Why this priority**: É o elemento de identidade e a principal fonte de "fluidez" percebida.

**Independent Test**: Jogar um Sprint; observar as 5 transformações; nenhuma atrasa a próxima questão.

**Acceptance Scenarios**:
1. **Given** um acerto, **Then** a Ilha anima com mola (≤ 450 ms) sem bloquear a entrada; a próxima questão aparece imediatamente.
2. **Given** `prefers-reduced-motion`, **Then** a Ilha só troca o conteúdo (fade 120 ms), sem mudar tamanho.

---

### User Story 2 - Home como capa (Priority: P1)

A home é uma **capa**, não uma lista: nome "Math Sprint" em display leve e enorme sobre o campo de
cor com granulação e brilho; frase curta; a **Ilha do Desafio Diário** (pílula preta com data, melhor
tempo e botão "Jogar" — tocar faz a pílula se expandir na partida); botões-pílula "Jogar" (branco) e
"Aprender" (contorno). Abaixo, **modos** como cartões altos num carrossel horizontal com snap (cada modo
com um grafismo próprio em SVG gerado com dígitos/símbolos, não emoji nem ícone de sistema), e um
rodapé com Ranking, Estatísticas, Configurações.

**Independent Test**: Abrir a home em 390 e 1440 px: deve parecer a capa de um produto com identidade, não uma tela de Ajustes.

---

### User Story 3 - Movimento consistente (Priority: P1)

Todo movimento usa um pequeno conjunto de molas (curvas `linear()` com overshoot medido) e o padrão
**blur-in** (opacidade 0→1, blur 8→0 px, deslocamento 12→0 px, escalonado 40 ms) para conteúdo que entra.
Botões encolhem ao pressionar e voltam com mola. Números de pontuação "rolam" (odômetro). Questões
entram subindo com blur-in curto (120 ms) e saem para cima. Trocas de tela usam View Transitions com
elementos compartilhados (a Ilha, o título).

**Acceptance Scenarios**:
1. **Given** qualquer tela nova, **Then** seu conteúdo entra com blur-in escalonado (máx. 6 itens animados).
2. **Given** navegador sem `linear()` ou sem View Transitions, **Then** cai para `cubic-bezier` e troca instantânea sem erros.

---

### User Story 4 - Telas com a mesma linguagem (Priority: P2)

- Jogar (setup): modos como cartões grandes selecionáveis (o selecionado "acende" com borda e brilho de marca), operação como pílulas, dificuldade como controle de 3 posições com indicador que desliza com mola.
- Partida: questão em display enorme e leve (Geist 300), resposta grande, teclado de teclas translúcidas.
- Resultado: o cartão que nasce da Ilha; número principal gigante com odômetro; partículas de dígitos se houver recorde.
- Ranking: pódio para o top 3 (cartões de alturas diferentes), lista fina para o resto.
- Aprender: cartões de técnica num grid, cada operação com seu símbolo grande em display; lição com tipografia editorial (título enorme leve, parágrafos confortáveis, exemplos em cartões).
- Prática/Treino: mesma linguagem da partida (sem Ilha competitiva; barra de progresso em pílula).
- Estatísticas: números grandes, barras em pílula com mola ao entrar.
- Configurações: **pode** usar lista agrupada (é o lugar certo para isso), restilizada na identidade.

### Edge Cases
- Tema claro: "papel quente" (fundo claro levemente quente, tinta quase preta); a Ilha continua preta (como o hardware).
- Fonte Geist ausente/carregando: `font-display: swap` com fallback de sistema, sem saltos de layout grandes (métricas próximas).
- Celulares fracos: granulação estática (sem animação), sem `backdrop-filter` em listas longas.

## Requirements *(mandatory)*

- **FR-001**: Paleta própria com cor de marca âmbar/brasa; nada de azul-sistema `#007aff` nem cinzas `#f2f2f7` do iOS como identidade.
- **FR-002**: Geist (variável, OFL) embarcada em `fonts/` e pré-cacheada; display em peso 300 com tracking negativo forte.
- **FR-003**: Componente **Ilha** (`src/ui/island.js`) com estados e transformações da US1.
- **FR-004**: Tokens de movimento (molas `linear()` + fallbacks) e utilitário de entrada blur-in escalonada.
- **FR-005**: Home como capa (US2); modos em carrossel com grafismos SVG gerados.
- **FR-006**: Odômetro para números de pontuação/resultado.
- **FR-007**: Partículas de dígitos ao bater recorde (canvas leve, ≤ 1,2 s, desliga com reduced motion).
- **FR-008**: Ícone do app e favicon redesenhados na nova identidade.
- **FR-009**: Sem emojis na UI; sem clones de componentes do iOS fora de Configurações.
- **FR-010**: Todos os comportamentos das features 001–003 preservados; testes verdes.

## Success Criteria *(mandatory)*
- **SC-001**: Lado a lado com a 003, a 004 é reconhecível como "marca Math Sprint" sem o logotipo.
- **SC-002**: Animações do jogo nunca atrasam a entrada (próxima questão < 50 ms após acerto).
- **SC-003**: 60 fps nas transformações da Ilha num celular médio (somente `transform`/`opacity`/`filter`).
- **SC-004**: Contraste AA nos dois temas.

## Assumptions
- Inspiração na linguagem e no movimento; nenhum asset, texto, cor exata ou marca da lo.cafe/Apple é copiado. Geist é uma fonte livre (OFL) da Vercel.
- A cor de marca (âmbar/brasa) foi escolhida por remeter a "sprint"/velocidade/calor e se distanciar do violeta da referência; pode ser ajustada depois.
