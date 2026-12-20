import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng, seedFromString, randomSeed, todayKey } from '../src/core/rng.js';

function sequence(seed, n) {
  const rng = createRng(seed);
  return Array.from({ length: n }, () => rng.next());
}

test('mesma semente produz a mesma sequência', () => {
  assert.deepEqual(sequence(42, 50), sequence(42, 50));
});

test('sementes diferentes produzem sequências diferentes', () => {
  assert.notDeepEqual(sequence(1, 20), sequence(2, 20));
});

test('next() retorna floats em [0, 1)', () => {
  const rng = createRng(123);
  for (let i = 0; i < 10000; i++) {
    const v = rng.next();
    assert.ok(v >= 0 && v < 1, `valor fora da faixa: ${v}`);
  }
});

test('int(min, max) fica dentro da faixa inclusiva e cobre os extremos', () => {
  const rng = createRng(7);
  const seen = new Set();
  for (let i = 0; i < 5000; i++) {
    const v = rng.int(3, 8);
    assert.ok(Number.isInteger(v));
    assert.ok(v >= 3 && v <= 8);
    seen.add(v);
  }
  assert.deepEqual([...seen].sort((x, y) => x - y), [3, 4, 5, 6, 7, 8]);
});

test('int com min === max sempre retorna esse valor', () => {
  const rng = createRng(9);
  for (let i = 0; i < 100; i++) assert.equal(rng.int(5, 5), 5);
});

test('pick retorna um elemento do array', () => {
  const rng = createRng(11);
  const arr = ['a', 'b', 'c'];
  for (let i = 0; i < 200; i++) assert.ok(arr.includes(rng.pick(arr)));
});

test('shuffle devolve nova array com os mesmos elementos e não altera a original', () => {
  const rng = createRng(99);
  const original = [1, 2, 3, 4, 5, 6, 7, 8];
  const snapshot = original.slice();
  const shuffled = rng.shuffle(original);
  assert.notEqual(shuffled, original);
  assert.deepEqual(original, snapshot);
  assert.deepEqual([...shuffled].sort((x, y) => x - y), snapshot);
});

test('shuffle é determinístico com a mesma semente', () => {
  const a = createRng(5).shuffle([1, 2, 3, 4, 5, 6]);
  const b = createRng(5).shuffle([1, 2, 3, 4, 5, 6]);
  assert.deepEqual(a, b);
});

test('chance(0) é sempre false e chance(1) é sempre true', () => {
  const rng = createRng(3);
  for (let i = 0; i < 500; i++) {
    assert.equal(rng.chance(0), false);
    assert.equal(rng.chance(1), true);
  }
});

test('chance(0.5) é aproximadamente uniforme', () => {
  const rng = createRng(2024);
  let hits = 0;
  const n = 10000;
  for (let i = 0; i < n; i++) if (rng.chance(0.5)) hits++;
  assert.ok(hits > n * 0.45 && hits < n * 0.55, `hits=${hits}`);
});

test('seedFromString usa FNV-1a 32 bits', () => {
  assert.equal(seedFromString(''), 0x811c9dc5);
  assert.equal(seedFromString('a'), 0xe40c292c);
});

test('seedFromString é determinístico e retorna uint32', () => {
  const s = seedFromString('daily-2026-12-20');
  assert.equal(s, seedFromString('daily-2026-12-20'));
  assert.ok(Number.isInteger(s) && s >= 0 && s <= 0xffffffff);
  assert.notEqual(s, seedFromString('daily-2026-12-21'));
});

test('randomSeed retorna uint32 inteiro', () => {
  for (let i = 0; i < 100; i++) {
    const s = randomSeed();
    assert.ok(Number.isInteger(s) && s >= 0 && s <= 0xffffffff);
  }
});

test('todayKey formata YYYY-MM-DD no fuso local com zeros à esquerda', () => {
  assert.equal(todayKey(new Date(2026, 11, 20, 10, 30)), '2026-12-20');
  assert.equal(todayKey(new Date(2026, 0, 5, 0, 0)), '2026-01-05');
  assert.equal(todayKey(new Date(2026, 8, 9, 23, 59)), '2026-09-09');
});

test('todayKey sem argumento retorna formato válido', () => {
  assert.match(todayKey(), /^\d{4}-\d{2}-\d{2}$/);
});
