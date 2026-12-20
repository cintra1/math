// Subtração: a − b = result. Faixas em plan.md. Módulo puro.
// Fácil/Médio: resultado sempre ≥ 0. Difícil: resultado pode ser negativo.

export function generate(difficulty, rng) {
  let a;
  let b;
  if (difficulty === 'easy') {
    a = rng.int(5, 20);
    b = rng.int(1, a);
  } else if (difficulty === 'medium') {
    a = rng.int(20, 99);
    b = rng.int(10, a);
  } else if (difficulty === 'hard') {
    a = rng.int(100, 999);
    b = rng.int(10, 999);
  } else {
    throw new Error(`dificuldade desconhecida: ${difficulty}`);
  }
  return { kind: 'sub', a, b, result: a - b };
}
