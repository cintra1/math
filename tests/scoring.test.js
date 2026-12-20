import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DIFFICULTY_MULT, OPERATION_WEIGHT, WRONG_PENALTY_POINTS, TIME_PENALTY_MS,
  comboMultiplier, pointsFor, starsFor,
} from '../src/core/scoring.js';

test('constantes de pontuação', () => {
  assert.deepEqual(DIFFICULTY_MULT, { easy: 1, medium: 2, hard: 3 });
  assert.deepEqual(OPERATION_WEIGHT, { add: 1, sub: 1, mul: 1.5, div: 1.5, pow: 2, log: 2 });
  assert.equal(WRONG_PENALTY_POINTS, 5);
  assert.equal(TIME_PENALTY_MS, 5000);
});

test('comboMultiplier respeita o teto de 2x', () => {
  assert.equal(comboMultiplier(0), 1);
  assert.equal(comboMultiplier(4), 1);
  assert.equal(comboMultiplier(5), 1.25);
  assert.equal(comboMultiplier(10), 1.5);
  assert.equal(comboMultiplier(20), 2);
  assert.equal(comboMultiplier(100), 2);
});

test('pointsFor calcula pontos com combo', () => {
  const q = { operation: 'mul', difficulty: 'medium' };
  assert.equal(pointsFor(q, 0), 30);
  assert.equal(pointsFor(q, 10), 45);
  assert.equal(pointsFor(q, 100), 60);
  assert.equal(pointsFor({ operation: 'add', difficulty: 'easy' }, 0), 10);
  assert.equal(pointsFor({ operation: 'pow', difficulty: 'hard' }, 0), 60);
});

test('starsFor usa os limiares 0.9 / 0.7 / 0.5', () => {
  assert.equal(starsFor(0, 0), 0);
  assert.equal(starsFor(9, 10), 3);
  assert.equal(starsFor(7, 10), 2);
  assert.equal(starsFor(5, 10), 1);
  assert.equal(starsFor(4, 10), 0);
});
