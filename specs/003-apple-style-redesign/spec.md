# Feature Specification: Redesign — visual moderno e fluido (estilo Apple)

**Feature Branch**: `003-apple-style-redesign`

**Created**: 2026-12-21

**Status**: Superseded by 004-fluid-identity (virou clone do design system iOS; a 004 mantém a fluidez e cria identidade própria)

**Input**: User description: "inicie uma feature para tirar o ai slop do site. pode fazer algo moderno e fluido como os fronts da apple"

## Diagnóstico: o que hoje parece "AI slop"

| Sintoma atual | Por que soa genérico |
|---|---|
| Fundo azul-marinho escuro + roxo neon `#7c5cff` + brilho radial | A combinação mais repetida em interfaces geradas por IA |
| Título com gradiente roxo→azul | Clichê de landing page gerada |
| Emojis como ícones (⚡📅📚🧠🏆📊❤️⏱️⚖️🕵️💡✅❌) | Renderizam diferente por sistema, poluem, parecem improvisados |
| Grade de cartões "emoji + título + descrição" na home | Layout padrão sem hierarquia |
| Rótulos em CAIXA ALTA com espaçamento largo ("MODO", "QUESTÃO") | Tique tipográfico genérico |
| Sombras com brilho colorido, barras com gradiente, bordas em tudo | Excesso de efeitos sem função |
| Troca de tela seca, sem continuidade | Falta de fluidez |

## Direção de design

Linguagem inspirada nas interfaces da Apple (iOS/macOS/apple.com): **clareza, deferência e profundidade**.
Conteúdo em primeiro plano, cromo mínimo, tipografia do sistema com títulos grandes, listas agrupadas,
controles segmentados, materiais translúcidos com desfoque, ícones de traço uniforme, movimento com
mola sutil e transições contínuas entre telas. Segue o tema claro/escuro do sistema.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Primeira impressão limpa e confiável (Priority: P1)

Ao abrir o site, o jogador vê uma home com "Large Title" ("Math Sprint"), um destaque grande
para começar a jogar (o Desafio Diário do dia como peça principal) e listas agrupadas (estilo
Ajustes do iOS) para Jogar, Aprender, Treino, Ranking, Estatísticas e Configurações, cada linha com
um ícone de traço sobre um quadrado colorido arredondado, título, subtítulo e chevron.

**Why this priority**: É o que define a percepção de qualidade.

**Independent Test**: Abrir a home no claro e no escuro, a 390 px e 1280 px: sem emojis, sem gradientes roxos, sem caixa alta espaçada.

**Acceptance Scenarios**:
1. **Given** o sistema em modo claro, **Then** o fundo é cinza-claro `#f2f2f7` com grupos brancos; no escuro, `#000` com grupos `#1c1c1e`.
2. **Given** qualquer tela, **Then** nenhum emoji é usado como ícone ou decoração (o texto pode conter emojis apenas no texto de compartilhamento).

---

### User Story 2 - Partida com foco total (Priority: P1)

Na partida, a questão ocupa o centro em numerais grandes arredondados (fonte do sistema rounded,
tabular), o HUD é uma faixa discreta com valores em destaque e rótulos pequenos em caixa normal,
o tempo restante aparece como um anel/barra fina animada, e o feedback é físico: acerto = leve
"pop" de escala e cor verde do sistema; erro = tremor horizontal curto e vermelho do sistema.
O teclado numérico lembra o discador do iPhone (teclas circulares/arredondadas, cinza translúcido, pressão encolhe a tecla).

**Why this priority**: É onde o jogador passa a maior parte do tempo.

**Independent Test**: Jogar 60 s de Sprint no celular e no desktop; feedback perceptível e sem travar (60 fps).

**Acceptance Scenarios**:
1. **Given** um acerto, **Then** a animação dura ≤ 180 ms e não atrasa a próxima questão.
2. **Given** `prefers-reduced-motion`, **Then** não há escala/tremor, apenas mudança de cor.

---

### User Story 3 - Navegação fluida (Priority: P2)

Trocar de tela usa transição contínua (View Transitions API quando disponível: o título grande
"desliza" para a barra de navegação; telas entram com leve deslocamento e fade, ~300 ms, curva
`cubic-bezier(0.2, 0.8, 0.2, 1)`). A barra de navegação superior é translúcida com desfoque
(`backdrop-filter`) e fica fixa ao rolar; o título grande encolhe para a barra ao rolar.
Diálogos aparecem como "sheet" vindo de baixo no celular e como alerta central no desktop.

**Why this priority**: Fluidez é o pedido explícito, mas depende de US1/US2.

**Independent Test**: Navegar Home → Aprender → Lição → voltar; observar transições suaves; navegador sem View Transitions continua funcionando sem animação.

---

### User Story 4 - Controles nativos (Priority: P2)

Seleções usam **controles segmentados** (dificuldade; modo de teclado), **listas de seleção** com
check (operação, modo), **switches** estilo iOS (configurações), botões preenchidos com cantos
contínuos (raio 12–14 px) e botões de texto na cor de destaque. Estrelas, vidas e status usam ícones SVG.

**Independent Test**: Tela Jogar e Configurações usam apenas esses controles; todos operáveis por teclado e com foco visível.

### Edge Cases
- Navegador sem `backdrop-filter`: barra com fundo sólido equivalente.
- Navegador sem View Transitions: troca instantânea (sem erro).
- Fontes: somente fontes do sistema (sem download; site funciona offline).
- Contraste AA em claro e escuro; foco visível (anel azul de 3 px com folga).

## Requirements *(mandatory)*

- **FR-001**: Remover todos os emojis usados como ícones/decoração da UI; substituir por ícones SVG inline de traço uniforme (`src/ui/icons.js`).
- **FR-002**: Tema claro e escuro automáticos via `prefers-color-scheme`, com tokens de cor do sistema Apple (ver plano). Opção em Configurações: Automático / Claro / Escuro.
- **FR-003**: Remover gradientes decorativos, brilhos coloridos e texto em caixa alta espaçada.
- **FR-004**: Tipografia do sistema (`-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, …`); numerais de jogo em `ui-rounded`/`"SF Pro Rounded"` com `tabular-nums`.
- **FR-005**: Home com Large Title, destaque do Desafio Diário e listas agrupadas com ícones em quadrados coloridos.
- **FR-006**: Barra de navegação translúcida e fixa; título grande que recolhe ao rolar.
- **FR-007**: Transições de tela com View Transitions API (progressivo) e movimento com curvas suaves; tudo desativado com `prefers-reduced-motion`.
- **FR-008**: Controles segmentados, listas com check, switches iOS e teclado estilo discador.
- **FR-009**: Diálogo como sheet inferior (≤ 600 px) / alerta central (> 600 px); toast como "pílula" translúcida.
- **FR-010**: Manter todos os comportamentos e contratos funcionais das features 001 e 002 (testes existentes continuam verdes).

## Success Criteria *(mandatory)*

- **SC-001**: Zero emojis na UI (verificável por varredura automática dos arquivos de `src/ui`, exceto o texto de compartilhamento).
- **SC-002**: Zero ocorrências de `linear-gradient`/`radial-gradient` decorativos e de `text-transform: uppercase` no CSS.
- **SC-003**: Contraste AA em todos os textos nos dois temas.
- **SC-004**: Transições de tela ≤ 350 ms; feedback de resposta ≤ 180 ms; sem queda perceptível de quadros no celular.
- **SC-005**: Em avaliação lado a lado (antes/depois), a nova versão é percebida como "app nativo/premium".

## Assumptions
- "Estilo Apple" = inspiração na linguagem visual (Human Interface Guidelines), sem usar marcas, logotipos ou ícones proprietários da Apple (SF Symbols não são embarcados; ícones são desenhados à mão em SVG).
- A fonte SF Pro aparece nativamente em dispositivos Apple; nos demais, a pilha cai para a fonte do sistema.
