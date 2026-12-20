// Lições de multiplicação e quadrado: ×11, ×5, quadrado de terminado em 5, dobrar e dividir ao meio,
// perto de 100 e decomposição distributiva. Módulo puro, sem DOM.
import { formatNumber, renderExpression } from '../../core/format.js';

const fmt = formatNumber;

function question(eq, steps) {
  return { text: renderExpression(eq), answer: eq.result, tolerance: 0, steps, eq };
}

function workedExample(eq, explain) {
  return { problem: renderExpression(eq), steps: explain(eq), answer: fmt(eq.result) };
}

const isTwoDigit = (n) => n >= 10 && n <= 99;

// ×11: para dois dígitos t u, o resultado é t (t+u) u, com vai-um se t+u ≥ 10.
export function explainMul11(eq) {
  const { a, b, result } = eq;
  if (!((a === 11 && isTwoDigit(b)) || (b === 11 && isTwoDigit(a)))) {
    return [`${fmt(a)} × ${fmt(b)} = ${fmt(result)}`];
  }
  const other = a === 11 ? b : a;
  const t = Math.floor(other / 10);
  const u = other % 10;
  const mid = t + u;
  if (mid < 10) {
    return [`${t} + ${u} = ${mid}`, `Coloque ${mid} no meio: ${fmt(result)}`];
  }
  return [`${t} + ${u} = ${mid}`, `Coloque ${mid - 10} no meio e some 1 ao ${t}: ${fmt(result)}`];
}

// ×5 = ×10 ÷ 2.
export function explainMul5(eq) {
  const { a, b, result } = eq;
  if (a !== 5 && b !== 5) return [`${fmt(a)} × ${fmt(b)} = ${fmt(result)}`];
  const other = a === 5 ? b : a;
  const tens = other * 10;
  return [`Multiplique por 10: ${fmt(other)} × 10 = ${fmt(tens)}`, `Divida por 2: ${fmt(tens)} ÷ 2 = ${fmt(result)}`];
}

// n5 ao quadrado: n × (n+1) seguido de 25.
export function explainSquare5(eq) {
  const { a, result } = eq;
  const n = Math.floor(a / 10);
  const p = n * (n + 1);
  return [
    `Dezena ${fmt(n)}, próximo ${fmt(n + 1)}: ${fmt(n)} × ${fmt(n + 1)} = ${fmt(p)}`,
    `Coloque 25 no final de ${fmt(p)}: ${fmt(result)}`,
  ];
}

// Dobra o fator que termina em 5 e divide o par ao meio até chegar a múltiplo de 100 (ou até o par acabar).
export function explainDoubleHalf(eq) {
  const { a, b, result } = eq;
  const aIsFive = a % 10 === 5;
  const bIsFive = b % 10 === 5;
  if (aIsFive === bIsFive) return [`${fmt(a)} × ${fmt(b)} = ${fmt(result)}`];
  const five = aIsFive ? a : b;
  const even = aIsFive ? b : a;
  const show = (x, y) => (aIsFive ? `${fmt(x)} × ${fmt(y)}` : `${fmt(y)} × ${fmt(x)}`);
  const steps = [];
  let x = five;
  let y = even;
  while (x % 100 !== 0 && y > 0 && y % 2 === 0 && !(x % 10 === 0 && (x * 2) % 100 !== 0)) {
    const px = x;
    const py = y;
    x = px * 2;
    y = py / 2;
    steps.push(`Dobre ${fmt(px)} e divida ${fmt(py)} ao meio: ${show(x, y)}`);
  }
  steps.push(`Agora: ${show(x, y)} = ${fmt(result)}`);
  return steps;
}

const signed = (d) => (d < 0 ? `(${fmt(d)})` : fmt(d));

function nearText(n, d) {
  if (d === 0) return `${fmt(n)} é 100`;
  return `${fmt(n)} = 100 ${d < 0 ? '−' : '+'} ${fmt(Math.abs(d))}`;
}

// Base 100: a × b = (a + (b − 100)) × 100 + (a − 100)(b − 100). Ex.: 97 × 96 = 93 × 100 + 12 = 9312.
export function explainNear100(eq) {
  const { a, b, result } = eq;
  const da = a - 100;
  const db = b - 100;
  const base = a + db;
  const cross = da * db;
  const hundreds = base * 100;
  const closing = cross >= 0
    ? `${fmt(hundreds)} + ${fmt(cross)} = ${fmt(result)}`
    : `${fmt(hundreds)} − ${fmt(-cross)} = ${fmt(result)}`;
  return [
    `Escreva ${nearText(a, da)} e ${nearText(b, db)}`,
    `Ajuste o primeiro pela diferença do segundo: ${fmt(a)} ${db < 0 ? '−' : '+'} ${fmt(Math.abs(db))} = ${fmt(base)}`,
    `Multiplique as diferenças: ${signed(da)} × ${signed(db)} = ${fmt(cross)}`,
    `Junte: ${closing}`,
  ];
}

// Partes não nulas de n por valor posicional: 23 → [20, 3]; 105 → [100, 5].
function nonZeroParts(n) {
  const digits = String(n);
  const parts = [];
  for (let i = 0; i < digits.length; i++) {
    const d = Number(digits[i]);
    if (d !== 0) parts.push(d * 10 ** (digits.length - 1 - i));
  }
  return parts;
}

// Distributiva: decompõe o maior fator e multiplica cada parte pelo outro.
export function explainDistributive(eq) {
  const { a, b, result } = eq;
  const big = a >= b ? a : b;
  const other = big === a ? b : a;
  if (big < 0 || other < 0) return [`${fmt(a)} × ${fmt(b)} = ${fmt(result)}`];
  const parts = nonZeroParts(big);
  if (parts.length < 2) return [`${fmt(a)} × ${fmt(b)} = ${fmt(result)}`];
  const products = parts.map((p) => p * other);
  return [
    `Decomponha ${fmt(big)} = ${parts.map((p) => fmt(p)).join(' + ')}`,
    ...parts.map((p, i) => `${fmt(p)} × ${fmt(other)} = ${fmt(products[i])}`),
    `Some: ${products.map((p) => fmt(p)).join(' + ')} = ${fmt(result)}`,
  ];
}

const sq = (a) => ({ kind: 'square', a, result: a * a });

export const lessons = [
  {
    id: 'mul-11',
    operation: 'mul',
    title: 'Multiplicar por 11',
    summary: 'Num número de dois dígitos, some os dígitos e coloque a soma no meio.',
    explanation: [
      'Multiplicar um número de dois dígitos por 11 é escrever o primeiro dígito, a soma dos dois dígitos e o último dígito, nessa ordem.',
      'Se a soma passar de 9, ela tem dois algarismos: o 1 vai para a casa da frente, somado ao primeiro dígito.',
      'Em 47 × 11, a soma é 4 + 7 = 11: o 1 fica no meio e o outro 1 soma ao 4, resultando em 517.',
    ],
    examples: [
      workedExample({ kind: 'mul', a: 85, b: 11, result: 935 }, explainMul11),
      workedExample({ kind: 'mul', a: 11, b: 47, result: 517 }, explainMul11),
    ],
    generate(rng) {
      const a = rng.int(12, 99);
      const eq = { kind: 'mul', a, b: 11, result: a * 11 };
      return question(eq, explainMul11(eq));
    },
    appliesTo(eq) {
      return eq.kind === 'mul' && ((eq.a === 11 && isTwoDigit(eq.b)) || (eq.b === 11 && isTwoDigit(eq.a)));
    },
    explain(eq) {
      return explainMul11(eq);
    },
  },
  {
    id: 'mul-5',
    operation: 'mul',
    title: 'Multiplicar por 5',
    summary: 'Multiplique por 10 e depois divida o resultado por 2.',
    explanation: [
      'Multiplicar por 5 é o mesmo que multiplicar por 10 e dividir o resultado por 2.',
      'Multiplicar por 10 é fácil: basta acrescentar um zero. Depois, a metade desse número é o resultado.',
      'O método vale para qualquer número: 36 × 5 = 360 ÷ 2 = 180.',
    ],
    examples: [
      workedExample({ kind: 'mul', a: 36, b: 5, result: 180 }, explainMul5),
      workedExample({ kind: 'mul', a: 74, b: 5, result: 370 }, explainMul5),
    ],
    generate(rng) {
      const a = rng.int(12, 998);
      const eq = { kind: 'mul', a, b: 5, result: a * 5 };
      return question(eq, explainMul5(eq));
    },
    appliesTo(eq) {
      return eq.kind === 'mul' && (eq.a === 5 || eq.b === 5);
    },
    explain(eq) {
      return explainMul5(eq);
    },
  },
  {
    id: 'mul-square-5',
    operation: 'mul',
    title: 'Quadrado de número terminado em 5',
    summary: 'Multiplique a dezena pelo número seguinte e escreva 25 no final.',
    explanation: [
      'Todo número terminado em 5 pode ser escrito como n5, em que n é a dezena. Em 35, por exemplo, n é 3.',
      'Para elevá-lo ao quadrado, multiplique n pelo número seguinte, n + 1, e escreva 25 no final do resultado.',
      'Assim, 35² = 3 × 4 = 12 e o resultado é 1225. A regra vale para qualquer número terminado em 5.',
    ],
    examples: [
      workedExample(sq(35), explainSquare5),
      workedExample(sq(75), explainSquare5),
    ],
    generate(rng) {
      const a = rng.int(1, 9) * 10 + 5;
      const eq = sq(a);
      return question(eq, explainSquare5(eq));
    },
    appliesTo(eq) {
      return eq.kind === 'square' && eq.a % 10 === 5;
    },
    explain(eq) {
      return explainSquare5(eq);
    },
  },
  {
    id: 'mul-double-half',
    operation: 'mul',
    title: 'Dobrar e dividir ao meio',
    summary: 'Dobre o fator que termina em 5 e divida o outro pela metade até chegar a um número redondo.',
    explanation: [
      'Quando um dos fatores é par e o outro termina em 5, a conta pode ficar muito mais simples.',
      'Dobre o fator que termina em 5 e divida o par pela metade. O produto não muda. Repita até obter um número redondo, como 100.',
      'Exemplo: 25 × 24 = 50 × 12 = 100 × 6 = 600.',
    ],
    examples: [
      workedExample({ kind: 'mul', a: 25, b: 24, result: 600 }, explainDoubleHalf),
      workedExample({ kind: 'mul', a: 15, b: 24, result: 360 }, explainDoubleHalf),
    ],
    generate(rng) {
      const five = rng.pick([25, 15, 35, 45]);
      const even = rng.int(2, 24) * 2;
      const [a, b] = rng.chance(0.5) ? [five, even] : [even, five];
      const eq = { kind: 'mul', a, b, result: a * b };
      return question(eq, explainDoubleHalf(eq));
    },
    appliesTo(eq) {
      if (eq.kind !== 'mul') return false;
      return (eq.a % 10 === 5 && eq.b % 2 === 0) || (eq.b % 10 === 5 && eq.a % 2 === 0);
    },
    explain(eq) {
      return explainDoubleHalf(eq);
    },
  },
  {
    id: 'mul-near-100',
    operation: 'mul',
    title: 'Números perto de 100',
    summary: 'Use a distância de cada número até 100 para montar o produto.',
    explanation: [
      'Quando os dois fatores estão perto de 100, escreva cada um como 100 mais ou menos uma diferença pequena.',
      'O produto é a base vezes 100, mais o produto das diferenças. A base é um dos números ajustado pela diferença do outro.',
      'Exemplo: em 97 × 96, a base é 97 − 4 = 93 e as diferenças dão (−3) × (−4) = 12, logo 9300 + 12 = 9312. Acima de 100 vale o mesmo: 103 × 97 = 9991.',
    ],
    examples: [
      workedExample({ kind: 'mul', a: 97, b: 96, result: 9312 }, explainNear100),
      workedExample({ kind: 'mul', a: 103, b: 97, result: 9991 }, explainNear100),
    ],
    generate(rng) {
      const a = rng.int(88, 112);
      const b = rng.int(88, 112);
      const eq = { kind: 'mul', a, b, result: a * b };
      return question(eq, explainNear100(eq));
    },
    appliesTo(eq) {
      return eq.kind === 'mul' && eq.a >= 85 && eq.a <= 115 && eq.b >= 85 && eq.b <= 115;
    },
    explain(eq) {
      return explainNear100(eq);
    },
  },
  {
    id: 'mul-distributive',
    operation: 'mul',
    title: 'Decompor e multiplicar (distributiva)',
    summary: 'Separe um dos fatores em partes fáceis e multiplique cada parte pelo outro número.',
    explanation: [
      'A propriedade distributiva permite quebrar um número em partes fáceis: 23 = 20 + 3.',
      'Multiplique cada parte pelo outro fator e some os resultados parciais: 23 × 7 = 20 × 7 + 3 × 7.',
      'Esse é o recurso geral quando nenhuma técnica especial se aplica: 20 × 7 = 140, 3 × 7 = 21 e 140 + 21 = 161.',
    ],
    examples: [
      workedExample({ kind: 'mul', a: 23, b: 7, result: 161 }, explainDistributive),
      workedExample({ kind: 'mul', a: 47, b: 6, result: 282 }, explainDistributive),
    ],
    generate(rng) {
      const a = rng.int(13, 99);
      const b = rng.int(3, 9);
      const eq = { kind: 'mul', a, b, result: a * b };
      return question(eq, explainDistributive(eq));
    },
    appliesTo(eq) {
      return eq.kind === 'mul';
    },
    explain(eq) {
      return explainDistributive(eq);
    },
  },
];
