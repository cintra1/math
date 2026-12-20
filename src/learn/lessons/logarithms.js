import { formatNumber, renderExpression, toSubscript, toSuperscript } from '../../core/format.js';

const fmt = formatNumber;
const sub = toSubscript;
const sup = toSuperscript;
const BASES = [2, 3, 5, 10];
const LIMIT = 100000;

function practiceFromEq(eq, steps) {
  return { text: renderExpression(eq), answer: eq.result, tolerance: 0, steps, eq };
}

// Retorna x inteiro com b^x = a, ou null.
function exactLog(a, b) {
  if (b < 2 || !(a >= 1)) return null;
  let x = 0;
  let v = 1;
  while (v < a) {
    v *= b;
    x++;
  }
  return v === a ? x : null;
}

// ---------- log como expoente ----------

function explainLogExp(a, b, x) {
  const base = `log${sub(b)} ${fmt(a)}`;
  const steps = [`${base} = x ⇔ ${b}ˣ = ${fmt(a)}`];
  if (x === 0) {
    steps.push(`${b}⁰ = 1, porque qualquer número elevado a 0 dá 1`);
  } else if (x === 1) {
    steps.push(`${b}¹ = ${fmt(a)}`);
  } else {
    const chain = Array(x).fill(String(b)).join(' × ');
    steps.push(`${b}${sup(x)} = ${chain} = ${fmt(a)}`);
  }
  steps.push(`Logo ${base} = ${fmt(x)}`);
  return steps;
}

const logAsExponent = {
  id: 'log-as-exponent',
  operation: 'log',
  title: 'Logaritmo é expoente',
  summary: 'log_b a = x significa que b elevado a x dá a.',
  explanation: [
    'Um logaritmo é um expoente: log₂ 32 pergunta a qual potência de 2 dá 32.',
    'Escreva log_b a = x como bˣ = a. Assim a pergunta vira uma potência que você já sabe calcular.',
    'Procure a potência: 2⁵ = 32, então log₂ 32 = 5. Se a = 1, o expoente é 0, porque qualquer base elevada a 0 dá 1.',
  ],
  examples: [
    { a: 32, b: 2, x: 5 },
    { a: 81, b: 3, x: 4 },
  ].map(({ a, b, x }) => ({
    problem: `log${sub(b)} ${fmt(a)}`,
    steps: explainLogExp(a, b, x),
    answer: fmt(x),
  })),
  generate(rng) {
    const b = rng.pick(BASES);
    let k;
    do {
      k = rng.int(1, 8);
    } while (b ** k > LIMIT);
    const eq = { kind: 'log', a: b ** k, b, result: k };
    return practiceFromEq(eq, explainLogExp(eq.a, b, k));
  },
  appliesTo(eq) {
    return eq?.kind === 'log' && exactLog(eq.a, eq.b) === eq.result;
  },
  explain(eq) {
    return explainLogExp(eq.a, eq.b, eq.result);
  },
};

// ---------- Propriedades do logaritmo ----------

function propProduct(b, p, q) {
  const A = b ** p;
  const B = b ** q;
  const P = b ** (p + q);
  const n = p + q;
  return {
    text: `log${sub(b)} ${fmt(A)} + log${sub(b)} ${fmt(B)}`,
    answer: n,
    tolerance: 0,
    steps: [
      'Propriedade do produto: log A + log B = log (A × B)',
      `${fmt(A)} × ${fmt(B)} = ${fmt(P)}`,
      `Como ${b}${sup(n)} = ${fmt(P)}, então log${sub(b)} ${fmt(P)} = ${fmt(n)}`,
      `Resultado: ${fmt(n)}`,
    ],
    eq: null,
    meta: { op: 'product', base: b, operands: [A, B] },
  };
}

function propQuotient(b, p, q) {
  const A = b ** p;
  const B = b ** q;
  const Q = b ** (p - q);
  const n = p - q;
  return {
    text: `log${sub(b)} ${fmt(A)} − log${sub(b)} ${fmt(B)}`,
    answer: n,
    tolerance: 0,
    steps: [
      'Propriedade do quociente: log A − log B = log (A ÷ B)',
      `${fmt(A)} ÷ ${fmt(B)} = ${fmt(Q)}`,
      `Como ${b}${sup(n)} = ${fmt(Q)}, então log${sub(b)} ${fmt(Q)} = ${fmt(n)}`,
      `Resultado: ${fmt(n)}`,
    ],
    eq: null,
    meta: { op: 'quotient', base: b, operands: [A, B] },
  };
}

function propPower(b, p, n) {
  const A = b ** p;
  return {
    text: `log${sub(b)} ${fmt(A)}${sup(n)}`,
    answer: n * p,
    tolerance: 0,
    steps: [
      'Propriedade da potência: log Aⁿ = n × log A',
      `log${sub(b)} ${fmt(A)} = ${p}, porque ${b}${sup(p)} = ${fmt(A)}`,
      `${fmt(n)} × ${p} = ${fmt(n * p)}`,
      `Resultado: ${fmt(n * p)}`,
    ],
    eq: null,
    meta: { op: 'power', base: b, operands: [A, n] },
  };
}

const logProperties = {
  id: 'log-properties',
  operation: 'log',
  title: 'Propriedades do logaritmo',
  summary: 'Produto vira soma, quociente vira subtração e potência vira multiplicação.',
  explanation: [
    'As propriedades dos logaritmos transformam contas com logaritmos em contas simples com os expoentes.',
    'Produto vira soma: log A + log B = log (A × B). Somar dois logaritmos de mesma base dá o logaritmo do produto.',
    'Quociente vira subtração: log A − log B = log (A ÷ B).',
    'Potência vira multiplicação: log Aⁿ = n × log A. Por exemplo, log₂ 8³ = 3 × log₂ 8 = 3 × 3 = 9.',
  ],
  examples: [
    propProduct(2, 3, 2),
    propQuotient(3, 5, 2),
    propPower(2, 3, 3),
  ].map((q) => ({ problem: q.text, steps: q.steps, answer: fmt(q.answer) })),
  generate(rng) {
    const kind = rng.pick(['product', 'quotient', 'power']);
    const b = rng.pick(BASES);
    if (kind === 'product') {
      let p;
      let q;
      do {
        p = rng.int(1, 4);
        q = rng.int(1, 4);
      } while (b ** (p + q) > LIMIT);
      return propProduct(b, p, q);
    }
    if (kind === 'quotient') {
      let p;
      do {
        p = rng.int(2, 5);
      } while (b ** p > LIMIT);
      const q = rng.int(1, p - 1);
      return propQuotient(b, p, q);
    }
    return propPower(b, rng.int(1, 3), rng.int(2, 3));
  },
  appliesTo() {
    return false;
  },
  explain() {
    return [];
  },
};

// ---------- Contar algarismos com log ----------

function countDigitsSteps(N) {
  const d = String(N).length;
  const e = d - 1;
  return [
    `${fmt(N)} tem ${d} algarismo${d > 1 ? 's' : ''}`,
    `10${sup(e)} = ${fmt(10 ** e)} ≤ ${fmt(N)} < 10${sup(d)} = ${fmt(10 ** d)}`,
    `Então ${e} ≤ log₁₀ ${fmt(N)} < ${d}`,
    `Logo ⌊log₁₀ ${fmt(N)}⌋ = ${fmt(e)}`,
  ];
}

const countDigits = {
  id: 'log-count-digits',
  operation: 'log',
  title: 'Contar algarismos com log',
  summary: 'Para N inteiro, ⌊log₁₀ N⌋ é o número de algarismos de N menos 1.',
  explanation: [
    'O logaritmo na base 10 mede a ordem de grandeza de um número: ele diz quantas vezes há um fator 10 entre 1 e o número.',
    'Um número com d algarismos está entre 10 elevado a d − 1 e 10 elevado a d, então log₁₀ N está entre d − 1 e d.',
    'Por isso ⌊log₁₀ N⌋ = d − 1: basta contar os algarismos e subtrair 1. Exemplo: 45 000 tem 5 algarismos, então ⌊log₁₀ 45 000⌋ = 4.',
  ],
  examples: [45000, 987654].map((N) => ({
    problem: `⌊log₁₀ ${fmt(N)}⌋`,
    steps: countDigitsSteps(N),
    answer: fmt(String(N).length - 1),
  })),
  generate(rng) {
    const d = rng.int(1, 9);
    const N = d === 1 ? rng.int(2, 9) : rng.int(10 ** (d - 1), 10 ** d - 1);
    return {
      text: `⌊log₁₀ ${fmt(N)}⌋`,
      answer: d - 1,
      tolerance: 0,
      steps: countDigitsSteps(N),
      eq: null,
      meta: { N, digits: d },
    };
  },
  appliesTo() {
    return false;
  },
  explain() {
    return [];
  },
};

export const lessons = [logAsExponent, logProperties, countDigits];
