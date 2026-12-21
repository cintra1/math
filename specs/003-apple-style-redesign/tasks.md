# Tasks: Redesign estilo Apple

**Input**: spec.md, plan.md, contracts/design-system.md
**Pré-requisito**: feature 002 concluída (C1, C2, C3), pois D1 reescreve arquivos que eles editam.

## Phase 1: Fundação (Onda D1 — um agente)
- [ ] T001 Reescrever `css/style.css` com tokens, tipografia e todos os componentes do contrato (tema claro/escuro, reduced motion)
- [ ] T002 [P] `src/ui/icons.js` (icon, iconTile, stars, MODE_ICON, OPERATION_ICON, ICON_NAMES)
- [ ] T003 `src/ui/dom.js`: novo `header()`; `confirmDialog` como sheet/alerta
- [ ] T004 [P] `src/ui/toast.js` pílula; `src/ui/keypad.js` discador (mesma API)
- [ ] T005 `src/ui/app.js`: View Transitions, recolher Large Title (IntersectionObserver), tema por `appearance`, theme-color
- [ ] T006 `src/core/settings.js` + `appearance: 'auto'|'light'|'dark'` e testes
- [ ] T007 `design/components.html` catálogo

## Phase 2: Telas (Onda D2 — dois agentes em paralelo)
- [ ] T010 [D2a] [US1] `home.js`: Large Title, hero do Desafio Diário, lista agrupada
- [ ] T011 [D2a] [US4] `setup.js`: lista de modos com check, lista de operações, segmentado de dificuldade, botão grande
- [ ] T012 [D2a] [US2] `game.js`: HUD, questão, resposta, discador, V/F, timer-bar, feedback pop/shake
- [ ] T013 [D2a] [US1] `result.js`, `ranking.js`: métricas, grupos, segmentado/listas de filtro
- [ ] T014 [D2b] [US1] `learn.js`, `lesson.js`
- [ ] T015 [D2b] [US2] `practice.js`, `train.js`
- [ ] T016 [D2b] [US4] `stats.js`, `settings.js` (inclui Aparência)

## Phase 3: Verificação (orquestrador)
- [ ] T020 Varredura: sem emojis em `src/ui` (exceto texto de compartilhamento), sem gradientes, sem uppercase
- [ ] T021 Capturas claro/escuro × 390/1280 de todas as telas; revisão visual
- [ ] T022 `npm test` verde; smoke Playwright de todos os fluxos
