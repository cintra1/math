import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../src/core/rng.js';
import { renderExpression, renderEquation } from '../src/core/format.js';
import {
  OPERATIONS,
  DIFFICULTIES,
  operationOfKind,
  evaluate,
  generateEquation,
  toQuestion,
  makeQuestion,
  checkAnswer,
} from '../src/core/questions.js';

const CONCRETE = ['add', 'sub', 'mul', 'div', 'pow', 'log'];
const DIFF_IDS = ['easy', 'medium', 'hard'];

test('OPERATIONS e DIFFICULTIES seguem o contrato', () => {
  assert.deepEqual(OPERATIONS.map((o) => o.id), [...CONCRETE, 'mixed']);
  assert.deepEqual(DIFFICULTIES.map((d) => d.id), DIFF_IDS);
  assert.deepEqual(DIFFICULTIES.map((d) => d.label), ['Fácil', 'Médio', 'Difícil']);
});

test('operationOfKind mapeia cada kind para a operação', () => {
  assert.equal(operationOfKind('add'), 'add');
  assert.equal(operationOfKind('sub'), 'sub');
  assert.equal(operationOfKind('mul'), 'mul');
  assert.equal(operationOfKind('div'), 'div');
  for (const k of ['square', 'cube', 'sqrt', 'cbrt', 'power']) {
    assert.equal(operationOfKind(k), 'pow', k);
  }
  assert.equal(operationOfKind('log'), 'log');
  assert.throws(() => operationOfKind('nope'));
});

test('evaluate recalcula a partir de kind/a/b (ignora result)', () => {
  assert.equal(evaluate({ kind: 'add', a: 7, b: 5, result: 0 }), 12);
  assert.equal(evaluate({ kind: 'sub', a: 20, b: 13, result: 0 }), 7);
  assert.equal(evaluate({ kind: 'sub', a: 13, b: 20, result: 0 }), -7);
  assert.equal(evaluate({ kind: 'mul', a: 12, b: 11, result: 0 }), 132);
  assert.equal(evaluate({ kind: 'div', a: 144, b: 12, result: 0 }), 12);
  assert.equal(evaluate({ kind: 'square', a: 12, result: 0 }), 144);
  assert.equal(evaluate({ kind: 'cube', a: 4, result: 0 }), 64);
  assert.equal(evaluate({ kind: 'sqrt', a: 144, result: 0 }), 12);
  assert.equal(evaluate({ kind: 'cbrt', a: 729, result: 0 }), 9);
  assert.equal(evaluate({ kind: 'power', a: 2, b: 10, result: 0 }), 1024);
  assert.equal(evaluate({ kind: 'log', a: 1000, b: 10, result: 0 }), 3);
  assert.equal(evaluate({ kind: 'log', a: 8, b: 2, result: 99 }), 3);
  assert.equal(evaluate({ kind: 'log', a: 1, b: 7, result: 0 }), 0);
  assert.equal(evaluate({ kind: 'log', a: 1000, b: 10, result: 0 }), 3);
});

test('evaluate retorna NaN para log sem potência exata', () => {
  assert.ok(Number.isNaN(evaluate({ kind: 'log', a: 10, b: 2, result: 3 })));
});

test('evaluate lança para kind desconhecido', () => {
  assert.throws(() => evaluate({ kind: 'nope', a: 1, result: 1 }));
});

test('generateEquation mixed cobre as 6 operações', () => {
  const rng = createRng(7);
  const seen = new Set();
  for (let i = 0; i < 600; i++) {
    seen.add(operationOfKind(generateEquation('mixed', 'medium', rng).kind));
  }
  assert.deepEqual([...seen].sort(), [...CONCRETE].sort());
});

test('generateEquation com operação concreta respeita a operação', () => {
  const rng = createRng(3);
  for (let i = 0; i < 100; i++) {
    assert.equal(operationOfKind(generateEquation('pow', 'hard', rng).kind), 'pow');
    assert.equal(generateEquation('log', 'easy', rng).kind, 'log');
  }
});

test('formato direct: text, answer e id corretos', () => {
  const rng = createRng(11);
  const eq = { kind: 'mul', a: 12, b: 11, result: 132 };
  const q = toQuestion(eq, 'medium', 'direct', rng);
  assert.equal(q.operation, 'mul');
  assert.equal(q.difficulty, 'medium');
  assert.equal(q.format, 'direct');
  assert.equal(q.text, renderExpression(eq));
  assert.equal(q.answer, 132);
  assert.equal(q.tolerance, 0);
  assert.equal(q.id, `direct:${q.text}`);
  assert.deepEqual(q.eq, eq);
  assert.equal('hidden' in q, false);
  assert.equal('claimed' in q, false);
});

test('formato direct de potência e log usa renderExpression', () => {
  const rng = createRng(1);
  const pow = toQuestion({ kind: 'power', a: 2, b: 5, result: 32 }, 'easy', 'direct', rng);
  assert.equal(pow.operation, 'pow');
  assert.equal(pow.text, '2⁵');
  assert.equal(pow.answer, 32);
  const log = toQuestion({ kind: 'log', a: 8, b: 2, result: 3 }, 'easy', 'direct', rng);
  assert.equal(log.operation, 'log');
  assert.equal(log.text, 'log₂ 8');
  assert.equal(log.answer, 3);
});

test('formato hidden: text via renderEquation, answer = eq[hide]', () => {
  const rng = createRng(21);
  const eqs = [];
  for (let i = 0; i < 300; i++) eqs.push(generateEquation('mixed', 'hard', rng));
  const slots = new Set();
  for (const eq of eqs) {
    const q = toQuestion(eq, 'hard', 'hidden', rng);
    assert.equal(q.format, 'hidden');
    assert.ok(['a', 'b'].includes(q.hidden), `slot inválido: ${q.hidden}`);
    slots.add(`${eq.kind}:${q.hidden}`);
    assert.equal(q.text, renderEquation(eq, { hide: q.hidden }));
    assert.equal(q.answer, eq[q.hidden]);
    assert.equal(q.id, `hidden:${q.text}`);
    assert.equal(q.tolerance, 0);
    if (['square', 'cube', 'sqrt', 'cbrt'].includes(eq.kind)) {
      assert.equal(q.hidden, 'a', eq.kind);
    }
    if (eq.kind === 'power' && q.hidden === 'b') {
      assert.ok(q.text.endsWith('(x = ?)'));
    }
  }
  // ambos os slots aparecem para operações binárias
  assert.ok(slots.has('add:a') && slots.has('add:b'));
  assert.ok(slots.has('power:a') && slots.has('power:b'));
});

test('formato hidden: texto esconde exatamente o slot escolhido', () => {
  const rng = createRng(5);
  const q = toQuestion({ kind: 'add', a: 7, b: 5, result: 12 }, 'easy', 'hidden', rng);
  if (q.hidden === 'a') assert.equal(q.text, '? + 5 = 12');
  else assert.equal(q.text, '7 + ? = 12');
  assert.equal(q.answer, q.hidden === 'a' ? 7 : 5);
});

test('formato truefalse: resposta, claimed e distrator válidos', () => {
  const rng = createRng(33);
  let trues = 0;
  let falses = 0;
  for (let i = 0; i < 1000; i++) {
    const eq = generateEquation(CONCRETE[i % CONCRETE.length], DIFF_IDS[i % 3], rng);
    const q = toQuestion(eq, DIFF_IDS[i % 3], 'truefalse', rng);
    assert.equal(q.format, 'truefalse');
    assert.ok(q.answer === 0 || q.answer === 1);
    assert.equal(q.text, renderEquation(eq, { claimed: q.claimed }));
    assert.equal(q.id, `truefalse:${q.text}`);
    assert.equal(typeof q.claimed, 'number');
    if (q.answer === 1) {
      trues++;
      assert.equal(q.claimed, eq.result);
    } else {
      falses++;
      assert.notEqual(q.claimed, eq.result, `distrator igual ao resultado: ${JSON.stringify(eq)}`);
      if (eq.result >= 0) {
        assert.ok(q.claimed >= 0, `distrator negativo: ${JSON.stringify(eq)} → ${q.claimed}`);
      }
    }
  }
  assert.ok(trues > 350 && falses > 350, `verdadeiros ${trues}, falsos ${falses}`);
});

test('formato truefalse: distrator nunca negativo com result ≥ 0 (casos de borda)', () => {
  const rng = createRng(77);
  const edge = [
    { kind: 'add', a: 2, b: 2, result: 4 },
    { kind: 'sub', a: 5, b: 5, result: 0 },
    { kind: 'log', a: 1, b: 2, result: 0 },
    { kind: 'sqrt', a: 4, result: 2 },
    { kind: 'cbrt', a: 8, result: 2 },
    { kind: 'square', a: 2, result: 4 },
  ];
  for (let i = 0; i < 300; i++) {
    for (const eq of edge) {
      const q = toQuestion(eq, 'easy', 'truefalse', rng);
      if (q.answer === 0) {
        assert.notEqual(q.claimed, eq.result);
        if (eq.result >= 0) assert.ok(q.claimed >= 0, JSON.stringify({ eq, claimed: q.claimed }));
      }
    }
  }
});

test('makeQuestion retorna questão da operação pedida com dificuldade e formato', () => {
  const rng = createRng(9);
  const q = makeQuestion('div', 'hard', rng, 'direct');
  assert.equal(q.operation, 'div');
  assert.equal(q.difficulty, 'hard');
  assert.equal(q.format, 'direct');
  assert.equal(q.tolerance, 0);
});

test('makeQuestion evita repetir o id anterior (encadeado)', () => {
  const rng = createRng(123);
  let prev = null;
  for (let i = 0; i < 300; i++) {
    const q = makeQuestion('add', 'easy', rng, 'direct', prev ? prev.id : null);
    if (prev) assert.notEqual(q.id, prev.id);
    prev = q;
  }
});

test('makeQuestion com previousId também vale para formatos hidden e truefalse', () => {
  const rng = createRng(5);
  for (const format of ['hidden', 'truefalse']) {
    let prev = null;
    for (let i = 0; i < 200; i++) {
      const q = makeQuestion('mul', 'easy', rng, format, prev ? prev.id : null);
      if (prev) assert.notEqual(q.id, prev.id);
      prev = q;
    }
  }
});

test('makeQuestion com `used` não repete conta na mesma partida', () => {
  for (const format of ['direct', 'hidden', 'truefalse']) {
    const rng = createRng(31);
    const used = new Set();
    const seen = new Set();
    let prev = null;
    for (let i = 0; i < 40; i++) {
      prev = makeQuestion('mul', 'easy', rng, format, prev?.id, used);
      const { a, b } = prev.eq;
      seen.add([a, b].sort((x, y) => x - y).join('x'));
    }
    assert.equal(seen.size, 40);
  }
});

test('makeQuestion com `used` recomeça o ciclo quando as contas acabam', () => {
  const rng = createRng(4);
  const used = new Set();
  let prev = null;
  for (let i = 0; i < 100; i++) {
    const q = makeQuestion('log', 'easy', rng, 'direct', prev?.id, used);
    if (prev) assert.notEqual(q.id, prev.id);
    prev = q;
  }
});

test('makeQuestion mixed cobre as 6 operações e nunca devolve "mixed"', () => {
  const rng = createRng(2026);
  const seen = new Set();
  for (let i = 0; i < 600; i++) {
    const q = makeQuestion('mixed', 'medium', rng, 'direct', null);
    assert.notEqual(q.operation, 'mixed');
    seen.add(q.operation);
  }
  assert.deepEqual([...seen].sort(), [...CONCRETE].sort());
});

test('makeQuestion é determinística para a mesma semente', () => {
  const a = makeQuestion('mixed', 'hard', createRng(8), 'hidden', null);
  const b = makeQuestion('mixed', 'hard', createRng(8), 'hidden', null);
  assert.deepEqual(a, b);
});

test('checkAnswer aceita vírgula, espaços e negativos', () => {
  const pos = { answer: 12, tolerance: 0 };
  assert.equal(checkAnswer(pos, '12'), true);
  assert.equal(checkAnswer(pos, ' 12 '), true);
  assert.equal(checkAnswer(pos, '1 2'), true);
  assert.equal(checkAnswer(pos, '12,0'), true);
  assert.equal(checkAnswer(pos, '12.0'), true);
  assert.equal(checkAnswer(pos, '12\u202F'), true);
  assert.equal(checkAnswer(pos, '13'), false);
  assert.equal(checkAnswer(pos, '12,5'), false);

  const neg = { answer: -5, tolerance: 0 };
  assert.equal(checkAnswer(neg, '-5'), true);
  assert.equal(checkAnswer(neg, '−5'), true);
  assert.equal(checkAnswer(neg, ' - 5 '), true);
  assert.equal(checkAnswer(neg, '5'), false);
  assert.equal(checkAnswer(neg, '-6'), false);
});

test('checkAnswer rejeita entradas inválidas', () => {
  const q = { answer: 3, tolerance: 0 };
  for (const raw of ['', '-', '1.', 'abc', '3abc', '--3', null, undefined]) {
    assert.equal(checkAnswer(q, raw), false, `aceitou ${JSON.stringify(raw)}`);
  }
});

test('checkAnswer respeita tolerance quando > 0', () => {
  const q = { answer: 2, tolerance: 0.5 };
  assert.equal(checkAnswer(q, '2,4'), true);
  assert.equal(checkAnswer(q, '2,6'), false);
});

test('checkAnswer com questão real: resposta correta do formato truefalse (1/0)', () => {
  const rng = createRng(4);
  const eq = { kind: 'mul', a: 6, b: 7, result: 42 };
  let found = false;
  for (let i = 0; i < 50 && !found; i++) {
    const q = toQuestion(eq, 'easy', 'truefalse', rng);
    if (q.answer === 1) {
      found = true;
      assert.equal(checkAnswer(q, '1'), true);
      assert.equal(checkAnswer(q, '0'), false);
    }
  }
  assert.ok(found);
});
