// Soma: a + b = result. Faixas em plan.md ("Faixas de dificuldade"). Módulo puro.

const RANGES = {
  easy: { a: [2, 20], b: [2, 20] },
  medium: { a: [10, 99], b: [10, 99] },
  hard: { a: [100, 999], b: [10, 999] },
};

export function generate(difficulty, rng) {
  const r = RANGES[difficulty];
  if (!r) throw new Error(`dificuldade desconhecida: ${difficulty}`);
  const a = rng.int(r.a[0], r.a[1]);
  const b = rng.int(r.b[0], r.b[1]);
  return { kind: 'add', a, b, result: a + b };
}
