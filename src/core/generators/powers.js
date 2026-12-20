// Potências e raízes: square, sqrt, cube, cbrt, power. Faixas em plan.md. Módulo puro.
// Em sqrt/cbrt, `a` é o radicando (a² ou a³ da raiz) e `result` é a raiz.

const KINDS = {
  easy: ['square', 'sqrt', 'power'],
  medium: ['square', 'sqrt', 'cube', 'cbrt', 'power'],
  hard: ['square', 'sqrt', 'cube', 'cbrt', 'power'],
};

// Difícil: a ∈ [26, 60] ∪ {65, 75, 85, 95}
const HARD_SQUARE_BASES = [
  ...Array.from({ length: 35 }, (_, i) => 26 + i),
  65, 75, 85, 95,
];

function squareBase(difficulty, rng) {
  if (difficulty === 'easy') return rng.int(2, 12);
  if (difficulty === 'medium') return rng.int(11, 25);
  return rng.pick(HARD_SQUARE_BASES);
}

function cubeBase(difficulty, rng) {
  if (difficulty === 'medium') return rng.int(2, 6);
  return rng.int(2, 12);
}

function powerOf(difficulty, rng) {
  if (difficulty === 'easy') {
    return { base: 2, exp: rng.int(1, 6) };
  }
  if (difficulty === 'medium') {
    let base;
    let exp;
    do {
      base = rng.pick([2, 3, 5, 10]);
      exp = rng.int(2, 13);
    } while (base ** exp > 10000);
    return { base, exp };
  }
  let base;
  let exp;
  do {
    base = rng.int(2, 9);
    exp = rng.int(2, 16);
  } while (base ** exp > 100000);
  return { base, exp };
}

export function generate(difficulty, rng) {
  const kinds = KINDS[difficulty];
  if (!kinds) throw new Error(`dificuldade desconhecida: ${difficulty}`);
  const kind = rng.pick(kinds);

  switch (kind) {
    case 'square': {
      const a = squareBase(difficulty, rng);
      return { kind, a, result: a * a };
    }
    case 'sqrt': {
      const root = squareBase(difficulty, rng);
      return { kind, a: root * root, result: root };
    }
    case 'cube': {
      const a = cubeBase(difficulty, rng);
      return { kind, a, result: a ** 3 };
    }
    case 'cbrt': {
      const root = cubeBase(difficulty, rng);
      return { kind, a: root ** 3, result: root };
    }
    default: {
      const { base, exp } = powerOf(difficulty, rng);
      return { kind: 'power', a: base, b: exp, result: base ** exp };
    }
  }
}
