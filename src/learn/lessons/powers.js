import { formatNumber, renderExpression } from '../../core/format.js';

const fmt = formatNumber;

function practiceFromEq(eq, steps) {
  return { text: renderExpression(eq), answer: eq.result, tolerance: 0, steps, eq };
}

function isPerfectSquare(a) {
  const r = Math.round(Math.sqrt(a));
  return Number.isInteger(a) && r * r === a;
}

function icbrt(a) {
  const r = Math.round(Math.cbrt(a));
  return r ** 3 === a ? r : null;
}

// ---------- Raiz quadrada exata ----------

// Algarismos finais possíveis da raiz, pelo último algarismo do quadrado.
const UNIT_ROOTS = { 0: [0], 1: [1, 9], 4: [2, 8], 5: [5], 6: [4, 6], 9: [3, 7] };

function squareRootSteps(a) {
  const u = a % 10;
  const t = Math.floor(Math.round(Math.sqrt(a)) / 10);
  const cands = UNIT_ROOTS[u];
  const steps = [];

  if (u === 0) {
    steps.push('Termina em 0: a raiz também termina em 0');
  } else if (u === 5) {
    steps.push('Termina em 5: a raiz também termina em 5');
  } else {
    const [c1, c2] = cands;
    steps.push(`Termina em ${u}: a raiz termina em ${c1} ou ${c2} (${c1}² = ${c1 ** 2}, ${c2}² = ${c2 ** 2})`);
  }

  const low = (10 * t) ** 2;
  const high = (10 * t + 10) ** 2;
  steps.push(`${10 * t}² = ${fmt(low)} ≤ ${fmt(a)} < ${10 * t + 10}² = ${fmt(high)}`);
  steps.push(`A dezena da raiz é ${t}`);

  let root;
  if (u === 0) {
    root = 10 * t;
  } else if (u === 5) {
    root = 10 * t + 5;
  } else {
    const mid = 10 * t + 5;
    const midSq = mid * mid;
    if (a > midSq) {
      root = 10 * t + cands[1];
      steps.push(`${mid}² = ${fmt(midSq)} < ${fmt(a)}, então a raiz é maior que ${mid}: fique com ${root}`);
    } else {
      root = 10 * t + cands[0];
      steps.push(`${mid}² = ${fmt(midSq)} > ${fmt(a)}, então a raiz é menor que ${mid}: fique com ${root}`);
    }
  }

  steps.push(`Logo √${fmt(a)} = ${fmt(root)}`);
  return steps;
}

const perfectSquares = {
  id: 'pow-perfect-squares',
  operation: 'pow',
  title: 'Raiz quadrada exata',
  summary: 'Descubra a raiz de um quadrado perfeito pela terminação e pela dezena.',
  explanation: [
    'Para achar a raiz de um quadrado perfeito, use duas pistas: a terminação e a dezena.',
    'A terminação indica os algarismos finais possíveis da raiz: quadrados terminados em 1 vêm de raízes que terminam em 1 ou 9; em 4, de 2 ou 8; em 6, de 4 ou 6; em 9, de 3 ou 7; em 5 a raiz termina em 5 e em 0 a raiz termina em 0.',
    'A dezena sai de um intervalo entre quadrados de múltiplos de 10: se 40² = 1 600 < 2 116 < 2 500 = 50², a dezena é 4.',
    'Para escolher entre as duas opções, compare o número com o quadrado de x5 (como 45²): se for maior, fique com a raiz maior.',
  ],
  examples: [2116, 1849].map((a) => ({
    problem: `√${fmt(a)}`,
    steps: squareRootSteps(a),
    answer: fmt(Math.round(Math.sqrt(a))),
  })),
  generate(rng) {
    const n = rng.int(11, 99);
    const eq = { kind: 'sqrt', a: n * n, result: n };
    return practiceFromEq(eq, squareRootSteps(eq.a));
  },
  appliesTo(eq) {
    return eq?.kind === 'sqrt' && isPerfectSquare(eq.a) && eq.a > 0 && eq.result === Math.round(Math.sqrt(eq.a));
  },
  explain(eq) {
    return squareRootSteps(eq.a);
  },
};

// ---------- Estimativa de raiz quadrada ----------

function estimateSteps(a) {
  const n = Math.floor(Math.sqrt(a));
  const low = n * n;
  const high = (n + 1) * (n + 1);
  const m = a - low <= high - a ? n : n + 1;
  const m2 = m * m;
  const d = a - m2;
  const linear = m + d / (2 * m);
  const answer = Math.round(Math.sqrt(a) * 10) / 10;
  const sign = d < 0 ? '−' : '+';
  return [
    `${n}² = ${fmt(low)} < ${fmt(a)} < ${n + 1}² = ${fmt(high)}, então √${fmt(a)} está entre ${n} e ${n + 1}`,
    `O quadrado mais perto de ${fmt(a)} é ${m}² = ${fmt(m2)}`,
    `√${fmt(a)} ≈ ${m} ${sign} (${fmt(Math.abs(d))} ÷ ${2 * m}) ≈ ${fmt(linear)}`,
    `Arredondando para uma casa decimal: √${fmt(a)} ≈ ${fmt(answer)}`,
  ];
}

const sqrtEstimate = {
  id: 'pow-sqrt-estimate',
  operation: 'pow',
  title: 'Estimar raiz quadrada',
  summary: 'Estime a raiz de um número que não é quadrado perfeito usando o quadrado mais próximo.',
  explanation: [
    'Quando o número não é quadrado perfeito, a raiz fica entre dois inteiros consecutivos.',
    'Escolha o quadrado perfeito mais próximo m² e use √a ≈ m + (a − m²) ÷ (2m), que segue a reta tangente ao gráfico da raiz.',
    'Essa conta costuma acertar a primeira casa decimal; no fim, arredonde para uma casa decimal, usando vírgula.',
  ],
  examples: [50, 200].map((a) => ({
    problem: `√${fmt(a)}`,
    steps: estimateSteps(a),
    answer: fmt(Math.round(Math.sqrt(a) * 10) / 10),
  })),
  generate(rng) {
    let a;
    do {
      a = rng.int(10, 400);
    } while (isPerfectSquare(a));
    const answer = Math.round(Math.sqrt(a) * 10) / 10;
    const eq = { kind: 'sqrt', a, result: answer };
    return {
      text: renderExpression(eq),
      answer,
      tolerance: 0.1,
      steps: estimateSteps(a),
      eq,
    };
  },
  appliesTo() {
    return false;
  },
  explain(eq) {
    return estimateSteps(eq.a);
  },
};

// ---------- Raiz cúbica exata ----------

const CUBE_LAST_DIGIT = { 0: 0, 1: 1, 2: 8, 3: 7, 4: 4, 5: 5, 6: 6, 7: 3, 8: 2, 9: 9 };

function cubeRootSteps(a) {
  const u = a % 10;
  const c = CUBE_LAST_DIGIT[u];
  const M = Math.floor(a / 1000);
  let k = Math.floor(Math.cbrt(M));
  while (k ** 3 > M) k--;
  while ((k + 1) ** 3 <= M) k++;
  const root = 10 * k + c;
  return [
    `Último algarismo de ${fmt(a)} é ${u}, então a raiz termina em ${c}`,
    `Descarte os três últimos algarismos: ${fmt(a)} → ${fmt(M)}`,
    `${k}³ = ${fmt(k ** 3)} ≤ ${fmt(M)} < ${k + 1}³ = ${fmt((k + 1) ** 3)}, então a dezena é ${k}`,
    `Junte dezena e unidade: ${k} e ${c} formam ${root}`,
    `Logo ∛${fmt(a)} = ${fmt(root)}`,
  ];
}

const cubeRoot = {
  id: 'pow-cube-root',
  operation: 'pow',
  title: 'Raiz cúbica exata',
  summary: 'Descubra a raiz de um cubo perfeito pelo último algarismo e pelo milhar.',
  explanation: [
    'Para a raiz cúbica de um cubo perfeito, o último algarismo do cubo indica o último algarismo da raiz: um cubo terminado em 7 vem de uma raiz terminada em 3, pois 3³ = 27.',
    'Para a dezena, descarte os três últimos algarismos do cubo. O número que sobra fica entre k³ e (k + 1)³, e k é a dezena da raiz.',
    'Por exemplo, ∛405 224: o último algarismo 4 dá unidade 4; descartando 224 sobra 405, e 7³ = 343 ≤ 405 < 512 = 8³, então a dezena é 7. Raiz: 74.',
  ],
  examples: [405224, 3375].map((a) => ({
    problem: `∛${fmt(a)}`,
    steps: cubeRootSteps(a),
    answer: fmt(icbrt(a)),
  })),
  generate(rng) {
    const n = rng.int(2, 99);
    const eq = { kind: 'cbrt', a: n ** 3, result: n };
    return practiceFromEq(eq, cubeRootSteps(eq.a));
  },
  appliesTo(eq) {
    return eq?.kind === 'cbrt' && Number.isInteger(eq.a) && eq.a > 0 && icbrt(eq.a) === eq.result;
  },
  explain(eq) {
    return cubeRootSteps(eq.a);
  },
};

export const lessons = [perfectSquares, sqrtEstimate, cubeRoot];
