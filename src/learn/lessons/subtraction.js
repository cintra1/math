// Lições de subtração: complemento para 100/1000 e arredondar o subtraendo. Módulo puro, sem DOM.
import { formatNumber, renderExpression } from '../../core/format.js';

const fmt = formatNumber;
const ROUND_UNITS = [7, 8, 9];
const BASES = [100, 1000, 10000];

// Completa b até a (potências de 10 crescentes): 100 − 37 → 37 + 3 = 40, 40 + 60 = 100, 3 + 60 = 63.
export function explainComplement(eq) {
  const { a, b, result } = eq;
  if (b < 0 || b > a) return [`Logo, ${fmt(a)} − ${fmt(b)} = ${fmt(result)}`];
  const steps = [];
  const comps = [];
  let x = b;
  for (let p = 10; p <= a; p *= 10) {
    const target = Math.ceil(x / p) * p;
    if (target > x) {
      const comp = target - x;
      steps.push(`Complete ${fmt(x)} até ${fmt(target)}: ${fmt(x)} + ${fmt(comp)} = ${fmt(target)}`);
      comps.push(comp);
      x = target;
    }
  }
  if (comps.length >= 2) {
    steps.push(`Some os complementos: ${comps.map((c) => fmt(c)).join(' + ')} = ${fmt(result)}`);
  } else {
    steps.push(`Logo, ${fmt(a)} − ${fmt(b)} = ${fmt(result)}`);
  }
  return steps;
}

// Arredonda o subtraendo: 83 − 29 → 29 = 30 − 1, 83 − 30 = 53, 53 + 1 = 54.
export function explainSubRound(eq) {
  const { a, b, result } = eq;
  const target = Math.ceil(b / 10) * 10;
  const diff = target - b;
  const rest = a - target;
  return [
    `${fmt(b)} está perto de ${fmt(target)}: ${fmt(b)} = ${fmt(target)} − ${fmt(diff)}`,
    `${fmt(a)} − ${fmt(target)} = ${fmt(rest)}`,
    `Devolva o ${fmt(diff)} que tiramos a mais: ${fmt(rest)} + ${fmt(diff)} = ${fmt(result)}`,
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
    id: 'sub-complement',
    operation: 'sub',
    title: 'Complemento para 100 ou 1000',
    summary: 'Descubra quanto falta para chegar a 100 (ou 1000) completando o número em etapas.',
    explanation: [
      'Para calcular 100 − 37, pergunte quanto falta para 37 chegar a 100. Essa diferença é o resultado.',
      'Complete em etapas redondas: primeiro até a dezena seguinte, depois até a centena, e assim por diante.',
      'Por fim, some os complementos encontrados. Essa soma é a resposta da subtração.',
    ],
    examples: [
      workedExample({ kind: 'sub', a: 100, b: 37, result: 63 }, explainComplement),
      workedExample({ kind: 'sub', a: 1000, b: 374, result: 626 }, explainComplement),
    ],
    generate(rng) {
      const a = rng.pick([100, 1000]);
      const b = rng.int(11, a - 1);
      const eq = { kind: 'sub', a, b, result: a - b };
      return question(eq, explainComplement(eq));
    },
    appliesTo(eq) {
      return eq.kind === 'sub' && BASES.includes(eq.a);
    },
    explain(eq) {
      return explainComplement(eq);
    },
  },
  {
    id: 'sub-round',
    operation: 'sub',
    title: 'Arredondar o subtraendo',
    summary: 'Troque o número a subtrair pela dezena mais próxima e devolva a diferença no fim.',
    explanation: [
      'Quando o número a subtrair termina em 7, 8 ou 9, troque-o pela dezena seguinte, que é mais fácil de tirar.',
      'Como você tirou um pouco a mais, devolva essa diferença no fim, somando-a ao resultado parcial.',
      'Por exemplo, 83 − 29 vira 83 − 30 = 53 e, depois, 53 + 1 = 54.',
    ],
    examples: [
      workedExample({ kind: 'sub', a: 83, b: 29, result: 54 }, explainSubRound),
      workedExample({ kind: 'sub', a: 120, b: 67, result: 53 }, explainSubRound),
    ],
    generate(rng) {
      const b = rng.int(1, 9) * 10 + rng.pick(ROUND_UNITS);
      const a = rng.int(b + 5, 150);
      const eq = { kind: 'sub', a, b, result: a - b };
      return question(eq, explainSubRound(eq));
    },
    appliesTo(eq) {
      return eq.kind === 'sub' && ROUND_UNITS.includes(eq.b % 10);
    },
    explain(eq) {
      return explainSubRound(eq);
    },
  },
];
