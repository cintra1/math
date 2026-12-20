import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryBackend, createStorage } from '../src/core/storage.js';
import { createProgress } from '../src/core/progress.js';

const fresh = () => createProgress(createStorage(createMemoryBackend()));

test('nome do jogador: trim e máximo 16', () => {
  const p = fresh();
  assert.equal(p.getPlayerName(), '');
  p.setPlayerName('  Maria  ');
  assert.equal(p.getPlayerName(), 'Maria');
  p.setPlayerName('y'.repeat(30));
  assert.equal(p.getPlayerName(), 'y'.repeat(16));
});

test('estrelas das lições guardam o maior valor', () => {
  const p = fresh();
  assert.equal(p.getLessonStars('l1'), 0);
  p.setLessonStars('l1', 2);
  p.setLessonStars('l1', 1);
  assert.equal(p.getLessonStars('l1'), 2);
  p.setLessonStars('l1', 3);
  p.setLessonStars('l2', 1);
  assert.deepEqual(p.getAllLessonStars(), { l1: 3, l2: 1 });
});

test('recordAnswer acumula stats por operação', () => {
  const p = fresh();
  p.recordAnswer('add', true, 1000);
  p.recordAnswer('add', false, 3000);
  p.recordAnswer('mul', true, 500);
  assert.deepEqual(p.getStats(), {
    add: { answered: 2, correct: 1, totalMs: 4000 },
    mul: { answered: 1, correct: 1, totalMs: 500 },
  });
});

test('getWeakestOperation exige ao menos 10 respostas', () => {
  const p = fresh();
  for (let i = 0; i < 9; i++) p.recordAnswer('div', false, 1000);
  assert.equal(p.getWeakestOperation(), null);
  p.recordAnswer('div', false, 1000);
  assert.equal(p.getWeakestOperation(), 'div');
});

test('getWeakestOperation escolhe menor precisão e desempata por maior tempo médio', () => {
  const p = fresh();
  for (let i = 0; i < 10; i++) p.recordAnswer('add', i < 8, 1000); // 80%
  for (let i = 0; i < 10; i++) p.recordAnswer('sub', i < 5, 1000); // 50%
  for (let i = 0; i < 10; i++) p.recordAnswer('pow', i < 5, 2000); // 50%, mais lento
  assert.equal(p.getWeakestOperation(), 'pow');

  const q = fresh();
  for (let i = 0; i < 10; i++) q.recordAnswer('log', i < 5, 1000);
  for (let i = 0; i < 10; i++) q.recordAnswer('mul', i < 5, 4000);
  assert.equal(q.getWeakestOperation(), 'mul');
});

test('reset apaga stats e stars, mantém o nome', () => {
  const p = fresh();
  p.setPlayerName('Ana');
  p.recordAnswer('add', true, 100);
  p.setLessonStars('l1', 3);
  p.reset();
  assert.deepEqual(p.getStats(), {});
  assert.deepEqual(p.getAllLessonStars(), {});
  assert.equal(p.getPlayerName(), 'Ana');
});
