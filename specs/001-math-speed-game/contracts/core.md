# Contract: Core (`src/core/*`)

Todos os módulos são ES Modules puros (sem DOM, sem `window`), exportações **nomeadas**,
importações com caminho relativo e extensão `.js`. Teste: `node --test tests/`.

---

## `src/core/rng.js`

```js
export function createRng(seed)      // seed: number (uint32). Algoritmo mulberry32.
// retorna {
//   next(): number            // float em [0, 1)
//   int(min, max): number     // inteiro uniforme em [min, max] inclusive
//   pick(array): any          // elemento aleatório
//   shuffle(array): any[]     // NOVA array embaralhada (Fisher–Yates), não altera a original
//   chance(p): boolean        // true com probabilidade p
// }
export function seedFromString(str)  // FNV-1a 32 bits → uint32
export function randomSeed()         // uint32 aleatório (Math.random)
export function todayKey(date = new Date())  // 'YYYY-MM-DD' no fuso local
```

## `src/core/format.js`

```js
export const SYMBOLS = { add: '+', sub: '−', mul: '×', div: '÷', sqrt: '√', cbrt: '∛', eq: '=' };
export function formatNumber(n)
//  inteiros: |n| ≥ 10000 agrupa milhares com U+202F ('65 536'); senão String(n). Negativo usa '−' (U+2212).
//  não inteiros: até 2 casas, vírgula decimal, sem zeros à direita (12.5 → '12,5'; 3.14159 → '3,14').
export function toSuperscript(n)     // 10 → '¹⁰', -2 → '⁻²'
export function toSubscript(n)       // 10 → '₁₀'
export function renderExpression(eq) // lado esquerdo:
//  add 'a + b' | sub 'a − b' | mul 'a × b' | div 'a ÷ b' | square 'a²' | cube 'a³'
//  power 'a' + toSuperscript(b) | sqrt '√a' | cbrt '∛a' | log 'log' + toSubscript(b) + ' ' + a
//  (todos os números via formatNumber; operandos negativos não ocorrem)
export function renderEquation(eq, { hide = null, claimed } = {})
//  hide=null & claimed definido → `${renderExpression(eq)} = ${formatNumber(claimed)}`
//  hide='result' → `${renderExpression(eq)} = ?`
//  hide='a' → substitui a por '?': '? + 7 = 12', '?² = 144', '√? = 12', '∛? = 3', '? ÷ 4 = 9', 'log₂ ? = 5', '?³ = 27', '?⁵ = 32'
//  hide='b':
//    add/sub/mul/div → '12 − ? = 5'
//    power → `${a}ˣ = ${result}` e o texto termina com '  (x = ?)'  ex.: '2ˣ = 32  (x = ?)'
//    log   → `logₓ ${a} = ${result}  (x = ?)`
export function parseAnswer(raw)
//  aceita string; remove espaços (inclusive U+202F); ',' → '.'; '−' → '-'.
//  válido: /^-?\d+(\.\d+)?$/ → Number; caso contrário null ('' '-' '1.' 'abc' → null)
```

## `src/core/storage.js`

```js
export function createMemoryBackend()   // { getItem, setItem, removeItem, clear } em Map
export function createStorage(backend = globalThis.localStorage)
// → { available: boolean, get(key, fallback), set(key, value): boolean, remove(key) }
//   chaves recebem prefixo 'mathsprint:'; valores JSON.
//   Se backend indefinido ou lançar erro ao testar escrita → usa memória e available=false.
//   get com JSON inválido → fallback. Nenhum método lança exceção.
export const storage   // instância padrão: createStorage()
```

---

## `src/core/generators/*.js`

Cada arquivo exporta **uma** função:

```js
export function generate(difficulty, rng) // → Equation (ver data-model.md)
```

| Arquivo | kinds produzidos |
|---|---|
| `addition.js` | `add` |
| `subtraction.js` | `sub` |
| `multiplication.js` | `mul` |
| `division.js` | `div` |
| `powers.js` | `square`, `sqrt`, `cube`, `cbrt`, `power` (conforme dificuldade) |
| `logarithms.js` | `log` |

Faixas exatas: tabela "Faixas de dificuldade" em `plan.md`. `result` deve ser sempre o valor exato.
Objeto retornado contém somente `kind`, `a`, `result` e (quando aplicável) `b`.

## `src/core/questions.js`

```js
export const OPERATIONS = [
  { id: 'add',   label: 'Soma',              short: '+'   },
  { id: 'sub',   label: 'Subtração',         short: '−'   },
  { id: 'mul',   label: 'Multiplicação',     short: '×'   },
  { id: 'div',   label: 'Divisão',           short: '÷'   },
  { id: 'pow',   label: 'Potências e Raízes',short: 'x²'  },
  { id: 'log',   label: 'Logaritmos',        short: 'log' },
  { id: 'mixed', label: 'Misto',             short: '∗'   },
];
export const DIFFICULTIES = [
  { id: 'easy', label: 'Fácil' }, { id: 'medium', label: 'Médio' }, { id: 'hard', label: 'Difícil' },
];
export function operationOfKind(kind)            // 'square' → 'pow', etc.
export function evaluate(eq)                     // recalcula o resultado a partir de kind/a/b (log/raízes: Math.round do valor, exato p/ entradas válidas)
export function generateEquation(operation, difficulty, rng)  // 'mixed' sorteia entre as 6
export function toQuestion(eq, difficulty, format, rng)
//  direct    → text = renderExpression(eq), answer = eq.result
//  hidden    → escolhe slot com rng:
//              add/sub/mul/div: 'a' ou 'b' | square/cube/sqrt/cbrt: 'a' | power/log: 'a' ou 'b'
//              text = renderEquation(eq, {hide}), answer = eq[hide]
//  truefalse → 50%: claimed = result (answer 1); senão claimed = distrator ≠ result (answer 0)
//              distrator plausível: add/sub: ±1..3 ou ±10; mul/div/pow: ±(1..3), ±10 ou ±a; log/sqrt/cbrt: ±1
//              distrator nunca negativo se result ≥ 0
//              text = renderEquation(eq, {claimed})
//  tolerance = 0; id = `${format}:${text}`
export function makeQuestion(operation, difficulty, rng, format = 'direct', previousId = null)
//  gera até 20 tentativas para evitar question.id === previousId
export function checkAnswer(question, raw)
//  const v = parseAnswer(raw); v !== null && Math.abs(v - question.answer) <= question.tolerance + 1e-9
```

## `src/core/scoring.js`

```js
export const DIFFICULTY_MULT = { easy: 1, medium: 2, hard: 3 };
export const OPERATION_WEIGHT = { add: 1, sub: 1, mul: 1.5, div: 1.5, pow: 2, log: 2 };
export const WRONG_PENALTY_POINTS = 5;
export const TIME_PENALTY_MS = 5000;
export function comboMultiplier(streak)          // 1 + 0.25 * Math.min(4, Math.floor(streak / 5))
export function pointsFor(question, streak)      // Math.round(10 * DIFF * WEIGHT * combo); usa question.operation/difficulty
export function starsFor(correct, total)         // total=0 → 0; ≥0.9 → 3; ≥0.7 → 2; ≥0.5 → 1; senão 0
```

## `src/core/leaderboard.js`

```js
export const MAX_ENTRIES = 10;
export function leaderboardKey(modeId, operation, difficulty, dateKey)
//  modeId 'daily' → `daily:${dateKey}`; senão `${modeId}:${operation}:${difficulty}`
export function createLeaderboard(storage)
// → {
//   list(key): Entry[]                                 // storage 'lb:'+key, já ordenado
//   qualifies(key, value, rankBy): boolean             // lista < 10 ou melhor que o 10º (estritamente)
//   add(key, entry, rankBy): number                    // insere ordenado; posição 1-based ou 0 se não entrou
//                                                       // empate: entrada mais antiga fica na frente; nome trim, vazio → 'Jogador', máx 16 chars
//   personalBest(key): number|null                     // storage 'pb:'+key
//   updatePersonalBest(key, value, rankBy): { isNew: boolean, previous: number|null }
// }
// rankBy 'score' → maior é melhor; 'time' → menor é melhor.
```

## `src/core/progress.js`

```js
export function createProgress(storage)
// → {
//   getPlayerName(): string ('' se nenhum) ; setPlayerName(name)  (trim, máx 16)
//   getLessonStars(id): 0..3 ; setLessonStars(id, stars)  (guarda o MAIOR) ; getAllLessonStars(): {id: n}
//   recordAnswer(operation, correct: boolean, timeMs)   // acumula em 'stats'
//   getStats(): { [op]: { answered, correct, totalMs } }  (ops sem dados ausentes)
//   getWeakestOperation(): op|null   // entre ops com answered ≥ 10: menor precisão; empate → maior tempo médio
//   reset()                          // apaga stats e stars
// }
```

## `src/core/modes.js`

```js
export const MODES = [ /* ordem: sprint, survival, timeattack, truefalse, hidden, daily, practice */ ];
// Mode = {
//   id, name, description (1 frase pt-BR), icon (1 emoji),
//   durationMs: number|null, questionLimit: number|null, lives: number|null,
//   format: 'direct'|'hidden'|'truefalse',
//   onWrong: 'stay'|'next', canSkip: boolean,
//   penaltyMs: number, wrongPoints: number,
//   perQuestion: { startMs, factor, every, minMs } | null,
//   rankBy: 'score'|'time', ranked: boolean,
//   fixedOperation: string|null, fixedDifficulty: string|null, daily: boolean,
//   showSolution: boolean,
// }
// Valores: ver tabela "Modos" em plan.md. sprint/hidden: canSkip true.
export function getMode(id)
export function createGame({ modeId, operation, difficulty, seed, now = Date.now(), dateKey = todayKey() })
//  daily: operation='mixed', difficulty='medium', seed=seedFromString('daily-'+dateKey) (ignora args)
//  fixedOperation/fixedDifficulty sobrescrevem args.
//  seed ausente → randomSeed().
// → Game {
//   mode, operation, difficulty, dateKey,
//   question: Question                       // questão atual (getter)
//   submit(raw, now): { correct, points, expected, finished }
//      correto: score += pointsFor(q, streak); streak++; correct++; avança para próxima questão
//      errado: wrong++; streak=0; score = max(0, score - wrongPoints); penalidade += penaltyMs;
//              lives-- se lives; onWrong 'next' avança, 'stay' mantém a questão
//      registra em history: { text, operation, answer: q.answer, given: raw, correct, timeMs }
//        (timeMs = now - início da questão atual; em 'stay', o erro não reinicia o tempo da questão)
//      termina quando: lives chega a 0; answered === questionLimit; ou tempo esgotado (checado antes de processar)
//      chamada após finished → ignora e retorna { correct:false, points:0, expected, finished:true }
//   skip(now): equivale a um erro com given '' e avança (somente se mode.canSkip)
//   tick(now): { finished, questionTimedOut }
//      durationMs esgotado → finaliza
//      perQuestion: se now - início da questão ≥ limite atual → conta erro (given '⏱'), perde vida, avança
//   finish(now): finaliza manualmente
//   state(now): { status: 'running'|'finished', score, correct, wrong, answered, streak, bestStreak, lives,
//                 questionIndex /*1-based*/, questionLimit, timeLeftMs /*null sem duração*/,
//                 questionTimeLeftMs /*null sem perQuestion*/, elapsedMs, penaltyMs }
//   result(): Result
// }
// answered = correct + wrong em modos onWrong 'next'; em 'stay' answered = correct + skips
// limite atual perQuestion = max(minMs, startMs * factor ** floor(correct / every))
//
// Result = {
//   modeId, operation, difficulty, dateKey, score, correct, wrong, answered,
//   elapsedMs, totalTimeMs /* elapsedMs + penaltyMs */, avgMs /* elapsedMs / max(1, correct) */,
//   bestStreak, history, mistakes: [{ text, answer, given }] /* history não corretos, sem duplicar texto */,
//   rankBy, rankValue /* score ou totalTimeMs */, completed /* questionLimit atingido, ou true se sem limite */,
//   qualifiesForRanking /* mode.ranked && (rankBy==='score' ? score>0 : completed) */, finishedAt /* ISO */
// }
```
