// Pontuação do jogo (módulo puro, sem DOM).

export const DIFFICULTY_MULT = { easy: 1, medium: 2, hard: 3 };
export const OPERATION_WEIGHT = { add: 1, sub: 1, mul: 1.5, div: 1.5, pow: 2, log: 2 };
export const WRONG_PENALTY_POINTS = 5;
export const TIME_PENALTY_MS = 5000;

export function comboMultiplier(streak) {
  return 1 + 0.25 * Math.min(4, Math.floor(streak / 5));
}

export function pointsFor(question, streak) {
  const diff = DIFFICULTY_MULT[question.difficulty] ?? 1;
  const weight = OPERATION_WEIGHT[question.operation] ?? 1;
  return Math.round(10 * diff * weight * comboMultiplier(streak));
}

export function starsFor(correct, total) {
  if (!total) return 0;
  const ratio = correct / total;
  if (ratio >= 0.9) return 3;
  if (ratio >= 0.7) return 2;
  if (ratio >= 0.5) return 1;
  return 0;
}
