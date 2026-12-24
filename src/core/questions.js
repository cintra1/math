// Questões: avaliação de equações, geração, formatos (direct/hidden/truefalse) e checagem de resposta.
// Módulo puro, sem DOM.

import { renderExpression, renderEquation, parseAnswer } from './format.js';
import * as addition from './generators/addition.js';
import * as subtraction from './generators/subtraction.js';
import * as multiplication from './generators/multiplication.js';
import * as division from './generators/division.js';
import * as powers from './generators/powers.js';
import * as logarithms from './generators/logarithms.js';

export const OPERATIONS = [
  { id: 'add', label: 'Soma', short: '+' },
  { id: 'sub', label: 'Subtração', short: '−' },
  { id: 'mul', label: 'Multiplicação', short: '×' },
  { id: 'div', label: 'Divisão', short: '÷' },
  { id: 'pow', label: 'Potências e Raízes', short: 'x²' },
  { id: 'log', label: 'Logaritmos', short: 'log' },
  { id: 'mixed', label: 'Misto', short: '∗' },
];

export const DIFFICULTIES = [
  { id: 'easy', label: 'Fácil' },
  { id: 'medium', label: 'Médio' },
  { id: 'hard', label: 'Difícil' },
];

const CONCRETE_OPERATIONS = ['add', 'sub', 'mul', 'div', 'pow', 'log'];

const GENERATORS = {
  add: addition.generate,
  sub: subtraction.generate,
  mul: multiplication.generate,
  div: division.generate,
  pow: powers.generate,
  log: logarithms.generate,
};

const KIND_TO_OPERATION = {
  add: 'add',
  sub: 'sub',
  mul: 'mul',
  div: 'div',
  square: 'pow',
  cube: 'pow',
  sqrt: 'pow',
  cbrt: 'pow',
  power: 'pow',
  log: 'log',
};

export function operationOfKind(kind) {
  if (!Object.hasOwn(KIND_TO_OPERATION, kind)) throw new Error(`kind desconhecido: ${kind}`);
  return KIND_TO_OPERATION[kind];
}

// Recalcula o resultado a partir de kind/a/b, independentemente de eq.result.
export function evaluate(eq) {
  switch (eq.kind) {
    case 'add': return eq.a + eq.b;
    case 'sub': return eq.a - eq.b;
    case 'mul': return eq.a * eq.b;
    case 'div': return eq.a / eq.b;
    case 'square': return eq.a * eq.a;
    case 'cube': return eq.a ** 3;
    case 'power': return eq.a ** eq.b;
    case 'sqrt': return Math.round(Math.sqrt(eq.a));
    case 'cbrt': return Math.round(Math.cbrt(eq.a));
    case 'log': {
      const r = Math.round(Math.log(eq.a) / Math.log(eq.b));
      return eq.b ** r === eq.a ? r : NaN;
    }
    default: throw new Error(`kind desconhecido: ${eq.kind}`);
  }
}

export function generateEquation(operation, difficulty, rng) {
  const op = operation === 'mixed' ? rng.pick(CONCRETE_OPERATIONS) : operation;
  if (!Object.hasOwn(GENERATORS, op)) throw new Error(`operação desconhecida: ${operation}`);
  return GENERATORS[op](difficulty, rng);
}

function pickHiddenSlot(eq, rng) {
  switch (eq.kind) {
    case 'square':
    case 'cube':
    case 'sqrt':
    case 'cbrt':
      return 'a';
    case 'add':
    case 'sub':
    case 'mul':
    case 'div':
    case 'power':
    case 'log':
      return rng.pick(['a', 'b']);
    default:
      throw new Error(`kind desconhecido: ${eq.kind}`);
  }
}

// Distratores plausíveis: resultado ± delta, delta ≠ 0. Nunca negativo se o resultado for ≥ 0.
function distractorDeltas(eq) {
  switch (eq.kind) {
    case 'add':
    case 'sub':
      return [1, 2, 3, 10];
    case 'mul':
    case 'div':
    case 'square':
    case 'cube':
    case 'power':
      return [1, 2, 3, 10, eq.a];
    default:
      return [1];
  }
}

function makeDistractor(eq, rng) {
  const magnitude = rng.pick(distractorDeltas(eq));
  const delta = rng.chance(0.5) ? magnitude : -magnitude;
  let claimed = eq.result + delta;
  if (eq.result >= 0 && claimed < 0) claimed = eq.result + magnitude;
  return claimed;
}

export function toQuestion(eq, difficulty, format, rng) {
  const operation = operationOfKind(eq.kind);
  const common = { operation, difficulty, format, eq, tolerance: 0 };
  let question;

  if (format === 'direct') {
    const text = renderExpression(eq);
    question = { ...common, text, answer: eq.result };
  } else if (format === 'hidden') {
    const hidden = pickHiddenSlot(eq, rng);
    const text = renderEquation(eq, { hide: hidden });
    question = { ...common, text, answer: eq[hidden], hidden };
  } else if (format === 'truefalse') {
    const isTrue = rng.chance(0.5);
    const claimed = isTrue ? eq.result : makeDistractor(eq, rng);
    const text = renderEquation(eq, { claimed });
    question = { ...common, text, answer: isTrue ? 1 : 0, claimed };
  } else {
    throw new Error(`formato desconhecido: ${format}`);
  }

  question.id = `${format}:${question.text}`;
  return question;
}

const MAX_ATTEMPTS = 200;

// Identifica a conta em si, sem depender do formato nem da ordem (3 × 7 é a mesma que 7 × 3).
export function equationKey(eq) {
  const commutative = eq.kind === 'add' || eq.kind === 'mul';
  const [a, b] = commutative && eq.a > eq.b ? [eq.b, eq.a] : [eq.a, eq.b];
  return `${eq.kind}:${a}:${b ?? ''}`;
}

// `used` guarda as contas já mostradas na partida e é atualizado aqui. Quando não sobra
// nenhuma inédita (faixas pequenas, como log no fácil), o ciclo recomeça.
export function makeQuestion(operation, difficulty, rng, format = 'direct', previousId = null, used = new Set()) {
  let question = null;
  let fallback = null;
  for (let i = 0; i < MAX_ATTEMPTS; i++) {
    const eq = generateEquation(operation, difficulty, rng);
    question = toQuestion(eq, difficulty, format, rng);
    if (question.id === previousId) continue;
    const key = equationKey(eq);
    if (!used.has(key)) {
      used.add(key);
      return question;
    }
    fallback = question;
  }
  question = fallback ?? question;
  used.clear();
  used.add(equationKey(question.eq));
  return question;
}

export function checkAnswer(question, raw) {
  const value = parseAnswer(raw);
  return value !== null && Math.abs(value - question.answer) <= question.tolerance + 1e-9;
}
