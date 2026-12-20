import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../src/core/rng.js';
import { evaluate } from '../src/core/questions.js';
import * as addition from '../src/core/generators/addition.js';
import * as subtraction from '../src/core/generators/subtraction.js';
import * as multiplication from '../src/core/generators/multiplication.js';
import * as division from '../src/core/generators/division.js';
import * as powers from '../src/core/generators/powers.js';
import * as logarithms from '../src/core/generators/logarithms.js';

const DIFFICULTIES = ['easy', 'medium', 'hard'];
const SEEDS = [1, 42, 2026, 99991];
const PER_SEED = 250; // 4 seeds × 250 = 1000 equações por operação × dificuldade

function samples(generate, difficulty) {
  const out = [];
  for (const seed of SEEDS) {
    const rng = createRng(seed);
    for (let i = 0; i < PER_SEED; i++) out.push(generate(difficulty, rng));
  }
  return out;
}

function inRange(v, [min, max]) {
  return Number.isInteger(v) && v >= min && v <= max;
}

function expectOk(cond, eq) {
  assert.ok(cond, `falhou para ${JSON.stringify(eq)}`);
}

function checkStructure(eq, kind, hasB) {
  assert.equal(eq.kind, kind);
  expectOk(Number.isInteger(eq.a) && Number.isInteger(eq.result), eq);
  if (hasB) {
    expectOk(Number.isInteger(eq.b), eq);
    assert.deepEqual(Object.keys(eq).sort(), ['a', 'b', 'kind', 'result']);
  } else {
    expectOk(!('b' in eq), eq);
    assert.deepEqual(Object.keys(eq).sort(), ['a', 'kind', 'result']);
  }
  assert.equal(evaluate(eq), eq.result, `evaluate diverge para ${JSON.stringify(eq)}`);
}

// ---------- add ----------
const ADD_RANGES = {
  easy: { a: [2, 20], b: [2, 20] },
  medium: { a: [10, 99], b: [10, 99] },
  hard: { a: [100, 999], b: [10, 999] },
};

for (const d of DIFFICULTIES) {
  test(`add (${d}): faixas, inteiros, resultado exato`, () => {
    for (const eq of samples(addition.generate, d)) {
      checkStructure(eq, 'add', true);
      expectOk(inRange(eq.a, ADD_RANGES[d].a) && inRange(eq.b, ADD_RANGES[d].b), eq);
      assert.equal(eq.result, eq.a + eq.b);
    }
  });
}

// ---------- sub ----------
for (const d of DIFFICULTIES) {
  test(`sub (${d}): faixas e resultado`, () => {
    const eqs = samples(subtraction.generate, d);
    for (const eq of eqs) {
      checkStructure(eq, 'sub', true);
      assert.equal(eq.result, eq.a - eq.b);
      if (d === 'easy') {
        expectOk(inRange(eq.a, [5, 20]) && inRange(eq.b, [1, eq.a]) && eq.result >= 0, eq);
      } else if (d === 'medium') {
        expectOk(inRange(eq.a, [20, 99]) && inRange(eq.b, [10, eq.a]) && eq.result >= 0, eq);
      } else {
        expectOk(inRange(eq.a, [100, 999]) && inRange(eq.b, [10, 999]), eq);
      }
    }
    if (d === 'hard') {
      assert.ok(eqs.some((eq) => eq.result < 0), 'difícil deveria gerar resultados negativos');
    }
  });
}

// ---------- mul ----------
test('mul (easy): a, b ∈ [2, 10]', () => {
  for (const eq of samples(multiplication.generate, 'easy')) {
    checkStructure(eq, 'mul', true);
    expectOk(inRange(eq.a, [2, 10]) && inRange(eq.b, [2, 10]), eq);
    assert.equal(eq.result, eq.a * eq.b);
  }
});

test('mul (medium): (a ∈ [11, 99] × b ∈ [2, 9]) ou (a, b ∈ [11, 19])', () => {
  const eqs = samples(multiplication.generate, 'medium');
  let wide = 0;
  for (const eq of eqs) {
    checkStructure(eq, 'mul', true);
    const first = inRange(eq.a, [11, 99]) && inRange(eq.b, [2, 9]);
    const second = inRange(eq.a, [11, 19]) && inRange(eq.b, [11, 19]);
    expectOk(first || second, eq);
    assert.equal(eq.result, eq.a * eq.b);
    if (first) wide++;
  }
  // ~50% de cada ramo (margem larga; seeds fixas, então determinístico)
  assert.ok(wide > 350 && wide < 650, `ramo a∈[11,99]×b∈[2,9] apareceu ${wide}/1000 vezes`);
});

test('mul (hard): (a, b ∈ [12, 99]) ou (a ∈ [101, 999] × b ∈ [2, 9])', () => {
  const eqs = samples(multiplication.generate, 'hard');
  let special = 0;
  for (const eq of eqs) {
    checkStructure(eq, 'mul', true);
    const normal = inRange(eq.a, [12, 99]) && inRange(eq.b, [12, 99]);
    const wide = inRange(eq.a, [101, 999]) && inRange(eq.b, [2, 9]);
    expectOk(normal || wide, eq);
    assert.equal(eq.result, eq.a * eq.b);
    if (wide) special++;
  }
  // ~30% dos casos (margem larga; seeds fixas)
  assert.ok(special > 200 && special < 400, `ramo especial apareceu ${special}/1000 vezes`);
});

test('mul: nenhum operando zero', () => {
  for (const d of DIFFICULTIES) {
    for (const eq of samples(multiplication.generate, d)) {
      expectOk(eq.a !== 0 && eq.b !== 0, eq);
    }
  }
});

// ---------- div ----------
const DIV_RANGES = {
  easy: { b: [2, 10], r: [2, 10] },
  medium: { b: [2, 12], r: [11, 30] },
  hard: { b: [11, 25], r: [11, 60] },
};

for (const d of DIFFICULTIES) {
  test(`div (${d}): divisão exata, b e r nas faixas, sem zero`, () => {
    for (const eq of samples(division.generate, d)) {
      checkStructure(eq, 'div', true);
      expectOk(eq.b !== 0 && eq.a !== 0, eq);
      expectOk(inRange(eq.b, DIV_RANGES[d].b) && inRange(eq.result, DIV_RANGES[d].r), eq);
      assert.equal(eq.a % eq.b, 0, `divisão não exata: ${JSON.stringify(eq)}`);
      assert.equal(eq.a / eq.b, eq.result);
      assert.equal(eq.a, eq.b * eq.result);
    }
  });
}

// ---------- pow ----------
const POW_KINDS = {
  easy: ['square', 'sqrt', 'power'],
  medium: ['square', 'sqrt', 'cube', 'cbrt', 'power'],
  hard: ['square', 'sqrt', 'cube', 'cbrt', 'power'],
};

function squareBaseOk(n, d) {
  if (d === 'easy') return inRange(n, [2, 12]);
  if (d === 'medium') return inRange(n, [11, 25]);
  return (n >= 26 && n <= 60) || [65, 75, 85, 95].includes(n);
}

function cubeBaseOk(n, d) {
  if (d === 'medium') return inRange(n, [2, 6]);
  return inRange(n, [2, 12]);
}

function checkPow(eq, d) {
  switch (eq.kind) {
    case 'square':
      checkStructure(eq, 'square', false);
      expectOk(squareBaseOk(eq.a, d) && eq.result === eq.a * eq.a, eq);
      break;
    case 'sqrt':
      checkStructure(eq, 'sqrt', false);
      expectOk(squareBaseOk(eq.result, d) && eq.a === eq.result * eq.result, eq);
      break;
    case 'cube':
      checkStructure(eq, 'cube', false);
      expectOk(cubeBaseOk(eq.a, d) && eq.result === eq.a ** 3, eq);
      break;
    case 'cbrt':
      checkStructure(eq, 'cbrt', false);
      expectOk(cubeBaseOk(eq.result, d) && eq.a === eq.result ** 3, eq);
      break;
    case 'power':
      checkStructure(eq, 'power', true);
      expectOk(eq.result === eq.a ** eq.b, eq);
      if (d === 'easy') {
        expectOk(eq.a === 2 && inRange(eq.b, [1, 6]), eq);
      } else {
        expectOk(eq.b >= 2 && eq.b <= 16, eq);
        expectOk(eq.result <= (d === 'medium' ? 10000 : 100000), eq);
        const bases = d === 'medium' ? [2, 3, 5, 10] : [2, 3, 4, 5, 6, 7, 8, 9];
        expectOk(bases.includes(eq.a), eq);
      }
      break;
    default:
      throw new Error(`kind inesperado em pow: ${eq.kind}`);
  }
}

for (const d of DIFFICULTIES) {
  test(`pow (${d}): kinds, faixas e resultados`, () => {
    const eqs = samples(powers.generate, d);
    const kinds = new Set(eqs.map((eq) => eq.kind));
    assert.deepEqual([...kinds].sort(), [...POW_KINDS[d]].sort());
    for (const eq of eqs) checkPow(eq, d);
  });
}

// ---------- log ----------
test('log (easy): base 2 com 2^k (k ∈ [1, 6]) ou base 10 com 10^k (k ∈ [1, 4])', () => {
  for (const eq of samples(logarithms.generate, 'easy')) {
    checkStructure(eq, 'log', true);
    const ok = (eq.b === 2 && inRange(eq.result, [1, 6]) && eq.a === 2 ** eq.result)
      || (eq.b === 10 && inRange(eq.result, [1, 4]) && eq.a === 10 ** eq.result);
    expectOk(ok, eq);
  }
});

test('log (medium): base ∈ {2, 3, 5, 10}, k ∈ [0, 8], argumento ≤ 100 000', () => {
  for (const eq of samples(logarithms.generate, 'medium')) {
    checkStructure(eq, 'log', true);
    expectOk([2, 3, 5, 10].includes(eq.b) && inRange(eq.result, [0, 8]), eq);
    expectOk(eq.a <= 100000 && eq.a === eq.b ** eq.result, eq);
  }
});

test('log (hard): base ∈ [2, 10], k ∈ [0, 16], argumento ≤ 1 000 000', () => {
  for (const eq of samples(logarithms.generate, 'hard')) {
    checkStructure(eq, 'log', true);
    expectOk(inRange(eq.b, [2, 10]) && inRange(eq.result, [0, 16]), eq);
    expectOk(eq.a <= 1000000 && eq.a === eq.b ** eq.result, eq);
  }
});

// ---------- transversal ----------
test('todas as operações: evaluate(eq) === eq.result nas 3 dificuldades', () => {
  const generators = [addition, subtraction, multiplication, division, powers, logarithms];
  for (const mod of generators) {
    for (const d of DIFFICULTIES) {
      for (const eq of samples(mod.generate, d)) {
        assert.equal(evaluate(eq), eq.result, JSON.stringify(eq));
      }
    }
  }
});

test('geração é determinística para a mesma semente', () => {
  const first = samples(powers.generate, 'hard');
  const second = samples(powers.generate, 'hard');
  assert.deepEqual(first, second);
});
