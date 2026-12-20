// Logaritmos: log_b(a) = result (expoente). a = b^result. Faixas em plan.md. Módulo puro.

export function generate(difficulty, rng) {
  let base;
  let k;
  if (difficulty === 'easy') {
    base = rng.pick([2, 10]);
    k = base === 2 ? rng.int(1, 6) : rng.int(1, 4);
  } else if (difficulty === 'medium') {
    do {
      base = rng.pick([2, 3, 5, 10]);
      k = rng.int(0, 8);
    } while (base ** k > 100000);
  } else if (difficulty === 'hard') {
    do {
      base = rng.int(2, 10);
      k = rng.int(0, 16);
    } while (base ** k > 1000000);
  } else {
    throw new Error(`dificuldade desconhecida: ${difficulty}`);
  }
  return { kind: 'log', a: base ** k, b: base, result: k };
}
