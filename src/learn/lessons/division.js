import { formatNumber, renderExpression } from '../../core/format.js';

const DIVISORS = [2, 3, 4, 5, 6, 9, 10];
const CHOICES = [{ label: 'Sim', value: 1 }, { label: 'Não', value: 0 }];
const fmt = formatNumber;

// ---------- ÷ 5 = × 2 ÷ 10 ----------

function explainDiv5(a) {
  const doubled = a * 2;
  return [
    `${fmt(a)} × 2 = ${fmt(doubled)}`,
    `${fmt(doubled)} ÷ 10 = ${fmt(doubled / 10)}`,
    `Logo ${fmt(a)} ÷ 5 = ${fmt(a / 5)}`,
  ];
}

function practiceFromEq(eq, steps) {
  return { text: renderExpression(eq), answer: eq.result, tolerance: 0, steps, eq };
}

const div5 = {
  id: 'div-5',
  operation: 'div',
  title: 'Dividir por 5',
  summary: 'Dividir por 5 é multiplicar por 2 e dividir por 10, que é fácil de fazer de cabeça.',
  explanation: [
    'Dividir por 5 parece difícil, mas dividir por 10 é simples: basta tirar um zero do número.',
    'Como 5 é a metade de 10, dividir por 5 dá o mesmo resultado que multiplicar por 2 e depois dividir por 10.',
    'Assim, 745 ÷ 5 vira 745 × 2 = 1 490 e, em seguida, 1 490 ÷ 10 = 149.',
  ],
  examples: [745, 260].map((a) => ({
    problem: `${fmt(a)} ÷ 5`,
    steps: explainDiv5(a),
    answer: fmt(a / 5),
  })),
  generate(rng) {
    const a = 5 * rng.int(3, 199);
    const eq = { kind: 'div', a, b: 5, result: a / 5 };
    return practiceFromEq(eq, explainDiv5(a));
  },
  appliesTo(eq) {
    return eq?.kind === 'div' && eq.b === 5;
  },
  explain(eq) {
    return explainDiv5(eq.a);
  },
};

// ---------- Critérios de divisibilidade ----------

function digitSum(n) {
  return String(n).split('').reduce((s, d) => s + Number(d), 0);
}

function divisibilitySteps(n, d) {
  const ok = n % d === 0;
  const u = n % 10;
  const sum = digitSum(n);
  const digitsText = String(n).split('').join(' + ');
  let body;
  switch (d) {
    case 2:
      body = [
        `Último algarismo de ${fmt(n)}: ${u}`,
        `${u} é ${u % 2 === 0 ? 'par' : 'ímpar'}`,
      ];
      break;
    case 3:
      body = [
        `Some os algarismos: ${digitsText} = ${sum}`,
        `${sum} ${sum % 3 === 0 ? 'é' : 'não é'} múltiplo de 3`,
      ];
      break;
    case 4: {
      const last2 = n % 100;
      body = [
        `Os dois últimos algarismos formam ${last2}`,
        `${last2} ${last2 % 4 === 0 ? 'é' : 'não é'} múltiplo de 4`,
      ];
      break;
    }
    case 5:
      body = [
        `Último algarismo de ${fmt(n)}: ${u}`,
        u === 0 || u === 5 ? `${u} é 0 ou 5` : `${u} não é 0 nem 5`,
      ];
      break;
    case 6:
      body = [
        `Divisível por 2? Último algarismo ${u}: ${u % 2 === 0 ? 'sim' : 'não'}`,
        `Divisível por 3? Soma dos algarismos ${sum}: ${sum % 3 === 0 ? 'sim' : 'não'}`,
        `Precisa passar nos dois testes: ${ok ? 'passou' : 'não passou'}`,
      ];
      break;
    case 9:
      body = [
        `Some os algarismos: ${digitsText} = ${sum}`,
        `${sum} ${sum % 9 === 0 ? 'é' : 'não é'} múltiplo de 9`,
      ];
      break;
    case 10:
      body = [
        `Último algarismo de ${fmt(n)}: ${u}`,
        u === 0 ? 'Termina em 0' : `${u} não é 0`,
      ];
      break;
    default:
      throw new Error(`divisor não suportado: ${d}`);
  }
  return [...body, `Resposta: ${ok ? 'Sim' : 'Não'}`];
}

const divisibility = {
  id: 'div-divisibility',
  operation: 'div',
  title: 'Critérios de divisibilidade',
  summary: 'Descubra se um número é divisível por 2, 3, 4, 5, 6, 9 ou 10 sem fazer a divisão.',
  explanation: [
    'Um critério de divisibilidade é uma regra rápida que diz se um número é divisível por outro, sem precisar dividir.',
    'Por 2, 5 e 10 basta olhar o último algarismo: o número é par se termina em 0, 2, 4, 6 ou 8; é divisível por 5 se termina em 0 ou 5; por 10 se termina em 0.',
    'Por 3 e 9 some os algarismos: se a soma for múltiplo de 3 (ou de 9), o número também é.',
    'Por 4 veja os dois últimos algarismos; por 6 o número precisa ser divisível por 2 e por 3 ao mesmo tempo.',
  ],
  examples: [
    { n: 738, d: 9 },
    { n: 1236, d: 4 },
  ].map(({ n, d }) => ({
    problem: `${fmt(n)} é divisível por ${d}?`,
    steps: divisibilitySteps(n, d),
    answer: n % d === 0 ? 'Sim' : 'Não',
  })),
  generate(rng) {
    const divisor = rng.pick(DIVISORS);
    let n;
    if (rng.chance(0.5)) {
      const kMin = Math.ceil(100 / divisor);
      const kMax = Math.floor(9999 / divisor);
      n = divisor * rng.int(kMin, kMax);
    } else {
      do {
        n = rng.int(100, 9999);
      } while (n % divisor === 0);
    }
    const divisible = n % divisor === 0;
    return {
      text: `${fmt(n)} é divisível por ${divisor}?`,
      answer: divisible ? 1 : 0,
      tolerance: 0,
      steps: divisibilitySteps(n, divisor),
      eq: null,
      choices: CHOICES.map((c) => ({ ...c })),
      meta: { number: n, divisor, divisible },
    };
  },
  appliesTo() {
    return false;
  },
  explain() {
    return [];
  },
};

export const lessons = [div5, divisibility];
