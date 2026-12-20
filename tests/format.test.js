import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SYMBOLS,
  formatNumber,
  toSuperscript,
  toSubscript,
  renderExpression,
  renderEquation,
  parseAnswer,
} from '../src/core/format.js';

const NBSP = '\u202F';
const MINUS = '\u2212';

test('SYMBOLS usa os símbolos do contrato', () => {
  assert.deepEqual(SYMBOLS, { add: '+', sub: '−', mul: '×', div: '÷', sqrt: '√', cbrt: '∛', eq: '=' });
});

test('formatNumber: inteiros pequenos e negativos', () => {
  assert.equal(formatNumber(0), '0');
  assert.equal(formatNumber(7), '7');
  assert.equal(formatNumber(9999), '9999');
  assert.equal(formatNumber(-5), `${MINUS}5`);
  assert.equal(formatNumber(-5), '−5');
});

test('formatNumber: inteiros ≥ 10000 agrupam milhares com U+202F', () => {
  assert.equal(formatNumber(10000), `10${NBSP}000`);
  assert.equal(formatNumber(65536), `65${NBSP}536`);
  assert.equal(formatNumber(65536), '65\u202F536');
  assert.equal(formatNumber(1000000), `1${NBSP}000${NBSP}000`);
  assert.equal(formatNumber(-65536), `${MINUS}65${NBSP}536`);
});

test('formatNumber: não inteiros usam vírgula e até 2 casas sem zeros à direita', () => {
  assert.equal(formatNumber(12.5), '12,5');
  assert.equal(formatNumber(3.14159), '3,14');
  assert.equal(formatNumber(0.5), '0,5');
  assert.equal(formatNumber(2.1), '2,1');
  assert.equal(formatNumber(2.999), '3');
  assert.equal(formatNumber(4.001), '4');
  assert.equal(formatNumber(-2.5), `${MINUS}2,5`);
});

test('formatNumber: arredondamento que zera não mostra sinal', () => {
  assert.equal(formatNumber(-0.001), '0');
});

test('toSuperscript converte dígitos e sinal', () => {
  assert.equal(toSuperscript(10), '¹⁰');
  assert.equal(toSuperscript(0), '⁰');
  assert.equal(toSuperscript(5), '⁵');
  assert.equal(toSuperscript(123), '¹²³');
  assert.equal(toSuperscript(-2), '⁻²');
});

test('toSubscript converte dígitos', () => {
  assert.equal(toSubscript(10), '₁₀');
  assert.equal(toSubscript(2), '₂');
  assert.equal(toSubscript(0), '₀');
  assert.equal(toSubscript(987), '₉₈₇');
});

test('renderExpression: operações binárias', () => {
  assert.equal(renderExpression({ kind: 'add', a: 12, b: 7, result: 19 }), '12 + 7');
  assert.equal(renderExpression({ kind: 'sub', a: 12, b: 7, result: 5 }), `12 ${MINUS} 7`);
  assert.equal(renderExpression({ kind: 'sub', a: 12, b: 7, result: 5 }), '12 − 7');
  assert.equal(renderExpression({ kind: 'mul', a: 6, b: 8, result: 48 }), '6 × 8');
  assert.equal(renderExpression({ kind: 'div', a: 48, b: 6, result: 8 }), '48 ÷ 6');
});

test('renderExpression: quadrado e cubo', () => {
  assert.equal(renderExpression({ kind: 'square', a: 12, result: 144 }), '12²');
  assert.equal(renderExpression({ kind: 'cube', a: 3, result: 27 }), '3³');
});

test('renderExpression: potência, raízes e logaritmo', () => {
  assert.equal(renderExpression({ kind: 'power', a: 2, b: 5, result: 32 }), '2⁵');
  assert.equal(renderExpression({ kind: 'sqrt', a: 144, result: 12 }), '√144');
  assert.equal(renderExpression({ kind: 'cbrt', a: 27, result: 3 }), '∛27');
  assert.equal(renderExpression({ kind: 'log', a: 32, b: 2, result: 5 }), 'log₂ 32');
});

test('renderExpression: números grandes usam agrupamento', () => {
  assert.equal(renderExpression({ kind: 'mul', a: 256, b: 256, result: 65536 }), `256 × 256`);
  assert.equal(renderExpression({ kind: 'sqrt', a: 65536, result: 256 }), `√65${NBSP}536`);
});

test('renderEquation: claimed exibe o valor afirmado', () => {
  const eq = { kind: 'add', a: 5, b: 7, result: 12 };
  assert.equal(renderEquation(eq, { claimed: 12 }), '5 + 7 = 12');
  assert.equal(renderEquation(eq, { claimed: 13 }), '5 + 7 = 13');
});

test('renderEquation: hide result mostra ?', () => {
  assert.equal(renderEquation({ kind: 'mul', a: 6, b: 8, result: 48 }, { hide: 'result' }), '6 × 8 = ?');
  assert.equal(renderEquation({ kind: 'power', a: 2, b: 5, result: 32 }, { hide: 'result' }), '2⁵ = ?');
});

test('renderEquation: hide a em adição', () => {
  assert.equal(renderEquation({ kind: 'add', a: 5, b: 7, result: 12 }, { hide: 'a' }), '? + 7 = 12');
});

test('renderEquation: hide a em quadrado, raiz, cubo e cubo-raiz', () => {
  assert.equal(renderEquation({ kind: 'square', a: 12, result: 144 }, { hide: 'a' }), '?² = 144');
  assert.equal(renderEquation({ kind: 'sqrt', a: 144, result: 12 }, { hide: 'a' }), '√? = 12');
  assert.equal(renderEquation({ kind: 'cbrt', a: 27, result: 3 }, { hide: 'a' }), '∛? = 3');
  assert.equal(renderEquation({ kind: 'cube', a: 3, result: 27 }, { hide: 'a' }), '?³ = 27');
});

test('renderEquation: hide a em divisão, potência e logaritmo', () => {
  assert.equal(renderEquation({ kind: 'div', a: 36, b: 4, result: 9 }, { hide: 'a' }), '? ÷ 4 = 9');
  assert.equal(renderEquation({ kind: 'power', a: 2, b: 5, result: 32 }, { hide: 'a' }), '?⁵ = 32');
  assert.equal(renderEquation({ kind: 'log', a: 32, b: 2, result: 5 }, { hide: 'a' }), 'log₂ ? = 5');
});

test('renderEquation: hide a em subtração e multiplicação', () => {
  assert.equal(renderEquation({ kind: 'sub', a: 12, b: 7, result: 5 }, { hide: 'a' }), `? ${MINUS} 7 = 5`);
  assert.equal(renderEquation({ kind: 'mul', a: 6, b: 8, result: 48 }, { hide: 'a' }), '? × 8 = 48');
});

test('renderEquation: hide b em soma, subtração, multiplicação e divisão', () => {
  assert.equal(renderEquation({ kind: 'sub', a: 12, b: 7, result: 5 }, { hide: 'b' }), '12 − ? = 5');
  assert.equal(renderEquation({ kind: 'add', a: 5, b: 7, result: 12 }, { hide: 'b' }), '5 + ? = 12');
  assert.equal(renderEquation({ kind: 'mul', a: 6, b: 8, result: 48 }, { hide: 'b' }), '6 × ? = 48');
  assert.equal(renderEquation({ kind: 'div', a: 36, b: 4, result: 9 }, { hide: 'b' }), '36 ÷ ? = 9');
});

test('renderEquation: hide b em potência usa forma x', () => {
  const eq = { kind: 'power', a: 2, b: 5, result: 32 };
  assert.equal(renderEquation(eq, { hide: 'b' }), '2ˣ = 32  (x = ?)');
});

test('renderEquation: hide b em logaritmo usa forma x', () => {
  const eq = { kind: 'log', a: 32, b: 2, result: 5 };
  assert.equal(renderEquation(eq, { hide: 'b' }), 'logₓ 32 = 5  (x = ?)');
});

test('parseAnswer: inteiros, decimais, vírgula, espaços e sinal', () => {
  assert.equal(parseAnswer('42'), 42);
  assert.equal(parseAnswer('  42  '), 42);
  assert.equal(parseAnswer('1 000'), 1000);
  assert.equal(parseAnswer(`65${NBSP}536`), 65536);
  assert.equal(parseAnswer('12,5'), 12.5);
  assert.equal(parseAnswer('12.5'), 12.5);
  assert.equal(parseAnswer('3,14'), 3.14);
  assert.equal(parseAnswer('-5'), -5);
  assert.equal(parseAnswer(`${MINUS}5`), -5);
  assert.equal(parseAnswer(`${MINUS}2,5`), -2.5);
  assert.equal(parseAnswer('0'), 0);
});

test('parseAnswer: entradas inválidas retornam null', () => {
  assert.equal(parseAnswer(''), null);
  assert.equal(parseAnswer('   '), null);
  assert.equal(parseAnswer('-'), null);
  assert.equal(parseAnswer('1.'), null);
  assert.equal(parseAnswer('.5'), null);
  assert.equal(parseAnswer('abc'), null);
  assert.equal(parseAnswer('1,2,3'), null);
  assert.equal(parseAnswer('1e3'), null);
  assert.equal(parseAnswer('--1'), null);
});

test('parseAnswer: não string retorna null', () => {
  assert.equal(parseAnswer(undefined), null);
  assert.equal(parseAnswer(null), null);
  assert.equal(parseAnswer(12), null);
});
