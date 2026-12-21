import { test } from 'node:test';
import assert from 'node:assert/strict';
import { poseForResult, POSES } from '../src/ui/mascot.js';

test('poses do Fibo', () => {
  assert.deepEqual(POSES, ['idle', 'happy', 'sad', 'cheer']);
});

test('recorde → comemora', () => {
  assert.equal(poseForResult({ correct: 1, wrong: 9 }, { isNew: true }), 'cheer');
});

test('boa precisão → feliz; mais erros que acertos → triste', () => {
  assert.equal(poseForResult({ correct: 9, wrong: 1 }), 'happy');
  assert.equal(poseForResult({ correct: 8, wrong: 2 }), 'happy');
  assert.equal(poseForResult({ correct: 6, wrong: 4 }), 'idle');
  assert.equal(poseForResult({ correct: 3, wrong: 4 }), 'sad');
});

test('sem respostas → neutro', () => {
  assert.equal(poseForResult({ correct: 0, wrong: 0 }), 'idle');
  assert.equal(poseForResult(undefined), 'idle');
});
