# Contract: Aprender (`src/learn/*`)

Módulos puros (sem DOM). Textos em pt-BR. Números exibidos com `formatNumber`, símbolos de `SYMBOLS`
(`src/core/format.js`). Aleatoriedade somente via `rng` recebido (`src/core/rng.js`).

## Lesson

```js
{
  id: string,               // ver lista abaixo (exatamente estes ids)
  operation: 'add'|'sub'|'mul'|'div'|'pow'|'log',
  title: string,            // curto, ex.: 'Multiplicar por 11'
  summary: string,          // 1 frase
  explanation: string[],    // 2–4 parágrafos curtos, texto puro
  examples: [ { problem: string, steps: string[], answer: string } ],   // ≥ 2 exemplos
  generate(rng): PracticeQuestion,   // questão específica da técnica
  appliesTo(eq): boolean,            // true se a técnica é uma boa forma de resolver esta Equation (formato direct)
  explain(eq): string[],             // passos aplicados a esta Equation (usado por generate e pelo solver)
}
// PracticeQuestion = { text, answer: number, tolerance: number, steps: string[], eq: Equation|null, choices?: [{label, value:number}] }
//   Quando eq !== null: text = renderExpression(eq), answer = eq.result, steps = explain(eq).
//   Lições cuja prática não cabe em Equation (ex.: divisibilidade, propriedades do log) usam eq: null
//   e appliesTo sempre retorna false.
//   choices: só quando a resposta é escolha (ex.: Sim=1 / Não=0).
```

Passos: frases curtas, cada uma com uma conta, ex. para 47 + 38 (arredondar e compensar):
`['38 está perto de 40: 38 = 40 − 2', '47 + 40 = 87', 'Compense o 2 a mais: 87 − 2 = 85']`.
O último passo DEVE conter o resultado final.

## Lições obrigatórias (ids e regras de geração da prática)

| Arquivo | id | Técnica | Prática (`generate`) | appliesTo(eq) |
|---|---|---|---|---|
| addition.js | `add-left-to-right` | Somar da esquerda para a direita (centenas, dezenas, unidades) | add, a,b ∈ [23, 98] | kind add e a,b ≥ 10 |
| addition.js | `add-round-compensate` | Arredondar e compensar | add, b com unidade 7, 8 ou 9, a ∈ [12, 89] | kind add e unidade de a ou b ∈ {7,8,9} |
| subtraction.js | `sub-complement` | Complemento para 100/1000 (100 − 37: complete 37 até 100) | sub, a ∈ {100, 1000}, b ∈ [11, a−1] | kind sub e a ∈ {100, 1000, 10000} |
| subtraction.js | `sub-round` | Arredondar o subtraendo (83 − 29 = 83 − 30 + 1) | sub, b com unidade 7/8/9, a ∈ [b+5, 150] | kind sub e unidade de b ∈ {7,8,9} |
| multiplication.js | `mul-11` | ×11 de dois dígitos (somar dígitos no meio, com vai-um) | mul, a ∈ [12, 99], b = 11 | kind mul e um fator é 11 e o outro tem 2 dígitos |
| multiplication.js | `mul-5` | ×5 = ×10 ÷ 2 | mul, a ∈ [12, 998], b = 5 | kind mul e um fator é 5 |
| multiplication.js | `mul-square-5` | Quadrado de número terminado em 5 (n(n+1) seguido de 25) | square, a ∈ {15,25,…,95} (kind `square`) | kind square, a % 10 === 5 |
| multiplication.js | `mul-double-half` | Dobrar e dividir pela metade (25 × 24 = 50 × 12 = 100 × 6) | mul, um fator ∈ {25, 50, 15, 35, 45}, outro par ∈ [4, 48] | kind mul, um fator par e o outro termina em 5 |
| multiplication.js | `mul-near-100` | Perto de 100 (base 100: 97 × 96 → 93 | 12) | mul, a,b ∈ [88, 112] | kind mul, ambos em [85, 115] |
| multiplication.js | `mul-distributive` | Decomposição/distributiva (23 × 7 = 20×7 + 3×7) | mul, a ∈ [13, 99], b ∈ [3, 9] | kind mul (sempre — fallback de multiplicação) |
| division.js | `div-5` | ÷5 = ×2 ÷ 10 | div, b = 5, a múltiplo de 5 ∈ [15, 995] | kind div e b === 5 |
| division.js | `div-divisibility` | Critérios de divisibilidade (2, 3, 4, 5, 6, 9, 10) | eq: null; texto `'738 é divisível por 9?'`, choices Sim(1)/Não(0), número ∈ [100, 9999], ~50% divisível | false |
| powers.js | `pow-perfect-squares` | Raiz quadrada exata pela terminação e dezena (√2116: termina em 6 → raiz termina em 4 ou 6 [1→1/9, 4→2/8, 5→5, 6→4/6, 9→3/7, 0→0]; 40²=1600 < 2116 < 2500 → 46) | sqrt, a = n², n ∈ [11, 99] | kind sqrt e √a inteiro |
| powers.js | `pow-sqrt-estimate` | Estimativa de raiz não exata (√50 ≈ 7 + (50−49)/(2·7) ≈ 7,1) | sqrt de não-quadrado ∈ [10, 400]; answer = round(√a, 1 casa), tolerance 0.1; eq: {kind:'sqrt', a, result: answer} | false |
| powers.js | `pow-cube-root` | Raiz cúbica de cubo perfeito (último dígito + milhar) | cbrt, a = n³, n ∈ [2, 99] | kind cbrt |
| logarithms.js | `log-as-exponent` | Log é expoente: log_b a = x ⇔ bˣ = a | log, base ∈ {2,3,5,10}, k ∈ [1, 8], arg ≤ 100 000 | kind log |
| logarithms.js | `log-properties` | Produto, quociente e potência | eq: null; ex.: `'log₂ 8 + log₂ 4'` → 5, `'log₃ 243 − log₃ 9'` → 3, `'log₂ 8³'` → 9 | false |
| logarithms.js | `log-count-digits` | ⌊log₁₀ N⌋ = (nº de dígitos de N) − 1 | eq: null; texto `'⌊log₁₀ 45 000⌋'` (formatNumber), N ∈ [2, 10⁹) | false |

Cada arquivo de lições exporta: `export const lessons = [ ... ]` na ordem da tabela.

## `src/learn/index.js`

```js
export const LESSONS            // todas, na ordem: add, sub, mul, div, pow, log (ordem da tabela)
export function getLesson(id)   // Lesson | undefined
export function lessonsByOperation()  // [{ operation, label /* de OPERATIONS */, lessons: Lesson[] }] (sem 'mixed')
```

## `src/learn/solver.js`

```js
export const PRIORITY = {
  add: ['add-round-compensate', 'add-left-to-right'],
  sub: ['sub-complement', 'sub-round'],
  mul: ['mul-11', 'mul-near-100', 'mul-double-half', 'mul-5', 'mul-distributive'],
  div: ['div-5'],
  pow: ['mul-square-5', 'pow-perfect-squares', 'pow-cube-root'],
  log: ['log-as-exponent'],
};
export function explain(eq)
// operação = operationOfKind(eq.kind); percorre PRIORITY[op]; primeira lição com appliesTo(eq) → { lessonId, steps: lesson.explain(eq) }
// senão fallback genérico → { lessonId: null, steps: [...] } com ao menos 1 passo terminando no resultado, por kind:
//   add/sub/mul: '47 + 38 = 85'; div: 'Pense na multiplicação: 7 × ? = 56 → 8'; square: '13² = 13 × 13 = 169';
//   cube: '4³ = 4 × 4 × 4 = 64'; power: '2⁵ = 2 × 2 × 2 × 2 × 2 = 32'; sqrt sem lição: '12 × 12 = 144, então √144 = 12'
export function explainQuestion(question)
// direct → explain(question.eq)
// hidden → [ passo de inversão (ex.: '? × 7 = 63 → ? = 63 ÷ 7'), ...explain(eq).steps ] e resposta question.answer no último passo
// truefalse → [ ...explain(eq).steps, `O resultado correto é ${r}; a afirmação é ${'verdadeira'|'falsa'}.` ]
// → { lessonId, steps }
```
