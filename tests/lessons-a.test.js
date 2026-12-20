import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { lessons as additionLessons } from '../src/learn/lessons/addition.js';
import { lessons as subtractionLessons } from '../src/learn/lessons/subtraction.js';
import { lessons as multiplicationLessons } from '../src/learn/lessons/multiplication.js';
import { formatNumber, renderExpression } from '../src/core/format.js';
import { createRng } from '../src/core/rng.js';

const ALL = [...additionLessons, ...subtractionLessons, ...multiplicationLessons];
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
];
const OPERATIONS = ['add', 'sub', 'mul', 'div', 'mul', 'log'];

// Recalcula o resultado de forma independente a partir da Equation.
function recompute(eq) {
  switch (eq.kind) {
    case 'add': return eq.a + eq.b;
    case 'sub': return eq.a - eq.b;
    case 'mul': return eq.a * eq.b;
    case 'square': return eq.a * eq.a;
    default: throw new Error(`kind não coberto pelo teste: ${eq.kind}`);
  }
}

function lastStep(steps) {
  return steps[steps.length - 1];
}

describe('estrutura das lições', () => {
  test('ids exatos, na ordem da tabela, e únicos', () => {
    assert.deepEqual(ALL.map((l) => l.id), EXPECTED_IDS);
    assert.equal(new Set(ALL.map((l) => l.id)).size, ALL.length);
  });

  test('arquivos exportam as lições esperadas', () => {
    assert.deepEqual(additionLessons.map((l) => l.id), ['add-left-to-right', 'add-round-compensate']);
    assert.deepEqual(subtractionLessons.map((l) => l.id), ['sub-complement', 'sub-round']);
    assert.deepEqual(
      multiplicationLessons.map((l) => l.id),
      ['mul-11', 'mul-5', 'mul-square-5', 'mul-double-half', 'mul-near-100', 'mul-distributive'],
    );
  });

  for (const lesson of ALL) {
    test(`${lesson.id}: campos e exemplos`, () => {
      assert.equal(typeof lesson.id, 'string');
      assert.ok(OPERATIONS.includes(lesson.operation));
      assert.equal(typeof lesson.title, 'string');
      assert.ok(lesson.title.length > 0);
      assert.equal(typeof lesson.summary, 'string');
      assert.ok(lesson.summary.length > 0);

      assert.ok(Array.isArray(lesson.explanation));
      assert.ok(lesson.explanation.length >= 2 && lesson.explanation.length <= 4);
      for (const paragraph of lesson.explanation) {
        assert.equal(typeof paragraph, 'string');
        assert.ok(paragraph.trim().length > 0);
      }

      assert.ok(Array.isArray(lesson.examples));
      assert.ok(lesson.examples.length >= 2);
      for (const ex of lesson.examples) {
        assert.equal(typeof ex.problem, 'string');
        assert.ok(Array.isArray(ex.steps) && ex.steps.length >= 1);
        assert.equal(typeof ex.answer, 'string');
        assert.ok(lastStep(ex.steps).includes(ex.answer));
      }

      assert.equal(typeof lesson.generate, 'function');
      assert.equal(typeof lesson.appliesTo, 'function');
      assert.equal(typeof lesson.explain, 'function');
    });
  }
});

describe('prática (200 sementes por lição)', () => {
  for (const lesson of ALL) {
    test(`${lesson.id}`, () => {
      for (let seed = 1; seed <= 200; seed++) {
        const q = lesson.generate(createRng(seed));
        const { eq } = q;
        assert.ok(eq, `seed ${seed}: eq ausente`);
        assert.equal(q.answer, recompute(eq), `seed ${seed}: resposta incorreta`);
        assert.equal(eq.result, q.answer);
        assert.equal(q.tolerance, 0);
        assert.equal(q.text, renderExpression(eq));
        assert.deepEqual(q.steps, lesson.explain(eq));
        assert.ok(lastStep(q.steps).includes(formatNumber(q.answer)), `seed ${seed}: último passo sem resultado`);
        assert.equal(lesson.appliesTo(eq), true, `seed ${seed}: appliesTo falso para a própria prática`);
      }
    });
  }
});

describe('explain cobre todas as Equations em que appliesTo é verdadeiro', () => {
  const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const cases = {
    'add-left-to-right': () => range(10, 150).flatMap((a) => range(10, 150).map((b) => ({ kind: 'add', a, b, result: a + b }))),
    'add-round-compensate': () => range(0, 120).flatMap((a) => range(0, 120).map((b) => ({ kind: 'add', a, b, result: a + b }))),
    'sub-complement': () => [100, 1000, 10000].flatMap((a) =>
      [0, 1, 11, 37, 99, 100, 101, 374, 999, 1000, 4567, 9999, 10000, 10001, 150, 250]
        .map((b) => ({ kind: 'sub', a, b, result: a - b }))),
    'sub-round': () => range(0, 150).flatMap((a) => range(0, 150).map((b) => ({ kind: 'sub', a, b, result: a - b }))),
    'mul-11': () => range(0, 130).flatMap((a) => [{ kind: 'mul', a, b: 11, result: a * 11 }, { kind: 'mul', a: 11, b: a, result: a * 11 }]),
    'mul-5': () => range(0, 120).flatMap((a) => [{ kind: 'mul', a, b: 5, result: a * 5 }, { kind: 'mul', a: 5, b: a, result: a * 5 }]),
    'mul-square-5': () => range(0, 20).map((n) => n * 10 + 5).map((a) => ({ kind: 'square', a, result: a * a })),
    'mul-double-half': () => range(0, 60).flatMap((a) => range(0, 60).map((b) => ({ kind: 'mul', a, b, result: a * b }))),
    'mul-near-100': () => range(80, 120).flatMap((a) => range(80, 120).map((b) => ({ kind: 'mul', a, b, result: a * b }))),
    'mul-distributive': () => range(-15, 120).flatMap((a) => range(-15, 120).map((b) => ({ kind: 'mul', a, b, result: a * b }))),
  };

  for (const lesson of ALL) {
    test(lesson.id, () => {
      let checked = 0;
      for (const eq of cases[lesson.id]()) {
        if (!lesson.appliesTo(eq)) continue;
        checked++;
        const steps = lesson.explain(eq);
        assert.ok(steps.length >= 1);
        assert.ok(lastStep(steps).includes(formatNumber(eq.result)), `${JSON.stringify(eq)}: ${lastStep(steps)}`);
      }
      assert.ok(checked > 0);
    });
  }
});

describe('exemplos específicos', () => {
  const get = (id) => ALL.find((l) => l.id === id);

  test('mul-11: 85 × 11 = 935 com vai-um', () => {
    assert.deepEqual(get('mul-11').explain({ kind: 'mul', a: 85, b: 11, result: 935 }), [
      '8 + 5 = 13',
      'Coloque 3 no meio e some 1 ao 8: 935',
    ]);
  });

  test('mul-11: 11 × 47 = 517 (11 no primeiro fator)', () => {
    assert.equal(lastStep(get('mul-11').explain({ kind: 'mul', a: 11, b: 47, result: 517 })), 'Coloque 1 no meio e some 1 ao 4: 517');
  });

  test('mul-near-100: 103 × 97 = 9991', () => {
    assert.equal(lastStep(get('mul-near-100').explain({ kind: 'mul', a: 103, b: 97, result: 9991 })), 'Junte: 10\u202F000 − 9 = 9991');
  });

  test('mul-near-100: 97 × 96 = 9312', () => {
    assert.equal(lastStep(get('mul-near-100').explain({ kind: 'mul', a: 97, b: 96, result: 9312 })), 'Junte: 9300 + 12 = 9312');
  });

  test('mul-double-half: 25 × 24 = 50 × 12 = 100 × 6 = 600', () => {
    assert.deepEqual(get('mul-double-half').explain({ kind: 'mul', a: 25, b: 24, result: 600 }), [
      'Dobre 25 e divida 24 ao meio: 50 × 12',
      'Dobre 50 e divida 12 ao meio: 100 × 6',
      'Agora: 100 × 6 = 600',
    ]);
  });

  test('mul-5: 36 × 5 = 180', () => {
    assert.deepEqual(get('mul-5').explain({ kind: 'mul', a: 36, b: 5, result: 180 }), [
      'Multiplique por 10: 36 × 10 = 360',
      'Divida por 2: 360 ÷ 2 = 180',
    ]);
  });

  test('mul-square-5: 35² = 1225', () => {
    assert.equal(lastStep(get('mul-square-5').explain({ kind: 'square', a: 35, result: 1225 })), 'Coloque 25 no final de 12: 1225');
  });

  test('mul-distributive: 23 × 7 = 161', () => {
    assert.deepEqual(get('mul-distributive').explain({ kind: 'mul', a: 23, b: 7, result: 161 }), [
      'Decomponha 23 = 20 + 3',
      '20 × 7 = 140',
      '3 × 7 = 21',
      'Some: 140 + 21 = 161',
    ]);
  });

  test('add-round-compensate: 47 + 38 = 85', () => {
    assert.deepEqual(get('add-round-compensate').explain({ kind: 'add', a: 47, b: 38, result: 85 }), [
      '38 está perto de 40: 38 = 40 − 2',
      '47 + 40 = 87',
      'Compense o 2 a mais: 87 − 2 = 85',
    ]);
  });

  test('add-left-to-right: 47 + 38 = 85', () => {
    assert.deepEqual(get('add-left-to-right').explain({ kind: 'add', a: 47, b: 38, result: 85 }), [
      'Separe: 47 = 40 + 7 e 38 = 30 + 8',
      'Dezenas: 40 + 30 = 70',
      'Unidades: 7 + 8 = 15',
      'Acrescente: 70 + 15 = 85',
    ]);
  });

  test('sub-complement: 100 − 37 = 63 e 1000 − 374 = 626', () => {
    assert.deepEqual(get('sub-complement').explain({ kind: 'sub', a: 100, b: 37, result: 63 }), [
      'Complete 37 até 40: 37 + 3 = 40',
      'Complete 40 até 100: 40 + 60 = 100',
      'Some os complementos: 3 + 60 = 63',
    ]);
    assert.equal(lastStep(get('sub-complement').explain({ kind: 'sub', a: 1000, b: 374, result: 626 })), 'Some os complementos: 6 + 20 + 600 = 626');
  });

  test('sub-round: 83 − 29 = 54', () => {
    assert.deepEqual(get('sub-round').explain({ kind: 'sub', a: 83, b: 29, result: 54 }), [
      '29 está perto de 30: 29 = 30 − 1',
      '83 − 30 = 53',
      'Devolva o 1 que tiramos a mais: 53 + 1 = 54',
    ]);
  });
});
