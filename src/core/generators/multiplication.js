// Multiplicação: a × b = result. Faixas em plan.md. Módulo puro. Nenhum operando zero.

export function generate(difficulty, rng) {
  let a;
  let b;
  if (difficulty === 'easy') {
    a = rng.int(2, 10);
    b = rng.int(2, 10);
  } else if (difficulty === 'medium') {
    if (rng.chance(0.5)) {
      a = rng.int(11, 99);
      b = rng.int(2, 9);
    } else {
      a = rng.int(11, 19);
      b = rng.int(11, 19);
    }
  } else if (difficulty === 'hard') {
    if (rng.chance(0.3)) {
      a = rng.int(101, 999);
      b = rng.int(2, 9);
    } else {
      a = rng.int(12, 99);
      b = rng.int(12, 99);
    }
  } else {
    throw new Error(`dificuldade desconhecida: ${difficulty}`);
  }
  return { kind: 'mul', a, b, result: a * b };
}
