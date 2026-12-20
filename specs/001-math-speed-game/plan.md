# Implementation Plan: Math Sprint — Jogo de Raciocínio Matemático Rápido

**Branch**: `001-math-speed-game` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

## Summary

Jogo web estático (HTML/CSS/JS ES Modules, zero dependências) com 6 modos competitivos
(Sprint, Sobrevivência, Contra-Relógio, Verdadeiro ou Falso, Número Oculto, Desafio Diário),
ranking local top-10, área Aprender com 18 técnicas de cálculo mental (explicação, exemplos,
prática guiada com dica), modo Treino com solução passo a passo e tela de estatísticas.
Toda a lógica é pura e testada com `node --test`; a UI é um roteador por hash que orquestra os módulos.

## Technical Context

**Language/Version**: JavaScript (ES2022, ES Modules nativos)

**Primary Dependencies**: nenhuma (runtime). Testes: `node:test` + `node:assert/strict` (Node ≥ 20)

**Storage**: `localStorage` (prefixo `mathsprint:`), fallback em memória

**Testing**: `npm test` → `node --test tests/`; smoke test manual/Playwright da UI

**Target Platform**: navegadores modernos desktop e mobile

**Project Type**: web app estática (single project)

**Performance Goals**: próxima questão < 50 ms; geração de 1000 questões < 50 ms

**Constraints**: offline, sem build, ≥ 360 px de largura

**Scale/Scope**: ~10 telas, 6 geradores, 18 lições

## Faixas de dificuldade (FR-002)

Todos os inteiros são inclusivos. Nenhum operando zero em ×/÷. Divisão sempre exata.

| Operação | Fácil | Médio | Difícil |
|---|---|---|---|
| **add** | a,b ∈ [2, 20] | a,b ∈ [10, 99] | a ∈ [100, 999], b ∈ [10, 999] |
| **sub** | a ∈ [5, 20], b ∈ [1, a] (r ≥ 0) | a ∈ [20, 99], b ∈ [10, a] (r ≥ 0) | a ∈ [100, 999], b ∈ [10, 999]; resultado pode ser negativo |
| **mul** | a,b ∈ [2, 10] | 50%: a ∈ [11, 99] × b ∈ [2, 9]; 50%: a,b ∈ [11, 19] | a,b ∈ [12, 99] (30% dos casos: a ∈ [101, 999] × b ∈ [2, 9]) |
| **div** | b ∈ [2, 10], r ∈ [2, 10], a = b·r | b ∈ [2, 12], r ∈ [11, 30] | b ∈ [11, 25], r ∈ [11, 60] |
| **pow** | square a ∈ [2, 12]; sqrt de a² com a ∈ [2, 12]; power 2^b com b ∈ [1, 6] | square/sqrt a ∈ [11, 25]; cube/cbrt a ∈ [2, 6]; power base ∈ {2,3,5,10}, resultado ≤ 10 000 | square/sqrt a ∈ [26, 60] ∪ {65,75,85,95}; cube/cbrt a ∈ [2, 12]; power base ∈ [2, 9], expoente ≥ 2, resultado ≤ 100 000 |
| **log** | base ∈ {2, 10}; 2^k, k ∈ [1, 6]; 10^k, k ∈ [1, 4] | base ∈ {2,3,5,10}; k ∈ [0, 8] com argumento ≤ 100 000 (k=0 → argumento 1) | base ∈ [2, 10]; k ∈ [0, 16] com argumento ≤ 1 000 000 |
| **mixed** | escolhe uniformemente uma das 6 operações acima com a mesma dificuldade | | |

Para **pow**, cada `kind` (square, sqrt, cube, cbrt, power) é sorteado com igual chance entre os disponíveis na dificuldade.

## Pontuação (FR-006)

- `DIFFICULTY_MULT = { easy: 1, medium: 2, hard: 3 }`
- `OPERATION_WEIGHT = { add: 1, sub: 1, mul: 1.5, div: 1.5, pow: 2, log: 2 }`
- `comboMultiplier(streak) = 1 + 0.25 × min(4, floor(streak / 5))` — `streak` = acertos consecutivos **antes** desta resposta (máx. 2×).
- `pointsFor(question, streak) = round(10 × DIFFICULTY_MULT × OPERATION_WEIGHT × comboMultiplier)`
- V/F: erro subtrai 5 pontos (pontuação nunca < 0). Contra-Relógio/Diário: erro = +5 000 ms.

## Modos (FR-003)

| id | Nome | Duração | Limite | Vidas | Formato | Ao errar | Ranking |
|---|---|---|---|---|---|---|---|
| `sprint` | Sprint | 60 s | — | — | direct | permanece na questão (pode pular = erro) | pontos ↓ |
| `survival` | Sobrevivência | — | — | 3 | direct | perde vida, próxima | pontos ↓ |
| `timeattack` | Contra-Relógio | — | 20 | — | direct | +5 s, próxima | tempo ↑ (só se completar) |
| `truefalse` | Verdadeiro ou Falso | 60 s | — | — | truefalse | −5 pts, próxima | pontos ↓ |
| `hidden` | Número Oculto | 60 s | — | — | hidden | permanece (pode pular) | pontos ↓ |
| `daily` | Desafio Diário | — | 15 | — | direct, op `mixed`, dif `medium`, semente pela data | +5 s, próxima | tempo ↑ |
| `practice` | Treino | — | — | — | direct | mostra solução, próxima | não ranqueado |

Sobrevivência: tempo por questão começa em 10 000 ms, multiplica por 0,9 a cada 5 acertos, mínimo 2 500 ms. Estourar o tempo = perde vida.

## Constitution Check

| Princípio | Gate | Status |
|---|---|---|
| I. Velocidade | Auto-aceitação, teclado físico + tela, troca de questão síncrona | ✅ previsto em `contracts/ui.md` |
| II. Aprender Fazendo | 18 lições + Treino com solução; resultado mostra erros | ✅ |
| III. Lógica pura | `src/core` e `src/learn` sem DOM; testes por gerador verificando `evaluate` | ✅ |
| IV. Zero deps | Sem `dependencies`; `package.json` apenas com script de teste | ✅ |
| V. Contratos | `contracts/core.md`, `contracts/learn.md`, `contracts/ui.md` | ✅ |

Re-check pós-design: ✅ nenhum desvio.

## Project Structure

### Documentation (this feature)

```text
specs/001-math-speed-game/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── core.md      # rng, format, storage, questions, generators, scoring, leaderboard, progress, modes
│   ├── learn.md     # lições, índice, solver
│   └── ui.md        # rotas, telas, componentes, design
└── tasks.md
```

### Source Code (repository root)

```text
index.html
css/style.css
package.json                 # {"type":"module","scripts":{"test":"node --test tests/"}}
src/
├── core/
│   ├── rng.js               # PRNG com semente, todayKey
│   ├── format.js            # renderização de números/expressões, parseAnswer
│   ├── storage.js           # wrapper localStorage + memória
│   ├── generators/
│   │   ├── addition.js
│   │   ├── subtraction.js
│   │   ├── multiplication.js
│   │   ├── division.js
│   │   ├── powers.js
│   │   └── logarithms.js
│   ├── questions.js         # OPERATIONS, DIFFICULTIES, evaluate, makeQuestion, checkAnswer
│   ├── scoring.js
│   ├── leaderboard.js
│   ├── progress.js
│   └── modes.js             # MODES + createGame (engine puro)
├── learn/
│   ├── lessons/
│   │   ├── addition.js  subtraction.js  multiplication.js
│   │   └── division.js  powers.js  logarithms.js
│   ├── index.js             # LESSONS, getLesson, lessonsByOperation
│   └── solver.js            # explain(eq)
└── ui/
    ├── app.js               # bootstrap + roteador por hash
    ├── dom.js               # helpers h(), clear()
    ├── keypad.js            # teclado numérico na tela
    └── screens/
        ├── home.js  setup.js  game.js  result.js  ranking.js
        └── learn.js  lesson.js  practice.js  train.js  stats.js
tests/
├── rng.test.js  format.test.js  storage.test.js
├── generators.test.js  questions.test.js
├── scoring.test.js  leaderboard.test.js  progress.test.js  modes.test.js
└── lessons.test.js  solver.test.js
```

**Structure Decision**: projeto único estático; `src/core` e `src/learn` são puros (testáveis no Node), `src/ui` depende de DOM.

## Complexity Tracking

Nenhuma violação.
