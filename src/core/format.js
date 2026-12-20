// Formatação de números e expressões para exibição (pt-BR). Módulo puro, sem DOM.

export const SYMBOLS = { add: '+', sub: '−', mul: '×', div: '÷', sqrt: '√', cbrt: '∛', eq: '=' };

const MINUS = '−';            // U+2212
const THIN_NBSP = '\u202F';   // separador de milhares
const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
const SUB = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉', '-': '₋' };

function groupThousands(digits) {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, THIN_NBSP);
}

export function formatNumber(n) {
  if (Number.isInteger(n)) {
    const sign = n < 0 ? MINUS : '';
    const abs = String(Math.abs(n));
    const body = Math.abs(n) >= 10000 ? groupThousands(abs) : abs;
    return sign + body;
  }
  const rounded = Math.round(Math.abs(n) * 100) / 100;
  const sign = n < 0 && rounded !== 0 ? MINUS : '';
  return sign + String(rounded).replace('.', ',');
}

export function toSuperscript(n) {
  return String(n).split('').map((c) => SUP[c] ?? c).join('');
}

export function toSubscript(n) {
  return String(n).split('').map((c) => SUB[c] ?? c).join('');
}

// Renderiza a expressão do lado esquerdo, aceitando textos já prontos para a/b (ex.: '?').
function renderWith(eq, a, b) {
  switch (eq.kind) {
    case 'add': return `${a} + ${b}`;
    case 'sub': return `${a} ${MINUS} ${b}`;
    case 'mul': return `${a} × ${b}`;
    case 'div': return `${a} ÷ ${b}`;
    case 'square': return `${a}²`;
    case 'cube': return `${a}³`;
    case 'power': return `${a}${toSuperscript(eq.b)}`;
    case 'sqrt': return `√${a}`;
    case 'cbrt': return `∛${a}`;
    case 'log': return `log${toSubscript(eq.b)} ${a}`;
    default: throw new Error(`kind desconhecido: ${eq.kind}`);
  }
}

export function renderExpression(eq) {
  const a = formatNumber(eq.a);
  const b = eq.b === undefined ? '' : formatNumber(eq.b);
  return renderWith(eq, a, b);
}

export function renderEquation(eq, { hide = null, claimed } = {}) {
  const result = formatNumber(eq.result);

  if (hide === 'result') {
    return `${renderExpression(eq)} = ?`;
  }

  if (hide === 'a') {
    const b = eq.b === undefined ? '' : formatNumber(eq.b);
    return `${renderWith(eq, '?', b)} = ${result}`;
  }

  if (hide === 'b') {
    if (eq.kind === 'power') {
      return `${formatNumber(eq.a)}ˣ = ${result}  (x = ?)`;
    }
    if (eq.kind === 'log') {
      return `logₓ ${formatNumber(eq.a)} = ${result}  (x = ?)`;
    }
    // add/sub/mul/div: 'a op ? = result'
    return `${renderWith(eq, formatNumber(eq.a), '?')} = ${result}`;
  }

  if (claimed === undefined) {
    return `${renderExpression(eq)} = ?`;
  }
  return `${renderExpression(eq)} = ${formatNumber(claimed)}`;
}

export function parseAnswer(raw) {
  if (typeof raw !== 'string') return null;
  const s = raw
    .replace(/[\s\u202F]/g, '')
    .replace(/,/g, '.')
    .replace(/−/g, '-');
  if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
  return Number(s);
}
