import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lessons as divisionLessons } from '../src/learn/lessons/division.js';
import { lessons as powerLessons } from '../src/learn/lessons/powers.js';
import { lessons as logLessons } from '../src/learn/lessons/logarithms.js';
import { createRng } from '../src/core/rng.js';
import { formatNumber, renderExpression } from '../src/core/format.js';

const fmt = formatNumber;
const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);
const ALL = [...divisionLessons, ...powerLessons, ...logLessons];
const byId = Object.fromEntries(ALL.map((l) => [l.id, l]));
const SUM_CHOICES = [{ label: 'Sim', value: 1 }, { label: 'Não', value: 0 }];

function forEachQuestion(lesson, fn) {
  for (const seed of SEEDS) {
    fn(lesson.generate(createRng(seed)), seed);
  }
}

function checkCommon(lesson, q) {
  assert.equal(typeof q.text, 'string');
  assert.ok(q.text.length > 0);
  assert.ok(Number.isFinite(q.answer));
  assert.ok(q.steps.length >= 1);
  assert.ok(q.steps.every((s) => typeof s === 'string' && s.length > 0));
  if (q.eq) {
    assert.equal(q.text, renderExpression(q.eq));
    assert.equal(q.answer, q.eq.result);
    assert.deepEqual(q.steps, lesson.explain(q.eq));
  } else {
    assert.equal(lesson.appliesTo(null), false);
  }
  const last = q.steps.at(-1);
  if (lesson.id !== 'div-divisibility') {
    assert.ok(last.includes(fmt(q.answer)), `último passo sem resultado: ${last}`);
  }
}

// Logaritmo exato por divisões sucessivas (independente do gerador).
function logExact(N, b) {
  let x = 0;
  let v = N;
  while (v > 1) {
    assert.equal(v % b, 0);
    v /= b;
    x++;
  }
  assert.equal(v, 1);
  return x;
}

test('ids e operações na ordem da tabela', () => {
  assert.deepEqual(divisionLessons.map((l) => l.id), ['div-5', 'div-divisibility']);
  assert.deepEqual(powerLessons.map((l) => l.id), ['pow-perfect-squares', 'pow-sqrt-estimate', 'pow-cube-root']);
  assert.deepEqual(logLessons.map((l) => l.id), ['log-as-exponent', 'log-properties', 'log-count-digits']);
  for (const l of divisionLessons) assert.equal(l.operation, 'div');
  for (const l of powerLessons) assert.equal(l.operation, 'pow');
  for (const l of logLessons) assert.equal(l.operation, 'log');
});

for (const lesson of ALL) {
  test(`${lesson.id}: estrutura`, () => {
    assert.equal(typeof lesson.title, 'string');
    assert.ok(lesson.title.length > 0);
    assert.equal(typeof lesson.summary, 'string');
    assert.ok(lesson.summary.length > 0);
    assert.ok(lesson.explanation.length >= 2 && lesson.explanation.length <= 4);
    assert.ok(lesson.explanation.every((p) => typeof p === 'string' && p.length > 0));
    assert.ok(lesson.examples.length >= 2);
    for (const ex of lesson.examples) {
      assert.equal(typeof ex.problem, 'string');
      assert.ok(Array.isArray(ex.steps) && ex.steps.length > 0);
      assert.equal(typeof ex.answer, 'string');
      assert.ok(ex.steps.at(-1).includes(ex.answer), `exemplo ${ex.problem}`);
    }
    assert.equal(typeof lesson.generate, 'function');
    assert.equal(typeof lesson.appliesTo, 'function');
    assert.equal(typeof lesson.explain, 'function');
  });
}

test('div-5: prática (200 seeds)', () => {
  const lesson = byId['div-5'];
  forEachQuestion(lesson, (q) => {
    checkCommon(lesson, q);
    assert.equal(lesson.appliesTo(q.eq), true);
    const { a, b } = q.eq;
    assert.equal(b, 5);
    assert.equal(a % 5, 0);
    assert.ok(a >= 15 && a <= 995);
    assert.equal(q.answer, a / 5);
  });
});

test('div-5: explain cobre qualquer eq aplicável', () => {
  const lesson = byId['div-5'];
  for (let a = 5; a <= 500; a += 5) {
    const eq = { kind: 'div', a, b: 5, result: a / 5 };
    assert.equal(lesson.appliesTo(eq), true);
    assert.ok(lesson.explain(eq).at(-1).endsWith(`= ${fmt(a / 5)}`));
  }
  assert.equal(lesson.appliesTo({ kind: 'div', a: 10, b: 4, result: 2.5 }), false);
});

test('div-divisibility: prática (200 seeds)', () => {
  const lesson = byId['div-divisibility'];
  let yes = 0;
  forEachQuestion(lesson, (q) => {
    checkCommon(lesson, q);
    assert.equal(q.eq, null);
    assert.deepEqual(q.choices, SUM_CHOICES);
    const { number, divisor, divisible } = q.meta;
    assert.ok([2, 3, 4, 5, 6, 9, 10].includes(divisor));
    assert.ok(number >= 100 && number <= 9999);
    assert.equal(q.text, `${fmt(number)} é divisível por ${divisor}?`);
    assert.equal(divisible, number % divisor === 0);
    assert.equal(q.answer, divisible ? 1 : 0);
    assert.ok(q.steps.at(-1).endsWith(divisible ? 'Sim' : 'Não'));
    if (divisible) yes++;
  });
  assert.ok(yes >= 70 && yes <= 130, `divisíveis: ${yes}/200`);
});

test('div-divisibility: exemplos', () => {
  const ex = byId['div-divisibility'].examples;
  assert.ok(ex.some((e) => e.problem === '738 é divisível por 9?' && e.answer === 'Sim'));
});

test('pow-perfect-squares: prática (200 seeds)', () => {
  const lesson = byId['pow-perfect-squares'];
  forEachQuestion(lesson, (q) => {
    checkCommon(lesson, q);
    assert.equal(lesson.appliesTo(q.eq), true);
    const { a } = q.eq;
    assert.ok(Number.isInteger(q.answer));
    assert.equal(q.answer * q.answer, a);
    assert.ok(q.answer >= 11 && q.answer <= 99);
  });
});

test('pow-perfect-squares: explain cobre quadrados 1..200²', () => {
  const lesson = byId['pow-perfect-squares'];
  for (let n = 1; n <= 200; n++) {
    const eq = { kind: 'sqrt', a: n * n, result: n };
    assert.equal(lesson.appliesTo(eq), true);
    assert.ok(lesson.explain(eq).at(-1).endsWith(`= ${fmt(n)}`), `n=${n}`);
  }
  assert.equal(lesson.appliesTo({ kind: 'sqrt', a: 50, result: 7.1 }), false);
});

test('pow-sqrt-estimate: prática (200 seeds)', () => {
  const lesson = byId['pow-sqrt-estimate'];
  assert.equal(lesson.appliesTo({ kind: 'sqrt', a: 50, result: 7.1 }), false);
  forEachQuestion(lesson, (q) => {
    checkCommon(lesson, q);
    assert.equal(q.tolerance, 0.1);
    const { a } = q.eq;
    assert.ok(a >= 10 && a <= 400);
    assert.ok(!Number.isInteger(Math.sqrt(a)));
    assert.equal(q.answer, Math.round(Math.sqrt(a) * 10) / 10);
    assert.ok(q.steps.at(-1).includes(fmt(q.answer)));
  });
});

test('pow-sqrt-estimate: estimativa linear dentro de 0,1 para todo não quadrado em [10, 400]', () => {
  const lesson = byId['pow-sqrt-estimate'];
  for (let a = 10; a <= 400; a++) {
    if (Number.isInteger(Math.sqrt(a))) continue;
    const lo = Math.floor(Math.sqrt(a));
    const m = a - lo * lo <= (lo + 1) ** 2 - a ? lo : lo + 1;
    const linear = m + (a - m * m) / (2 * m);
    const answer = Math.round(Math.sqrt(a) * 10) / 10;
    assert.ok(Math.abs(linear - answer) <= 0.1, `√${a}: linear ${linear}, resposta ${answer}`);
    assert.ok(lesson.explain({ kind: 'sqrt', a, result: answer }).at(-1).includes(fmt(answer)));
  }
});

test('pow-sqrt-estimate: √50 ≈ 7,1 e √200 ≈ 14,1', () => {
  const lesson = byId['pow-sqrt-estimate'];
  assert.ok(lesson.explain({ kind: 'sqrt', a: 50, result: 7.1 }).at(-1).endsWith('7,1'));
  assert.ok(lesson.explain({ kind: 'sqrt', a: 200, result: 14.1 }).at(-1).endsWith('14,1'));
});

test('pow-cube-root: prática (200 seeds)', () => {
  const lesson = byId['pow-cube-root'];
  forEachQuestion(lesson, (q) => {
    checkCommon(lesson, q);
    assert.equal(lesson.appliesTo(q.eq), true);
    assert.equal(q.answer ** 3, q.eq.a);
    assert.ok(q.answer >= 2 && q.answer <= 99);
  });
});

test('pow-cube-root: explain cobre cubos 1..200³ e spot checks', () => {
  const lesson = byId['pow-cube-root'];
  for (let n = 1; n <= 200; n++) {
    const eq = { kind: 'cbrt', a: n ** 3, result: n };
    assert.equal(lesson.appliesTo(eq), true);
    assert.ok(lesson.explain(eq).at(-1).endsWith(`= ${fmt(n)}`), `n=${n}`);
  }
  assert.ok(lesson.explain({ kind: 'cbrt', a: 405224, result: 74 }).at(-1).endsWith('= 74'));
  assert.ok(lesson.explain({ kind: 'cbrt', a: 343, result: 7 }).at(-1).endsWith('= 7'));
  assert.equal(lesson.appliesTo({ kind: 'cbrt', a: 100, result: 4.6 }), false);
});

test('log-as-exponent: prática (200 seeds)', () => {
  const lesson = byId['log-as-exponent'];
  forEachQuestion(lesson, (q) => {
    checkCommon(lesson, q);
    assert.equal(lesson.appliesTo(q.eq), true);
    const { a, b, result } = q.eq;
    assert.ok([2, 3, 5, 10].includes(b));
    assert.ok(result >= 1 && result <= 8);
    assert.ok(a <= 100000);
    assert.equal(b ** result, a);
    assert.equal(q.answer, result);
  });
});

test('log-as-exponent: explain cobre todos os expoentes, inclusive k = 0', () => {
  const lesson = byId['log-as-exponent'];
  for (const b of [2, 3, 5, 10]) {
    for (let k = 0; k <= 8 && b ** k <= 1e8; k++) {
      const eq = { kind: 'log', a: b ** k, b, result: k };
      assert.equal(lesson.appliesTo(eq), true);
      const steps = lesson.explain(eq);
      assert.ok(steps[0].endsWith(`${fmt(b ** k)}`) && steps[0].includes(' = x ⇔ '));
      assert.ok(steps.at(-1).endsWith(`= ${fmt(k)}`), `b=${b} k=${k}`);
    }
  }
  assert.deepEqual(lesson.explain({ kind: 'log', a: 1, b: 2, result: 0 }).at(-1), 'Logo log₂ 1 = 0');
  assert.equal(lesson.appliesTo({ kind: 'log', a: 1, b: 2, result: 0 }), true);
  assert.equal(lesson.appliesTo({ kind: 'log', a: 30, b: 2, result: 5 }), false);
});

test('log-as-exponent: spot check log₃ 81 = 4', () => {
  const steps = byId['log-as-exponent'].explain({ kind: 'log', a: 81, b: 3, result: 4 });
  assert.equal(steps[0], 'log₃ 81 = x ⇔ 3ˣ = 81');
  assert.equal(steps.at(-1), 'Logo log₃ 81 = 4');
});

test('log-properties: prática (200 seeds)', () => {
  const lesson = byId['log-properties'];
  const seen = new Set();
  forEachQuestion(lesson, (q) => {
    checkCommon(lesson, q);
    assert.equal(q.eq, null);
    const { op, base, operands } = q.meta;
    seen.add(op);
    let expected;
    if (op === 'product') {
      const [A, B] = operands;
      expected = logExact(A, base) + logExact(B, base);
    } else if (op === 'quotient') {
      const [A, B] = operands;
      expected = logExact(A, base) - logExact(B, base);
    } else {
      const [A, n] = operands;
      expected = logExact(A, base) * n;
    }
    assert.equal(q.answer, expected);
    assert.ok(Number.isInteger(q.answer));
  });
  assert.deepEqual([...seen].sort(), ['power', 'product', 'quotient']);
});

test('log-properties: exemplos do contrato', () => {
  const ex = byId['log-properties'].examples;
  const find = (p) => ex.find((e) => e.problem === p);
  assert.equal(find('log₂ 8 + log₂ 4')?.answer, '5');
  assert.equal(find('log₃ 243 − log₃ 9')?.answer, '3');
  assert.equal(find('log₂ 8³')?.answer, '9');
});

test('log-count-digits: prática (200 seeds)', () => {
  const lesson = byId['log-count-digits'];
  forEachQuestion(lesson, (q) => {
    checkCommon(lesson, q);
    assert.equal(q.eq, null);
    const { N } = q.meta;
    assert.ok(N >= 2 && N < 1e9);
    let digits = 0;
    for (let v = N; v > 0; v = Math.floor(v / 10)) digits++;
    assert.equal(q.answer, digits - 1);
    assert.equal(q.text, `⌊log₁₀ ${fmt(N)}⌋`);
  });
});

test('log-count-digits: ⌊log₁₀ 45 000⌋ = 4', () => {
  const ex = byId['log-count-digits'].examples.find((e) => e.problem === `⌊log₁₀ ${fmt(45000)}⌋`);
  assert.ok(ex);
  assert.equal(ex.answer, '4');
  assert.ok(ex.steps.at(-1).endsWith('= 4'));
});

test('lições de eq null: appliesTo sempre falso', () => {
  for (const id of ['div-divisibility', 'pow-sqrt-estimate', 'log-properties', 'log-count-digits']) {
    assert.equal(byId[id].appliesTo({ kind: 'sqrt', a: 4, result: 2 }), false);
  }
});

test('explicações de spot check', () => {
  const sq = byId['pow-perfect-squares'];
  assert.ok(sq.explain({ kind: 'sqrt', a: 2116, result: 46 }).at(-1).endsWith('= 46'));
  assert.ok(sq.explain({ kind: 'sqrt', a: 9604, result: 98 }).at(-1).endsWith('= 98'));
  assert.ok(byId['div-5'].explain({ kind: 'div', a: 745, b: 5, result: 149 }).at(-1).endsWith('= 149'));
});
