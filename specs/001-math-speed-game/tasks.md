---
description: "Task list for Math Sprint"
---

# Tasks: Math Sprint — Jogo de Raciocínio Matemático Rápido

**Input**: `specs/001-math-speed-game/` (spec.md, plan.md, data-model.md, contracts/)

**Tests**: obrigatórios para `src/core` e `src/learn` (Constituição III) — `node --test tests/`.

**Organização**: fases por dependência; cada fase indica o agente (ondas paralelas `[P]`).
Fronteiras de arquivo entre agentes da mesma onda são disjuntas.

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup + Foundational (Onda 0 — agente A0)

**⚠️ Bloqueia todas as outras fases**

- [ ] T001 Criar `package.json` (`"name":"math-sprint"`, `"private":true`, `"type":"module"`, `"scripts":{"test":"node --test tests/"}`, sem dependências) e `.gitignore` (`node_modules/`, `.DS_Store`)
- [ ] T002 Implementar `src/core/rng.js` conforme contracts/core.md
- [ ] T003 Implementar `src/core/format.js` conforme contracts/core.md
- [ ] T004 Implementar `src/core/storage.js` conforme contracts/core.md
- [ ] T005 Testes `tests/rng.test.js` (determinismo, faixas de int, shuffle não muta, todayKey), `tests/format.test.js` (todos os exemplos do contrato), `tests/storage.test.js` (memória, prefixo, JSON inválido, backend que lança)

**Checkpoint**: `npm test` verde.

---

## Phase 2: Lógica de jogo e conteúdo (Onda 1 — paralela)

### Agente A1 — Geradores e questões [US1, US3]
- [ ] T010 [P] [US1] `src/core/generators/addition.js`, `subtraction.js`, `multiplication.js`, `division.js` (faixas do plan.md)
- [ ] T011 [P] [US1] `src/core/generators/powers.js`, `logarithms.js`
- [ ] T012 [US1] `src/core/questions.js` (OPERATIONS, DIFFICULTIES, operationOfKind, evaluate, generateEquation, toQuestion, makeQuestion, checkAnswer)
- [ ] T013 [US1] `tests/generators.test.js`: para cada operação × dificuldade, 1000 equações com seeds variados: `evaluate(eq) === eq.result`, faixas respeitadas, inteiros, sem zero em ×/÷, divisão exata
- [ ] T014 [US3] `tests/questions.test.js`: formatos direct/hidden/truefalse (resposta correta, distrator ≠ resultado e ≥ 0), checkAnswer (vírgula, espaços, negativo), makeQuestion evita repetição, mixed cobre as 6 operações

### Agente A2 — Pontuação, ranking, progresso [US2, US4, US6]
- [ ] T020 [P] [US1] `src/core/scoring.js`
- [ ] T021 [P] [US2] `src/core/leaderboard.js`
- [ ] T022 [P] [US6] `src/core/progress.js`
- [ ] T023 Testes `tests/scoring.test.js`, `tests/leaderboard.test.js` (ordenação score/time, top-10, empate, qualifies, personal best, nome vazio/longo), `tests/progress.test.js` (estrelas máximas, stats, weakest)

### Agente A3 — Lições soma/subtração/multiplicação [US4]
- [ ] T030 [P] [US4] `src/learn/lessons/addition.js` (2 lições)
- [ ] T031 [P] [US4] `src/learn/lessons/subtraction.js` (2 lições)
- [ ] T032 [P] [US4] `src/learn/lessons/multiplication.js` (6 lições)
- [ ] T033 [US4] `tests/lessons-a.test.js`: estrutura de cada lição; 200 práticas por lição: answer correto (recalculado), último passo contém a resposta formatada, appliesTo(eq) verdadeiro para as próprias práticas com eq

### Agente A4 — Lições divisão/potências/logaritmos [US4]
- [ ] T040 [P] [US4] `src/learn/lessons/division.js` (2 lições)
- [ ] T041 [P] [US4] `src/learn/lessons/powers.js` (3 lições)
- [ ] T042 [P] [US4] `src/learn/lessons/logarithms.js` (3 lições)
- [ ] T043 [US4] `tests/lessons-b.test.js` (mesmos critérios de T033)

### Agente A5 — Shell visual [US1]
- [ ] T050 [P] `index.html`, `css/style.css` (design de contracts/ui.md)
- [ ] T051 [P] `src/ui/dom.js`, `src/ui/keypad.js`
- [ ] T052 `src/ui/app.js` (roteador completo, importando as 10 telas) + `src/ui/screens/home.js` completa + stubs mínimos das outras 9 telas (`render` mostra título "Em construção") para que o app carregue

**Checkpoint**: `npm test` verde; app abre na home.

---

## Phase 3: Engine e Solver (Onda 2 — paralela)

### Agente A6 — Engine de modos [US1, US2, US3]
- [ ] T060 [US1] `src/core/modes.js` (MODES, getMode, createGame) conforme contracts/core.md e plan.md
- [ ] T061 [US3] `tests/modes.test.js`: sprint termina em 60 s e 'stay' no erro; survival perde vidas e timeout por questão; timeattack 20 questões + penalidade; truefalse −5 não negativo; hidden; daily determinístico por data e fixa mixed/medium; practice não ranqueado; result.mistakes; submit após fim é ignorado

### Agente A7 — Índice e solver [US4, US5]
- [ ] T070 [US4] `src/learn/index.js`
- [ ] T071 [US5] `src/learn/solver.js`
- [ ] T072 `tests/solver.test.js`: 18 ids únicos em LESSONS; lessonsByOperation; explain para 500 equações de cada operação/dificuldade retorna passos não vazios cujo último passo contém o resultado; prioridade (25×24 → mul-double-half, 47×11 → mul-11, 35² → mul-square-5); explainQuestion hidden/truefalse

---

## Phase 4: Telas (Onda 3 — paralela)

### Agente A8 — Telas competitivas [US1, US2, US3]
- [ ] T080 [US1] `src/ui/screens/setup.js`
- [ ] T081 [US1] `src/ui/screens/game.js`
- [ ] T082 [US2] `src/ui/screens/result.js`
- [ ] T083 [US2] `src/ui/screens/ranking.js`

### Agente A9 — Telas educativas [US4, US5, US6]
- [ ] T090 [US4] `src/ui/screens/learn.js`, `lesson.js`
- [ ] T091 [US4] `src/ui/screens/practice.js`
- [ ] T092 [US5] `src/ui/screens/train.js`
- [ ] T093 [US6] `src/ui/screens/stats.js`

---

## Phase 5: Polish & Verificação (orquestrador)

- [ ] T100 Smoke test com Playwright de todos os cenários do quickstart.md; corrigir falhas
- [ ] T101 Verificar 360 px sem rolagem horizontal (SC-006)
- [ ] T102 README.md com instruções e lista de modos/técnicas

## Dependencies

Fase 1 → Fase 2 (A1–A5 em paralelo) → Fase 3 (A6 precisa de A1+A2; A7 precisa de A1+A3+A4) → Fase 4 (A8 precisa de A5+A6; A9 precisa de A5+A6+A7) → Fase 5.

MVP = Fases 1–3 + T080–T082 (US1 + US2).
