import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS, getLesson, lessonsByOperation } from '../src/learn/index.js';
import { explain, explainQuestion, PRIORITY } from '../src/learn/solver.js';
import { generateEquation, makeQuestion, toQuestion } from '../src/core/questions.js';
import { formatNumber } from '../src/core/format.js';
import { createRng } from '../src/core/rng.js';

const EXPECTED_IDS = [
  'add-left-to-right',
  'add-round-compensate',
  'sub-complement',
  'sub-round',
  'mul-11',
  'mul-5',
  'mul-square-5',
  'mul-double-half',
  'mul-near-100',
  'mul-distributive',
  'div-5',
  'div-divisibility',
  'pow-perfect-squares',
  'pow-sqrt-estimate',
  'pow-cube-root',
  'log-as-exponent',
  'log-properties',
  'log-count-digits',
];

const OPERATIONS = ['add', 'sub', 'mul', 'div', 'pow', 'log'];
const DIFFICULTIES = ['easy', 'medium', 'hard'];
const SEEDS = 500;

function eqFor(operation, difficulty, seed) {
  return generateEquation(operation, difficulty, createRng(seed));
}

// Equação concreta do kind dado, com resultado recalculado de forma independente.
function explicitEq(kind, a, b) {
  switch (kind) {
    case 'add': return { kind, a, b, result: a + b };
    case 'sub': return { kind, a, b, result: a - b };
    case 'mul': return { kind, a, b, result: a * b };
    case 'div': return { kind, a, b, result: a / b };
    case 'square': return { kind, a, result: a * a };
    case 'sqrt': return { kind, a, result: Math.round(Math.sqrt(a)) };
    case 'cbrt': return { kind, a, result: Math.round(Math.cbrt(a)) };
    case 'log': return { kind, a, b, result: Math.round(Math.log(a) / Math.log(b)) };
    default: throw new Error(kind);
  }
}

describe('catálogo de lições', () => {
  test('18 ids únicos na ordem esperada', () => {
    const ids = LESSONS.map((l) => l.id);
    assert.equal(new Set(ids).size, 18);
    assert.deepEqual(ids, EXPECTED_IDS);
  });

  test('getLesson encontra por id e retorna undefined para desconhecido', () => {
    assert.equal(getLesson('mul-11').id, 'mul-11');
    assert.equal(getLesson('nao-existe'), undefined);
  });

  test('lessonsByOperation agrupa em 6 operações com rótulos', () => {
    const groups = lessonsByOperation();
    assert.equal(groups.length, 6);
    assert.deepEqual(groups.map((g) => g.operation), OPERATIONS);
    assert.ok(groups.every((g) => g.label && g.lessons.length > 0));
    const mul = groups.find((g) => g.operation === 'mul');
    assert.ok(mul.lessons.some((l) => l.id === 'mul-square-5'));
  });
});

describe('explain', () => {
  for (const operation of OPERATIONS) {
    for (const difficulty of DIFFICULTIES) {
      test(`${operation}/${difficulty}: passos não vazios e último com resultado`, () => {
        for (let seed = 1; seed <= SEEDS; seed++) {
          const eq = eqFor(operation, difficulty, seed * 7919 + operation.length);
          const { steps } = explain(eq);
          assert.ok(steps.length > 0, `sem passos para ${JSON.stringify(eq)}`);
          const last = steps[steps.length - 1];
          assert.ok(last.includes(formatNumber(eq.result)),
            `último passo "${last}" sem ${formatNumber(eq.result)} para ${JSON.stringify(eq)}`);
        }
      });
    }
  }

  const priorityCases = [
    [{ kind: 'mul', a: 25, b: 24, result: 600 }, 'mul-double-half'],
    [{ kind: 'mul', a: 47, b: 11, result: 517 }, 'mul-11'],
    [{ kind: 'square', a: 35, result: 1225 }, 'mul-square-5'],
    [{ kind: 'mul', a: 103, b: 97, result: 9991 }, 'mul-near-100'],
    [{ kind: 'add', a: 47, b: 38, result: 85 }, 'add-round-compensate'],
    [{ kind: 'sub', a: 1000, b: 374, result: 626 }, 'sub-complement'],
    [{ kind: 'div', a: 745, b: 5, result: 149 }, 'div-5'],
    [{ kind: 'sqrt', a: 2116, result: 46 }, 'pow-perfect-squares'],
    [{ kind: 'cbrt', a: 343, result: 7 }, 'pow-cube-root'],
    [{ kind: 'log', a: 32, b: 2, result: 5 }, 'log-as-exponent'],
  ];
  for (const [eq, expected] of priorityCases) {
    test(`prioridade: ${expected}`, () => {
      const { lessonId, steps } = explain(eq);
      assert.equal(lessonId, expected);
      assert.ok(steps.length > 0);
      assert.ok(steps[steps.length - 1].includes(formatNumber(eq.result)));
    });
  }

  test('PRIORITY referencia apenas ids existentes', () => {
    for (const ids of Object.values(PRIORITY)) {
      for (const id of ids) assert.ok(getLesson(id), id);
    }
  });

  test('fallback genérico para kinds sem lição aplicável (square, sub negativo)', () => {
    const square = explain(explicitEq('square', 13));
    assert.equal(square.lessonId, null);
    assert.equal(square.steps.at(-1), '13² = 13 × 13 = 169');

    const negative = explain({ kind: 'sub', a: 3, b: 10, result: -7 });
    assert.equal(negative.lessonId, null);
    assert.equal(negative.steps.at(-1), '3 − 10 = −7');

    const sqrt = explain(explicitEq('sqrt', 144));
    assert.equal(sqrt.lessonId, 'pow-perfect-squares');
    assert.ok(sqrt.steps.at(-1).includes('12'));

    const log = explain({ kind: 'log', a: 1000, b: 10, result: 3 });
    assert.equal(log.lessonId, 'log-as-exponent');
  });
});

describe('explainQuestion', () => {
  const formats = ['hidden', 'truefalse'];
  for (const operation of OPERATIONS) {
    for (const format of formats) {
      test(`${operation}/${format}: último passo consistente com a resposta`, () => {
        for (let seed = 1; seed <= SEEDS; seed++) {
          const rng = createRng(seed * 104729 + operation.length);
          const eq = generateEquation(operation, 'medium', rng);
          const question = toQuestion(eq, 'medium', format, rng);
          const { steps } = explainQuestion(question);
          assert.ok(steps.length > 0);
          const last = steps[steps.length - 1];
          if (format === 'hidden') {
            assert.ok(last.includes(formatNumber(question.answer)),
              `"${last}" sem ${formatNumber(question.answer)}`);
          } else {
            const word = question.answer === 1 ? 'verdadeira' : 'falsa';
            assert.ok(last.includes(word), `"${last}" sem ${word}`);
            assert.ok(last.includes(formatNumber(eq.result)));
          }
        }
      });
    }
  }

  test('questão hidden inicia com passo de inversão', () => {
    const question = {
      format: 'hidden', hidden: 'a', answer: 7, eq: explicitEq('mul', 7, 9), text: '? × 9 = 63',
    };
    const { steps } = explainQuestion({ ...question, eq: { ...question.eq, result: 63 } });
    assert.equal(steps[0], '? × 9 = 63 → ? = 63 ÷ 9');
    assert.equal(steps.at(-1), '? = 7');
  });

  test('questão hidden de potência com incógnita no expoente usa x', () => {
    const eq = { kind: 'power', a: 2, b: 5, result: 32 };
    const question = toQuestion(eq, 'hard', 'hidden', createRng(1));
    const fixed = { ...question, hidden: 'b', answer: 5 };
    const { steps } = explainQuestion(fixed);
    assert.equal(steps[0], '2ˣ = 32 → x = log₂ 32');
    assert.equal(steps.at(-1), 'x = 5');
  });

  test('questão direta usa explain do eq', () => {
    const rng = createRng(42);
    const question = makeQuestion('add', 'medium', rng, 'direct');
    const { steps } = explainQuestion(question);
    assert.ok(steps.at(-1).includes(formatNumber(question.answer)));
  });
});
