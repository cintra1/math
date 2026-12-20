// Progresso do jogador: nome, estrelas das lições e estatísticas por operação. Módulo puro, sem DOM.

const MAX_NAME = 16;
const MIN_ANSWERS_FOR_WEAKEST = 10;

export function createProgress(storage) {
  function getPlayerName() {
    const name = storage.get('player', '');
    return typeof name === 'string' ? name : '';
  }

  function setPlayerName(name) {
    storage.set('player', String(name ?? '').trim().slice(0, MAX_NAME));
  }

  function getAllLessonStars() {
    const stars = storage.get('stars', {});
    return stars && typeof stars === 'object' && !Array.isArray(stars) ? { ...stars } : {};
  }

  function getLessonStars(id) {
    const value = getAllLessonStars()[id];
    return typeof value === 'number' ? value : 0;
  }

  function setLessonStars(id, stars) {
    const clamped = Math.max(0, Math.min(3, Math.round(Number(stars) || 0)));
    const best = Math.max(getLessonStars(id), clamped);
    storage.set('stars', { ...getAllLessonStars(), [id]: best });
  }

  function getStats() {
    const stats = storage.get('stats', {});
    return stats && typeof stats === 'object' && !Array.isArray(stats) ? { ...stats } : {};
  }

  function recordAnswer(operation, correct, timeMs) {
    const stats = getStats();
    const current = stats[operation] ?? { answered: 0, correct: 0, totalMs: 0 };
    stats[operation] = {
      answered: current.answered + 1,
      correct: current.correct + (correct ? 1 : 0),
      totalMs: current.totalMs + (Number(timeMs) || 0),
    };
    storage.set('stats', stats);
  }

  function getWeakestOperation() {
    let weakest = null;
    let weakestAccuracy = Infinity;
    let weakestAvg = -Infinity;
    const stats = getStats();
    for (const [op, s] of Object.entries(stats)) {
      if (!s || s.answered < MIN_ANSWERS_FOR_WEAKEST) continue;
      const accuracy = s.correct / s.answered;
      const avg = s.totalMs / s.answered;
      if (
        accuracy < weakestAccuracy ||
        (accuracy === weakestAccuracy && avg > weakestAvg)
      ) {
        weakest = op;
        weakestAccuracy = accuracy;
        weakestAvg = avg;
      }
    }
    return weakest;
  }

  function reset() {
    storage.remove('stats');
    storage.remove('stars');
  }

  return {
    getPlayerName,
    setPlayerName,
    getLessonStars,
    setLessonStars,
    getAllLessonStars,
    recordAnswer,
    getStats,
    getWeakestOperation,
    reset,
  };
}
