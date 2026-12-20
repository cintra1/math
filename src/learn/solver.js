// Resolução guiada: escolhe a técnica mais adequada para uma Equation/Question e gera os passos.
// Módulo puro, sem DOM.
import { formatNumber as fmt, renderExpression, SYMBOLS } from '../core/format.js';
import { operationOfKind } from '../core/questions.js';
import { getLesson } from './index.js';

export const PRIORITY = {
  add: ['add-round-compensate', 'add-left-to-right'],
  sub: ['sub-complement', 'sub-round'],
  mul: ['mul-11', 'mul-near-100', 'mul-double-half', 'mul-5', 'mul-distributive'],
  div: ['div-5'],
  pow: ['mul-square-5', 'pow-perfect-squares', 'pow-cube-root'],
  log: ['log-as-exponent'],
};

const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
const SUB = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉', '-': '₋' };
const sup = (n) => String(n).split('').map((c) => SUP[c] ?? c).join('');
const sub = (n) => String(n).split('').map((c) => SUB[c] ?? c).join('');

// Passos genéricos (fallback) para qualquer kind; o último passo sempre contém o resultado.
function genericSteps(eq) {
  const r = fmt(eq.result);
  switch (eq.kind) {
    case 'add':
    case 'sub':
    case 'mul':
      return [`${renderExpression(eq)} = ${r}`];
    case 'div':
      return [`Pense na multiplicação: ${fmt(eq.b)} × ? = ${fmt(eq.a)} → ${r}`];
    case 'square':
      return [`${fmt(eq.a)}² = ${fmt(eq.a)} × ${fmt(eq.a)} = ${r}`];
    case 'cube':
      return [`${fmt(eq.a)}³ = ${fmt(eq.a)} × ${fmt(eq.a)} × ${fmt(eq.a)} = ${r}`];
    case 'power': {
      if (eq.b <= 1) return [`${renderExpression(eq)} = ${r}`];
      const factors = Array(eq.b).fill(fmt(eq.a)).join(' × ');
      return [`${renderExpression(eq)} = ${factors} = ${r}`];
    }
    case 'sqrt': {
      const n = eq.result;
      if (Number.isInteger(n) && n * n === eq.a) {
        return [`${fmt(n)} × ${fmt(n)} = ${fmt(eq.a)}, então ${SYMBOLS.sqrt}${fmt(eq.a)} = ${r}`];
      }
      return [`${SYMBOLS.sqrt}${fmt(eq.a)} ≈ ${r}`];
    }
    case 'cbrt': {
      const n = eq.result;
      if (Number.isInteger(n) && n ** 3 === eq.a) {
        return [`${fmt(n)}³ = ${fmt(n)} × ${fmt(n)} × ${fmt(n)} = ${fmt(eq.a)}, então ${SYMBOLS.cbrt}${fmt(eq.a)} = ${r}`];
      }
      return [`${SYMBOLS.cbrt}${fmt(eq.a)} ≈ ${r}`];
    }
    case 'log':
      return [
        `Pergunte: ${fmt(eq.b)} elevado a quanto dá ${fmt(eq.a)}?`,
        `${fmt(eq.b)}${sup(r)} = ${fmt(eq.a)}, então log${sub(fmt(eq.b))} ${fmt(eq.a)} = ${r}`,
      ];
    default:
      throw new Error(`kind desconhecido: ${eq.kind}`);
  }
}

// Só aceita a lição se o último passo mostrar o resultado; senão cai para o próximo candidato/genérico.
function endsWithResult(steps, eq) {
  return Array.isArray(steps) && steps.length > 0 && steps[steps.length - 1].includes(fmt(eq.result));
}

export function explain(eq) {
  const op = operationOfKind(eq.kind);
  for (const id of PRIORITY[op]) {
    const lesson = getLesson(id);
    if (!lesson || !lesson.appliesTo(eq)) continue;
    const steps = lesson.explain(eq);
    if (endsWithResult(steps, eq)) return { lessonId: id, steps };
  }
  return { lessonId: null, steps: genericSteps(eq) };
}

// Passo de inversão para questões com incógnita ('?' ou 'x').
function inversionStep(eq, hidden) {
  const a = fmt(eq.a);
  const b = eq.b === undefined ? '' : fmt(eq.b);
  const r = fmt(eq.result);
  switch (eq.kind) {
    case 'add':
      return hidden === 'a' ? `? + ${b} = ${r} → ? = ${r} − ${b}` : `${a} + ? = ${r} → ? = ${r} − ${a}`;
    case 'sub':
      return hidden === 'a' ? `? − ${b} = ${r} → ? = ${r} + ${b}` : `${a} − ? = ${r} → ? = ${a} − ${r}`;
    case 'mul':
      return hidden === 'a' ? `? × ${b} = ${r} → ? = ${r} ÷ ${b}` : `${a} × ? = ${r} → ? = ${r} ÷ ${a}`;
    case 'div':
      return hidden === 'a' ? `? ÷ ${b} = ${r} → ? = ${r} × ${b}` : `${a} ÷ ? = ${r} → ? = ${a} ÷ ${r}`;
    case 'square':
      return `?² = ${r} → ? = √${r}`;
    case 'cube':
      return `?³ = ${r} → ? = ∛${r}`;
    case 'sqrt':
      return `√? = ${r} → ? = ${r}²`;
    case 'cbrt':
      return `∛? = ${r} → ? = ${r}³`;
    case 'power':
      return hidden === 'a'
        ? `?${sup(eq.b)} = ${r} → ? = raiz ${eq.b}ª de ${r}`
        : `${a}ˣ = ${r} → x = log${sub(a)} ${r}`;
    case 'log':
      return hidden === 'a'
        ? `log${sub(b)} ? = ${r} → ? = ${b}${sup(r)}`
        : `logₓ ${a} = ${r} → x${sup(r)} = ${a}`;
    default:
      throw new Error(`kind desconhecido: ${eq.kind}`);
  }
}

export function explainQuestion(question) {
  const { eq } = question;
  if (!eq) return { lessonId: null, steps: [...(question.steps ?? [])] };

  if (question.format === 'truefalse') {
    const { lessonId, steps } = explain(eq);
    const verdict = question.answer === 1 ? 'verdadeira' : 'falsa';
    return {
      lessonId,
      steps: [...steps, `O resultado correto é ${fmt(eq.result)}; a afirmação é ${verdict}.`],
    };
  }

  if (question.format === 'hidden') {
    const hidden = question.hidden ?? 'a';
    const { lessonId, steps } = explain(eq);
    const isX = (eq.kind === 'power' && hidden === 'b') || (eq.kind === 'log' && hidden === 'b');
    const variable = isX ? 'x' : '?';
    return {
      lessonId,
      steps: [
        inversionStep(eq, hidden),
        ...steps,
        `${variable} = ${fmt(question.answer)}`,
      ],
    };
  }

  return explain(eq);
}
