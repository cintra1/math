import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryBackend, createStorage } from '../src/core/storage.js';
import { MAX_ENTRIES, leaderboardKey, createLeaderboard } from '../src/core/leaderboard.js';

const fresh = () => createLeaderboard(createStorage(createMemoryBackend()));

test('MAX_ENTRIES é 10', () => {
  assert.equal(MAX_ENTRIES, 10);
});

test('leaderboardKey monta chaves', () => {
  assert.equal(leaderboardKey('daily', 'mixed', 'medium', '2026-01-02'), 'daily:2026-01-02');
  assert.equal(leaderboardKey('sprint', 'add', 'easy', '2026-01-02'), 'sprint:add:easy');
});

test('add ordena por score (maior é melhor) e retorna posição 1-based', () => {
  const lb = fresh();
  assert.equal(lb.add('k', { name: 'A', value: 10, correct: 1 }, 'score'), 1);
  assert.equal(lb.add('k', { name: 'B', value: 30, correct: 3 }, 'score'), 1);
  assert.equal(lb.add('k', { name: 'C', value: 20, correct: 2 }, 'score'), 2);
  assert.deepEqual(lb.list('k').map((e) => e.name), ['B', 'C', 'A']);
});

test('add ordena por time (menor é melhor)', () => {
  const lb = fresh();
  assert.equal(lb.add('t', { name: 'A', value: 5000 }, 'time'), 1);
  assert.equal(lb.add('t', { name: 'B', value: 3000 }, 'time'), 1);
  assert.equal(lb.add('t', { name: 'C', value: 4000 }, 'time'), 2);
  assert.deepEqual(lb.list('t').map((e) => e.value), [3000, 4000, 5000]);
});

test('empate: entrada mais antiga fica na frente', () => {
  const lb = fresh();
  lb.add('k', { name: 'Antigo', value: 50 }, 'score');
  assert.equal(lb.add('k', { name: 'Novo', value: 50 }, 'score'), 2);
  assert.deepEqual(lb.list('k').map((e) => e.name), ['Antigo', 'Novo']);
});

test('nome: trim, vazio vira Jogador, máximo 16 caracteres', () => {
  const lb = fresh();
  lb.add('k', { name: '   ', value: 1 }, 'score');
  lb.add('k', { name: '  Ana  ', value: 2 }, 'score');
  lb.add('k', { name: 'x'.repeat(40), value: 3 }, 'score');
  const names = lb.list('k').map((e) => e.name);
  assert.equal(names[0], 'x'.repeat(16));
  assert.equal(names[1], 'Ana');
  assert.equal(names[2], 'Jogador');
});

test('lista limitada a 10 e qualifies usa comparação estrita com o 10º', () => {
  const lb = fresh();
  for (let i = 1; i <= 10; i++) lb.add('k', { name: 'P' + i, value: i * 10 }, 'score');
  assert.equal(lb.list('k').length, 10);
  // 10º tem valor 10
  assert.equal(lb.qualifies('k', 10, 'score'), false);
  assert.equal(lb.qualifies('k', 11, 'score'), true);
  assert.equal(lb.add('k', { name: 'Fraco', value: 10 }, 'score'), 0);
  assert.equal(lb.add('k', { name: 'Forte', value: 15 }, 'score'), 10);
  const list = lb.list('k');
  assert.equal(list.length, 10);
  assert.equal(list[9].name, 'Forte');
  assert.equal(list[8].value, 20);
  assert.equal(list.some((e) => e.name === 'P1'), false);
});

test('qualifies é true enquanto a lista tem menos de 10 entradas (tempo também)', () => {
  const lb = fresh();
  assert.equal(lb.qualifies('t', 999999, 'time'), true);
  lb.add('t', { name: 'A', value: 100 }, 'time');
  assert.equal(lb.qualifies('t', 100000, 'time'), true);
});

test('qualifies com rankBy time: menor que o 10º qualifica', () => {
  const lb = fresh();
  for (let i = 1; i <= 10; i++) lb.add('t', { name: 'P' + i, value: i * 1000 }, 'time');
  assert.equal(lb.qualifies('t', 10000, 'time'), false);
  assert.equal(lb.qualifies('t', 9999, 'time'), true);
  assert.equal(lb.add('t', { name: 'Lento', value: 20000 }, 'time'), 0);
});

test('add persiste em lb:<key> no storage', () => {
  const storage = createStorage(createMemoryBackend());
  const lb = createLeaderboard(storage);
  lb.add('k', { name: 'A', value: 1 }, 'score');
  assert.equal(storage.get('lb:k', null)[0].name, 'A');
});

test('personalBest e updatePersonalBest (score e time)', () => {
  const lb = fresh();
  assert.equal(lb.personalBest('k'), null);
  assert.deepEqual(lb.updatePersonalBest('k', 50, 'score'), { isNew: true, previous: null });
  assert.equal(lb.personalBest('k'), 50);
  assert.deepEqual(lb.updatePersonalBest('k', 40, 'score'), { isNew: false, previous: 50 });
  assert.deepEqual(lb.updatePersonalBest('k', 60, 'score'), { isNew: true, previous: 50 });
  assert.equal(lb.personalBest('k'), 60);

  lb.updatePersonalBest('t', 5000, 'time');
  assert.deepEqual(lb.updatePersonalBest('t', 6000, 'time'), { isNew: false, previous: 5000 });
  assert.deepEqual(lb.updatePersonalBest('t', 4000, 'time'), { isNew: true, previous: 5000 });
  assert.equal(lb.personalBest('t'), 4000);
});
