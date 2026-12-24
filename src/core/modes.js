// Modos de jogo e motor de partida (puro, sem DOM). Todo tempo vem dos argumentos `now`.

import { makeQuestion, checkAnswer } from './questions.js';
import { createRng, seedFromString, randomSeed, todayKey } from './rng.js';
import { pointsFor, WRONG_PENALTY_POINTS, TIME_PENALTY_MS } from './scoring.js';

const BASE = {
  durationMs: null,
  questionLimit: null,
  lives: null,
  format: 'direct',
  onWrong: 'next',
  canSkip: false,
  penaltyMs: 0,
  wrongPoints: 0,
  perQuestion: null,
  rankBy: 'score',
  ranked: true,
  fixedOperation: null,
  fixedDifficulty: null,
  daily: false,
  showSolution: false,
};

const DEFINITIONS = [
  {
    ...BASE,
    id: 'sprint',
    name: 'Sprint',
    description: 'Responda o máximo de contas em 60 segundos; um erro não tira você da questão.',
    icon: '⚡',
    durationMs: 60000,
    onWrong: 'stay',
    canSkip: true,
  },
  {
    ...BASE,
    id: 'survival',
    name: 'Sobrevivência',
    description: 'Você tem 3 vidas e o tempo por questão diminui a cada 5 acertos.',
    icon: '❤️',
    lives: 3,
    perQuestion: { startMs: 10000, factor: 0.9, every: 5, minMs: 2500 },
  },
  {
    ...BASE,
    id: 'timeattack',
    name: 'Contra-Relógio',
    description: 'Resolva 20 contas o mais rápido possível; cada erro custa 5 segundos.',
    icon: '⏱️',
    questionLimit: 20,
    penaltyMs: TIME_PENALTY_MS,
    rankBy: 'time',
  },
  {
    ...BASE,
    id: 'truefalse',
    name: 'Verdadeiro ou Falso',
    description: 'Diga em 60 segundos se a igualdade mostrada está certa; cada erro tira 5 pontos.',
    icon: '⚖️',
    durationMs: 60000,
    format: 'truefalse',
    wrongPoints: WRONG_PENALTY_POINTS,
  },
  {
    ...BASE,
    id: 'hidden',
    name: 'Número Oculto',
    description: 'Descubra o número que falta na equação em 60 segundos.',
    icon: '🕵️',
    durationMs: 60000,
    format: 'hidden',
    onWrong: 'stay',
    canSkip: true,
  },
  {
    ...BASE,
    id: 'daily',
    name: 'Desafio Diário',
    description: 'As mesmas 15 contas para todos no dia, ranqueadas pelo menor tempo.',
    icon: '📅',
    questionLimit: 15,
    penaltyMs: TIME_PENALTY_MS,
    rankBy: 'time',
    fixedOperation: 'mixed',
    fixedDifficulty: 'medium',
    daily: true,
  },
  {
    ...BASE,
    id: 'practice',
    name: 'Treino',
    description: 'Treine sem pressa e veja a solução da conta sempre que errar.',
    icon: '📘',
    ranked: false,
    showSolution: true,
  },
];

export const MODES = Object.freeze(DEFINITIONS.map((m) => Object.freeze(m)));

export function getMode(id) {
  return MODES.find((m) => m.id === id) ?? null;
}

export function createGame({
  modeId,
  operation,
  difficulty,
  seed,
  now = Date.now(),
  dateKey = todayKey(),
} = {}) {
  const mode = getMode(modeId);
  if (!mode) throw new Error(`modo desconhecido: ${modeId}`);

  const op = mode.fixedOperation ?? operation ?? 'mixed';
  const diff = mode.fixedDifficulty ?? difficulty ?? 'medium';
  const rng = createRng(mode.daily ? seedFromString('daily-' + dateKey) : (seed ?? randomSeed()));

  const startedAt = now;
  let question = null;
  let questionStartedAt = now;
  let finished = false;
  let endedAt = null;
  let lastNow = now;

  let score = 0;
  let correct = 0;
  let wrong = 0;
  let skips = 0;
  let streak = 0;
  let bestStreak = 0;
  let lives = mode.lives;
  let penalty = 0;
  const history = [];
  const used = new Set(); // contas já mostradas nesta partida

  function newQuestion(previousId) {
    question = makeQuestion(op, diff, rng, mode.format, previousId, used);
  }
  newQuestion(null);

  const answered = () => (mode.onWrong === 'next' ? correct + wrong : correct + skips);

  const timeUp = (t) => mode.durationMs != null && t - startedAt >= mode.durationMs;

  function questionLimitMs() {
    const pq = mode.perQuestion;
    if (!pq) return null;
    return Math.max(pq.minMs, pq.startMs * pq.factor ** Math.floor(correct / pq.every));
  }

  const questionExpired = (t) => {
    const limit = questionLimitMs();
    return limit !== null && t - questionStartedAt >= limit;
  };

  function elapsedAt(t) {
    let e = Math.max(0, t - startedAt);
    if (mode.durationMs != null) e = Math.min(e, mode.durationMs);
    return e;
  }

  function finishGame(t) {
    if (finished) return;
    finished = true;
    endedAt = t;
  }

  // Após uma resposta: termina se vidas acabaram ou limite atingido; senão avança se pedido.
  function afterAnswer(t, advanceNow) {
    if (mode.lives != null && lives <= 0) finishGame(t);
    else if (mode.questionLimit != null && answered() >= mode.questionLimit) finishGame(t);
    else if (advanceNow) {
      questionStartedAt = t;
      newQuestion(question.id);
    }
  }

  // Registra um erro (ou pulo, given '') e devolve a variação de pontuação.
  function registerError(t, given, timeMs, advanceNow) {
    const before = score;
    history.push({
      text: question.text,
      operation: question.operation,
      answer: question.answer,
      given,
      correct: false,
      timeMs,
    });
    wrong++;
    streak = 0;
    score = Math.max(0, score - mode.wrongPoints);
    penalty += mode.penaltyMs;
    if (mode.lives != null) lives--;
    afterAnswer(t, advanceNow);
    return score - before;
  }

  const ignored = (expected) => ({ correct: false, points: 0, expected, finished });

  // Trata pré-condições comuns (tempo total / tempo da questão). Retorna true se consumiu a ação.
  function preempt(t) {
    if (timeUp(t)) {
      finishGame(t);
      return true;
    }
    if (questionExpired(t)) {
      registerError(t, '⏱', t - questionStartedAt, true);
      return true;
    }
    return false;
  }

  const game = {
    mode,
    operation: op,
    difficulty: diff,
    dateKey,

    get question() {
      return question;
    },

    submit(raw, t) {
      lastNow = t;
      const expected = question.answer;
      if (finished) return ignored(expected);
      if (preempt(t)) return ignored(expected);

      const q = question;
      const timeMs = t - questionStartedAt;
      if (checkAnswer(q, raw)) {
        const points = pointsFor(q, streak);
        score += points;
        streak++;
        bestStreak = Math.max(bestStreak, streak);
        correct++;
        history.push({ text: q.text, operation: q.operation, answer: q.answer, given: String(raw), correct: true, timeMs });
        afterAnswer(t, true);
        return { correct: true, points, expected, finished };
      }

      const points = registerError(t, String(raw ?? ''), timeMs, mode.onWrong === 'next');
      return { correct: false, points, expected, finished };
    },

    skip(t) {
      lastNow = t;
      const expected = question.answer;
      if (finished || !mode.canSkip) return ignored(expected);
      if (preempt(t)) return ignored(expected);

      skips++;
      const points = registerError(t, '', t - questionStartedAt, true);
      return { correct: false, points, expected, finished };
    },

    tick(t) {
      lastNow = t;
      if (finished) return { finished: true, questionTimedOut: false };
      if (timeUp(t)) {
        finishGame(t);
        return { finished: true, questionTimedOut: false };
      }
      if (questionExpired(t)) {
        registerError(t, '⏱', t - questionStartedAt, true);
        return { finished, questionTimedOut: true };
      }
      return { finished: false, questionTimedOut: false };
    },

    finish(t) {
      lastNow = t;
      finishGame(t);
    },

    state(t) {
      const at = finished ? endedAt : t;
      const elapsedMs = elapsedAt(at);
      const limit = questionLimitMs();
      return {
        status: finished ? 'finished' : 'running',
        score,
        correct,
        wrong,
        answered: answered(),
        streak,
        bestStreak,
        lives: mode.lives != null ? lives : null,
        questionIndex: Math.min(answered() + 1, mode.questionLimit ?? Infinity),
        questionLimit: mode.questionLimit,
        timeLeftMs: mode.durationMs != null ? Math.max(0, mode.durationMs - elapsedMs) : null,
        questionTimeLeftMs: limit !== null ? Math.max(0, limit - (at - questionStartedAt)) : null,
        elapsedMs,
        penaltyMs: penalty,
      };
    },

    result() {
      const at = finished ? endedAt : lastNow;
      const elapsedMs = elapsedAt(at);
      const totalTimeMs = elapsedMs + penalty;
      const completed = mode.questionLimit != null ? answered() >= mode.questionLimit : true;

      const seen = new Set();
      const mistakes = [];
      for (const h of history) {
        if (h.correct || seen.has(h.text)) continue;
        seen.add(h.text);
        mistakes.push({ text: h.text, answer: h.answer, given: h.given });
      }

      return {
        modeId: mode.id,
        operation: op,
        difficulty: diff,
        dateKey,
        score,
        correct,
        wrong,
        answered: answered(),
        elapsedMs,
        totalTimeMs,
        avgMs: elapsedMs / Math.max(1, correct),
        bestStreak,
        history: history.slice(),
        mistakes,
        rankBy: mode.rankBy,
        rankValue: mode.rankBy === 'time' ? totalTimeMs : score,
        completed,
        qualifiesForRanking: mode.ranked && (mode.rankBy === 'score' ? score > 0 : completed),
        finishedAt: new Date(at).toISOString(),
      };
    },
  };

  return game;
}
