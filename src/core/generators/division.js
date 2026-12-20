// Divisão exata: a ÷ b = result, com a = b · result. Faixas em plan.md. Módulo puro.

const RANGES = {
  easy: { b: [2, 10], r: [2, 10] },
  medium: { b: [2, 12], r: [11, 30] },
  hard: { b: [11, 25], r: [11, 60] },
};

export function generate(difficulty, rng) {
  const range = RANGES[difficulty];
  if (!range) throw new Error(`dificuldade desconhecida: ${difficulty}`);
  const b = rng.int(range.b[0], range.b[1]);
  const result = rng.int(range.r[0], range.r[1]);
  return { kind: 'div', a: b * result, b, result };
}
