import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODES, getMode, createGame } from '../src/core/modes.js';
import { pointsFor } from '../src/core/scoring.js';

const wrongAnswer = (q) => String(q.answer + 1000);
const wrongTrueFalse = (q) => String(q.answer === 1 ? 0 : 1);

test('catálogo de modos: ids, ordem e campos principais', () => {
  assert.deepEqual(
    MODES.map((m) => m.id),
    ['sprint', 'survival', 'timeattack', 'truefalse', 'hidden', 'daily', 'practice'],
  );
  for (const m of MODES) {
    assert.ok(m.name && m.description && m.icon, `${m.id} sem nome/descrição/ícone`);
  }
  assert.equal(getMode('sprint').durationMs, 60000);
  assert.equal(getMode('sprint').onWrong, 'stay');
  assert.equal(getMode('survival').lives, 3);
  assert.deepEqual(getMode('survival').perQuestion, { startMs: 10000, factor: 0.9, every: 5, minMs: 2500 });
  assert.equal(getMode('timeattack').questionLimit, 20);
  assert.equal(getMode('truefalse').wrongPoints, 5);
  assert.equal(getMode('daily').daily, true);
  assert.equal(getMode('practice').ranked, false);
  assert.equal(getMode('inexistente'), null);
});

test('sprint termina em 60 s e erro mantém a mesma questão', () => {
  const game = createGame({ modeId: 'sprint', operation: 'add', difficulty: 'easy', seed: 1, now: 0 });
  const q = game.question;
  const r = game.submit(wrongAnswer(q), 1000);
  assert.equal(r.correct, false);
  assert.equal(r.finished, false);
  assert.equal(game.question, q, 'erro no sprint não troca a questão');
  assert.equal(game.state(1000).wrong, 1);

  const t = game.tick(59999);
  assert.equal(t.finished, false);
  const end = game.tick(60000);
  assert.equal(end.finished, true);
  assert.equal(game.state(60000).status, 'finished');
  assert.equal(game.result().elapsedMs, 60000);
});

test('sprint: pular avança e conta como erro', () => {
  const game = createGame({ modeId: 'sprint', operation: 'add', difficulty: 'easy', seed: 2, now: 0 });
  const before = game.question.id;
  const r = game.skip(500);
  assert.equal(r.correct, false);
  assert.notEqual(game.question.id, before);
  const s = game.state(500);
  assert.equal(s.wrong, 1);
  assert.equal(s.answered, 1);
  assert.equal(game.result().history[0].given, '');
});

test('survival perde vidas no erro e no timeout por questão, acelera após 5 acertos', () => {
  const game = createGame({ modeId: 'survival', operation: 'add', difficulty: 'easy', seed: 3, now: 0 });
  assert.equal(game.state(0).lives, 3);
  game.submit(wrongAnswer(game.question), 1000);
  assert.equal(game.state(1000).lives, 2);

  // tempo inicial por questão: 10 000 ms, a partir do início da questão atual (t=1000)
  assert.equal(game.state(1000).questionTimeLeftMs, 10000);
  const tk = game.tick(11000);
  assert.equal(tk.questionTimedOut, true);
  assert.equal(tk.finished, false);
  assert.equal(game.state(11000).lives, 1);
  assert.equal(game.result().history.at(-1).given, '⏱');

  // 5 acertos: limite passa a 9 000 ms
  let t = 11000;
  for (let i = 0; i < 5; i++) {
    t += 1000;
    assert.equal(game.submit(String(game.question.answer), t).correct, true);
  }
  assert.equal(game.state(t).questionTimeLeftMs, 9000);
  assert.equal(game.tick(t + 8999).questionTimedOut, false);
  assert.equal(game.tick(t + 9000).questionTimedOut, true);
  assert.equal(game.state(t + 9000).lives, 0);
  assert.equal(game.state(t + 9000).status, 'finished');
});

test('survival termina ao zerar as vidas por erros', () => {
  const game = createGame({ modeId: 'survival', operation: 'mul', difficulty: 'easy', seed: 4, now: 0 });
  game.submit(wrongAnswer(game.question), 100);
  game.submit(wrongAnswer(game.question), 200);
  const r = game.submit(wrongAnswer(game.question), 300);
  assert.equal(r.finished, true);
  assert.equal(game.state(300).lives, 0);
  assert.equal(game.result().completed, true);
});

test('contra-relógio: termina após 20 respostas com penalidade de 5 s por erro', () => {
  const game = createGame({ modeId: 'timeattack', operation: 'add', difficulty: 'easy', seed: 5, now: 0 });
  let t = 0;
  let finished = false;
  for (let i = 0; i < 20; i++) {
    t += 1000;
    const q = game.question;
    const r = game.submit(i === 0 || i === 5 ? wrongAnswer(q) : String(q.answer), t);
    finished = r.finished;
    if (i < 19) assert.equal(finished, false);
  }
  assert.equal(finished, true);
  const res = game.result();
  assert.equal(res.completed, true);
  assert.equal(res.wrong, 2);
  assert.equal(res.elapsedMs, 20000);
  assert.equal(res.totalTimeMs, 20000 + 5000 * 2);
  assert.equal(res.rankBy, 'time');
  assert.equal(res.rankValue, res.totalTimeMs);
  assert.equal(res.qualifiesForRanking, true);
});

test('verdadeiro ou falso: erro subtrai 5 pontos e nunca fica negativo', () => {
  const game = createGame({ modeId: 'truefalse', operation: 'add', difficulty: 'easy', seed: 6, now: 0 });
  game.submit(wrongTrueFalse(game.question), 1000);
  assert.equal(game.state(1000).score, 0, 'erro com pontuação 0 não fica negativo');

  const ok = game.submit(String(game.question.answer), 2000);
  assert.equal(ok.correct, true);
  const scoreAfterOk = game.state(2000).score;
  assert.ok(scoreAfterOk > 5);
  game.submit(wrongTrueFalse(game.question), 3000);
  assert.equal(game.state(3000).score, scoreAfterOk - 5);

  for (let i = 0; i < 10; i++) game.submit(wrongTrueFalse(game.question), 4000 + i);
  assert.equal(game.state(5000).score, 0);
  assert.ok(game.state(5000).score >= 0);
});

test('número oculto gera questões com um campo oculto', () => {
  const game = createGame({ modeId: 'hidden', operation: 'mul', difficulty: 'medium', seed: 7, now: 0 });
  assert.equal(getMode('hidden').canSkip, true);
  for (let i = 0; i < 30; i++) {
    const q = game.question;
    assert.equal(q.format, 'hidden');
    assert.ok(['a', 'b'].includes(q.hidden));
    assert.ok(q.text.includes('?'));
    assert.equal(typeof q.answer, 'number');
    game.skip(i);
  }
});

test('desafio diário: mesma sequência para a mesma data, independente das respostas', () => {
  const dateKey = '2026-12-20';
  const a = createGame({ modeId: 'daily', seed: 1, now: 0, dateKey, operation: 'add', difficulty: 'easy' });
  const b = createGame({ modeId: 'daily', seed: 999, now: 0, dateKey, operation: 'div', difficulty: 'hard' });
  assert.equal(a.operation, 'mixed');
  assert.equal(a.difficulty, 'medium');
  assert.equal(b.operation, 'mixed');
  assert.equal(b.difficulty, 'medium');

  const textsA = [];
  const textsB = [];
  let t = 0;
  for (let i = 0; i < 15; i++) {
    textsA.push(a.question.text);
    t += 1000;
    a.submit(String(a.question.answer), t);
  }
  for (let i = 0; i < 15; i++) {
    textsB.push(b.question.text);
    t += 1000;
    b.submit(wrongAnswer(b.question), t);
  }
  assert.equal(textsA.length, 15);
  assert.deepEqual(textsA, textsB);
  assert.equal(a.state(t).status, 'finished');
  assert.equal(b.state(t).status, 'finished');

  const other = createGame({ modeId: 'daily', now: 0, dateKey: '2026-12-21' });
  const textsC = [other.question.text];
  for (let i = 1; i < 15; i++) {
    other.submit(String(other.question.answer), i);
    textsC.push(other.question.text);
  }
  assert.notDeepEqual(textsA, textsC);
});

test('treino não é ranqueado', () => {
  const game = createGame({ modeId: 'practice', operation: 'add', difficulty: 'easy', seed: 8, now: 0 });
  for (let i = 0; i < 5; i++) game.submit(String(game.question.answer), (i + 1) * 1000);
  const res = game.result();
  assert.ok(res.score > 0);
  assert.equal(res.qualifiesForRanking, false);
  assert.equal(getMode('practice').showSolution, true);
});

test('result.mistakes deduplica por texto e registra o que foi dado', () => {
  const game = createGame({ modeId: 'sprint', operation: 'add', difficulty: 'easy', seed: 9, now: 0 });
  const q1 = game.question;
  game.submit(wrongAnswer(q1), 1000);
  game.submit(wrongAnswer(q1), 2000);
  assert.equal(game.submit(String(q1.answer), 3000).correct, true);
  const q2 = game.question;
  game.skip(4000);
  const res = game.result();
  assert.equal(res.mistakes.length, 2, 'erros repetidos da mesma questão viram uma entrada');
  assert.deepEqual(res.mistakes[0], { text: q1.text, answer: q1.answer, given: wrongAnswer(q1) });
  assert.deepEqual(res.mistakes[1], { text: q2.text, answer: q2.answer, given: '' });
});

test('submit após o fim é ignorado', () => {
  const game = createGame({ modeId: 'sprint', operation: 'add', difficulty: 'easy', seed: 10, now: 0 });
  game.submit(String(game.question.answer), 1000);
  game.finish(2000);
  const expected = game.question.answer;
  const r = game.submit(String(expected), 2500);
  assert.deepEqual(r, { correct: false, points: 0, expected, finished: true });
  assert.equal(game.state(2500).correct, 1);
});

test('submit após o tempo esgotado finaliza e é ignorado', () => {
  const game = createGame({ modeId: 'sprint', operation: 'add', difficulty: 'easy', seed: 11, now: 0 });
  const expected = game.question.answer;
  const r = game.submit(String(expected), 60000);
  assert.equal(r.correct, false);
  assert.equal(r.finished, true);
  assert.equal(game.state(60000).correct, 0);
});

test('pontuação usa o streak anterior à resposta', () => {
  const game = createGame({ modeId: 'sprint', operation: 'add', difficulty: 'easy', seed: 12, now: 0 });
  for (let i = 0; i < 6; i++) {
    const q = game.question;
    const r = game.submit(String(q.answer), (i + 1) * 100);
    assert.equal(r.points, pointsFor(q, i));
  }
  // streak 5 antes da 6ª resposta: 10 × 1 × 1 × 1.25 = 12.5 → 13
  assert.equal(game.result().bestStreak, 6);
  assert.equal(game.state(600).score, 10 * 6 + 3);
});
