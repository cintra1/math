import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shareText } from '../src/core/share.js';
import { getMode } from '../src/core/modes.js';

const URL_BASE = 'https://cintra1.github.io/math/';
const NBSP = '\u202F';
const labels = { operation: 'Multiplicação', difficulty: 'Médio' };

test('score: exemplo da spec (Sprint · Multiplicação · Médio)', () => {
  const mode = getMode('sprint');
  const result = { modeId: 'sprint', score: 540, correct: 18, wrong: 2, answered: 20 };
  assert.equal(
    shareText(result, mode, URL_BASE, labels),
    `Math Sprint ⚡ Sprint · Multiplicação · Médio — 540 pontos (18 acertos). Consegue bater? ${URL_BASE}`,
  );
});

test('time: Contra-Relógio mostra tempo total e acertos/respondidas', () => {
  const mode = getMode('timeattack');
  const result = { modeId: 'timeattack', score: 0, correct: 18, wrong: 2, answered: 20, totalTimeMs: 42300 };
  assert.equal(
    shareText(result, mode, URL_BASE, labels),
    `Math Sprint ⏱️ Contra-Relógio · Multiplicação · Médio — 42,3 s (18/20 acertos). Consegue bater? ${URL_BASE}`,
  );
});

test('daily: inclui data dd/mm/aaaa e tempo total', () => {
  const mode = getMode('daily');
  const result = { modeId: 'daily', dateKey: '2026-12-21', correct: 14, answered: 15, totalTimeMs: 61100 };
  assert.equal(
    shareText(result, mode, URL_BASE, { operation: 'Misto', difficulty: 'Médio' }),
    `Math Sprint 📅 Desafio Diário 21/12/2026 — 61,1 s (14/15 acertos). Consegue bater? ${URL_BASE}`,
  );
});

test('score: milhares com espaço fino (U+202F)', () => {
  const mode = getMode('survival');
  const result = { modeId: 'survival', score: 19236, correct: 300, answered: 310 };
  const text = shareText(result, mode, URL_BASE, { operation: 'Soma', difficulty: 'Difícil' });
  assert.ok(text.includes(`19${NBSP}236 pontos`), text);
});

test('tempo: arredonda para uma casa e usa vírgula', () => {
  const mode = getMode('timeattack');
  const result = { modeId: 'timeattack', correct: 20, answered: 20, totalTimeMs: 9999 };
  assert.ok(shareText(result, mode, URL_BASE, labels).includes('— 10,0 s (20/20 acertos)'));
});
