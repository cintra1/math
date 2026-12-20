// Lições de adição: somar da esquerda para a direita; arredondar e compensar. Módulo puro, sem DOM.
import { formatNumber, renderExpression } from '../../core/format.js';

const fmt = formatNumber;
const ROUND_UNITS = [7, 8, 9];
const PLACE_NAMES = { 10000: 'Dezenas de milhar', 1000: 'Milhares', 100: 'Centenas', 10: 'Dezenas', 1: 'Unidades' };

function topPlace(n) {
  let p = 1;
  while (p * 10 <= n) p *= 10;
  return p;
}

// Partes de n por valor posicional, da maior para a menor: [[100, 200], [10, 60], [1, 4]].
function placeParts(n, top) {
  const parts = [];
  for (let p = top; p >= 1; p /= 10) parts.push([p, (Math.floor(n / p) % 10) * p]);
  return parts;
}

function decompose(n, top) {
  const shown = placeParts(n, top).filter(([, v]) => v !== 0).map(([, v]) => fmt(v));
  return shown.length ? shown.join(' + ') : '0';
}

export function explainLeftToRight(eq) {
  const { a, b, result } = eq;
  if (a < 0 || b < 0) return [`${fmt(a)} + ${fmt(b)} = ${fmt(result)}`];
  const top = Math.max(topPlace(a), topPlace(b));
  const pa = placeParts(a, top);
  const pb = placeParts(b, top);
  const steps = [`Separe: ${fmt(a)} = ${decompose(a, top)} e ${fmt(b)} = ${decompose(b, top)}`];
  let running = null;
  pa.forEach(([p, va], i) => {
    const vb = pb[i][1];
    if (va === 0 && vb === 0) return;
    const s = va + vb;
    steps.push(`${PLACE_NAMES[p] ?? `Casas de ${fmt(p)}`}: ${fmt(va)} + ${fmt(vb)} = ${fmt(s)}`);
    if (running === null) {
      running = s;
    } else {
      const prev = running;
      running = prev + s;
      steps.push(`Acrescente: ${fmt(prev)} + ${fmt(s)} = ${fmt(running)}`);
    }
  });
  if (running === null) steps.push(`${fmt(a)} + ${fmt(b)} = ${fmt(result)}`);
  return steps;
}

export function explainRoundCompensate(eq) {
  const { a, b, result } = eq;
  const ua = a % 10;
  const ub = b % 10;
  if (!ROUND_UNITS.includes(ua) && !ROUND_UNITS.includes(ub)) {
    return [`${fmt(a)} + ${fmt(b)} = ${fmt(result)}`];
  }
  // Arredonda a parcela com a unidade mais alta (fica a menor diferença).
  const roundB = ROUND_UNITS.includes(ub) && (!ROUND_UNITS.includes(ua) || ub >= ua);
  const x = roundB ? b : a;
  const other = roundB ? a : b;
  const target = Math.ceil(x / 10) * 10;
  const diff = target - x;
  const partial = other + target;
  return [
    `${fmt(x)} está perto de ${fmt(target)}: ${fmt(x)} = ${fmt(target)} − ${fmt(diff)}`,
    `${fmt(other)} + ${fmt(target)} = ${fmt(partial)}`,
    `Compense o ${fmt(diff)} a mais: ${fmt(partial)} − ${fmt(diff)} = ${fmt(result)}`,
  ];
}

function question(eq, steps) {
  return { text: renderExpression(eq), answer: eq.result, tolerance: 0, steps, eq };
}

function workedExample(eq, explain) {
  return { problem: renderExpression(eq), steps: explain(eq), answer: fmt(eq.result) };
}

export const lessons = [
  {
    id: 'add-left-to-right',
    operation: 'add',
    title: 'Somar da esquerda para a direita',
    summary: 'Some primeiro as parcelas de maior valor e depois acrescente as menores.',
    explanation: [
      'Em vez de somar os números inteiros de uma vez, separe cada um pelo valor posicional: centenas, dezenas e unidades.',
      'Some começando pela esquerda, isto é, pelas parcelas de maior valor. Depois acrescente as menores, uma de cada vez.',
      'Dezenas redondas são fáceis de somar e as unidades entram só no último ajuste, o que reduz a chance de erro.',
    ],
    examples: [
      workedExample({ kind: 'add', a: 47, b: 38, result: 85 }, explainLeftToRight),
      workedExample({ kind: 'add', a: 264, b: 185, result: 449 }, explainLeftToRight),
    ],
    generate(rng) {
      const a = rng.int(23, 98);
      const b = rng.int(23, 98);
      const eq = { kind: 'add', a, b, result: a + b };
      return question(eq, explainLeftToRight(eq));
    },
    appliesTo(eq) {
      return eq.kind === 'add' && eq.a >= 10 && eq.b >= 10;
    },
    explain(eq) {
      return explainLeftToRight(eq);
    },
  },
  {
    id: 'add-round-compensate',
    operation: 'add',
    title: 'Arredondar e compensar',
    summary: 'Arredonde uma parcela para a dezena mais próxima e corrija a diferença no fim.',
    explanation: [
      'Quando uma parcela termina em 7, 8 ou 9, ela está quase em uma dezena cheia. Troque-a pela dezena seguinte, que é mais fácil de somar.',
      'Como a parcela foi aumentada, a soma ficou maior do que deveria. Depois de somar, tire essa diferença.',
      'A técnica funciona melhor quando a diferença é pequena (1, 2 ou 3), ou seja, quando o número está bem perto da dezena.',
    ],
    examples: [
      workedExample({ kind: 'add', a: 47, b: 38, result: 85 }, explainRoundCompensate),
      workedExample({ kind: 'add', a: 68, b: 29, result: 97 }, explainRoundCompensate),
    ],
    generate(rng) {
      const a = rng.int(12, 89);
      const b = rng.int(1, 9) * 10 + rng.pick(ROUND_UNITS);
      const eq = { kind: 'add', a, b, result: a + b };
      return question(eq, explainRoundCompensate(eq));
    },
    appliesTo(eq) {
      return eq.kind === 'add' && (ROUND_UNITS.includes(eq.a % 10) || ROUND_UNITS.includes(eq.b % 10));
    },
    explain(eq) {
      return explainRoundCompensate(eq);
    },
  },
];
