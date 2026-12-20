# Data Model: Math Sprint

## Equation (canônica, produzida pelos geradores)

```js
{ kind, a, b, result }
```

| kind | Significado | b |
|---|---|---|
| `add` | a + b = result | obrigatório |
| `sub` | a − b = result | obrigatório |
| `mul` | a × b = result | obrigatório |
| `div` | a ÷ b = result (exata) | obrigatório |
| `square` | a² = result | ausente |
| `cube` | a³ = result | ausente |
| `sqrt` | √a = result (a quadrado perfeito, exceto lição de estimativa) | ausente |
| `cbrt` | ∛a = result | ausente |
| `power` | a^b = result | expoente |
| `log` | log_b(a) = result | base |

Operação de um kind: add→add, sub→sub, mul→mul, div→div, square/cube/sqrt/cbrt/power→pow, log→log.

## Question

```js
{
  id: string,            // `${format}:${text}` — usado para evitar repetição consecutiva
  operation: 'add'|'sub'|'mul'|'div'|'pow'|'log',   // operação real (nunca 'mixed')
  difficulty: 'easy'|'medium'|'hard',
  format: 'direct'|'hidden'|'truefalse',
  eq: Equation,
  text: string,          // o que é exibido
  answer: number,        // truefalse: 1 = verdadeiro, 0 = falso
  tolerance: number,     // 0 nos modos de jogo
  hidden?: 'a'|'b'|'result',  // formato hidden
  claimed?: number,           // formato truefalse: resultado exibido
}
```

## PracticeQuestion (lições)

```js
{ text, answer, tolerance = 0, steps: string[], eq?: Equation|null, choices?: [{label, value}] }
```

## GameState snapshot / Result — ver `contracts/core.md` (modes.js)

## LeaderboardEntry

```js
{ name: string (1–16), value: number, correct: number, date: string /* ISO */ }
```

## Persistência (`localStorage`, prefixo `mathsprint:`)

| Chave | Valor |
|---|---|
| `lb:<mode>:<op>:<diff>` | `LeaderboardEntry[]` (≤ 10, ordenado) |
| `lb:daily:<YYYY-MM-DD>` | `LeaderboardEntry[]` |
| `pb:<mesma chave do lb sem prefixo lb:>` | `number` (recorde pessoal) |
| `player` | `string` (nome) |
| `stars` | `{ [lessonId]: 0..3 }` |
| `stats` | `{ [op]: { answered, correct, totalMs } }` |

## Estados

Game: `running` → `finished`. Lição prática: `question` → `feedback` → … → `done` (10 questões).
