// Grafismos da identidade (contracts/identity.md §6). Tudo gerado por código, sem raster e sem emoji.
// modeArt é determinístico por modeId (exceto 'daily', que usa a data, como definido no contrato).
import { createRng, seedFromString, todayKey } from '../core/rng.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const W = 280;
const H = 340;
let uid = 0;

function el(tag, attrs = {}, ...children) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== null && v !== undefined && v !== false) node.setAttribute(k, String(v));
  }
  for (const child of children) if (child) node.appendChild(child);
  return node;
}

// Dígito/símbolo em Geist 300, grande. Tamanho em unidades do viewBox.
function glyph(text, { x, y, size = 160, weight = 300, fill = 'var(--brand)', opacity = 1, rotate = 0, anchor = 'middle' }) {
  const t = el('text', {
    x,
    y,
    'text-anchor': anchor,
    'dominant-baseline': 'alphabetic',
    opacity,
    transform: rotate ? `rotate(${rotate} ${x} ${y})` : null,
    style: `font-family: var(--font); font-weight: ${weight}; font-size: ${size}px; letter-spacing: -0.05em; fill: ${fill}`,
  });
  t.textContent = text;
  return t;
}

function svgRoot(modeId, width, height) {
  uid += 1;
  const id = `ma-${String(modeId).replace(/[^\w-]/g, '')}-${uid}`;
  const svg = el('svg', {
    viewBox: `0 0 ${W} ${H}`,
    width,
    height,
    'aria-hidden': 'true',
    focusable: 'false',
    class: `mode-art mode-art-${modeId}`,
  });
  const defs = el('defs');
  const clip = el('clipPath', { id: `${id}-clip` }, el('rect', { x: 0, y: 0, width: W, height: H, rx: 28 }));
  defs.append(clip);
  svg.append(defs);
  const group = el('g', { 'clip-path': `url(#${id}-clip)` });
  svg.append(group);
  return { svg, group, defs, id };
}

// Camada de fundo: um símbolo enorme, rotacionado, quase invisível. Dá profundidade sem ruído.
function backdropLayer(rng, text) {
  return glyph(text, {
    x: W * 0.5 + rng.int(-30, 30),
    y: H * 0.78,
    size: 380,
    fill: 'var(--ink)',
    opacity: 0.05,
    rotate: rng.int(-16, 16),
  });
}

const DIGITS = '0123456789';

function drawSprint(rng, group) {
  // Rastro horizontal: o dígito da frente é o mais forte; os de trás somem por opacidade.
  const seq = [];
  for (let i = 0; i < 5; i++) seq.push(DIGITS[rng.int(1, 9)]);
  const baseY = H * 0.5 + 40;
  for (let i = 0; i < seq.length; i++) {
    const idx = seq.length - 1 - i; // 0 = frente
    const x = W * 0.7 - i * 58;
    const isLead = idx === 0;
    group.append(glyph(seq[idx], {
      x,
      y: baseY,
      size: isLead ? 170 : 130,
      fill: isLead ? 'var(--brand)' : 'var(--ink)',
      opacity: isLead ? 1 : Math.max(0.05, 0.42 - i * 0.1),
    }));
  }
  for (let i = 0; i < 4; i++) {
    group.append(el('rect', {
      x: 18 + rng.int(0, 60),
      y: baseY - 110 + i * 26,
      width: 60 + rng.int(0, 90),
      height: 3,
      rx: 1.5,
      style: 'fill: var(--brand)',
      opacity: 0.18 + i * 0.1,
    }));
  }
}

function drawSurvival(rng, group) {
  // Três vidas: duas cheias, uma vazia (contorno).
  const cy = H * 0.5;
  const r = 40;
  const xs = [W * 0.27, W * 0.5, W * 0.73];
  xs.forEach((cx, i) => {
    if (i < 2) group.append(el('circle', { cx, cy, r, style: 'fill: var(--brand)' }));
    else group.append(el('circle', { cx, cy, r, fill: 'none', style: 'stroke: var(--ink-3)', 'stroke-width': 3, 'stroke-dasharray': '6 8' }));
  });
  group.append(glyph(String(rng.int(2, 9)), { x: W * 0.5, y: cy + 150, size: 120, fill: 'var(--ink-3)', opacity: 0.6 }));
  group.append(el('rect', { x: 0, y: cy + 90, width: W, height: 2, style: 'fill: var(--ink-3)', opacity: 0.25 }));
}

function drawTimeAttack(rng, group) {
  // Relógio: anel com marcações e arco de 70% em brasa.
  const cx = W / 2;
  const cy = H / 2 - 6;
  const R = 112;
  group.append(el('circle', { cx, cy, r: R, fill: 'none', style: 'stroke: var(--ink-3)', 'stroke-width': 2, opacity: 0.3 }));
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const major = i % 5 === 0;
    const r1 = R - (major ? 14 : 7);
    group.append(el('line', {
      x1: cx + Math.cos(a) * r1,
      y1: cy + Math.sin(a) * r1,
      x2: cx + Math.cos(a) * R,
      y2: cy + Math.sin(a) * R,
      style: `stroke: ${major ? 'var(--ink)' : 'var(--ink-3)'}`,
      'stroke-width': major ? 3 : 1.5,
      'stroke-linecap': 'round',
    }));
  }
  // Arco de 70%: começa no topo e avança no sentido horário.
  const sweep = Math.PI * 2 * 0.7;
  const start = -Math.PI / 2;
  const end = start + sweep;
  const large = sweep > Math.PI ? 1 : 0;
  const x1 = cx + Math.cos(start) * (R - 4);
  const y1 = cy + Math.sin(start) * (R - 4);
  const x2 = cx + Math.cos(end) * (R - 4);
  const y2 = cy + Math.sin(end) * (R - 4);
  group.append(el('path', {
    d: `M ${x1} ${y1} A ${R - 4} ${R - 4} 0 ${large} 1 ${x2} ${y2}`,
    fill: 'none',
    style: 'stroke: var(--brand)',
    'stroke-width': 8,
    'stroke-linecap': 'round',
  }));
  group.append(glyph(String(rng.pick([10, 15, 20, 25])), { x: cx, y: cy + 34, size: 92, fill: 'var(--ink)' }));
}

function drawTrueFalse(_rng, group) {
  // "=" partido: a barra de cima em brasa, a de baixo deslocada (a igualdade não fecha).
  group.append(glyph('=', { x: W / 2, y: H / 2 + 60, size: 330, fill: 'var(--ink)', opacity: 0.06 }));
  group.append(el('rect', { x: 46, y: 118, width: 188, height: 36, rx: 18, style: 'fill: var(--brand)' }));
  group.append(el('rect', { x: 46 + 34, y: 186, width: 188, height: 36, rx: 18, style: 'fill: var(--ink)', opacity: 0.85 }));
}

function drawHidden(rng, group, defs, id) {
  // "?" recortado em um quadrado arredondado; dígitos de fundo.
  const side = 196;
  const x = (W - side) / 2;
  const y = (H - side) / 2 - 4;
  group.append(glyph(String(rng.int(3, 9)), { x: 60, y: 100, size: 120, fill: 'var(--ink)', opacity: 0.07, rotate: -12 }));
  group.append(glyph(String(rng.int(3, 9)), { x: 230, y: 290, size: 120, fill: 'var(--ink)', opacity: 0.07, rotate: 10 }));
  group.append(el('rect', {
    x,
    y,
    width: side,
    height: side,
    rx: 44,
    fill: 'none',
    style: 'stroke: var(--ink-3)',
    'stroke-width': 2,
    'stroke-dasharray': '8 10',
  }));
  const clipId = `${id}-box`;
  const clip = el('clipPath', { id: clipId }, el('rect', { x, y, width: side, height: side, rx: 44 }));
  defs.append(clip);
  group.append(el('g', { 'clip-path': `url(#${clipId})` },
    glyph('?', { x: W / 2, y: y + side * 0.8, size: 280, fill: 'var(--brand)' }),
  ));
}

function drawDaily(_rng, group) {
  // Grade 5×3 de dígitos do dia (semente pela data). O centro é o "de hoje" em brasa.
  const rng = createRng(seedFromString(`daily:${todayKey()}`));
  const cols = 5;
  const rows = 3;
  const gx = W / cols;
  const gy = H / (rows + 0.6);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const isFocus = r === 1 && c === 2;
      group.append(glyph(DIGITS[rng.int(0, 9)], {
        x: gx * c + gx / 2,
        y: gy * (r + 1),
        size: isFocus ? 92 : 58,
        weight: isFocus ? 400 : 300,
        fill: isFocus ? 'var(--brand)' : 'var(--ink)',
        opacity: isFocus ? 1 : 0.18 + rng.next() * 0.5,
      }));
    }
  }
}

function drawGeneric(rng, group) {
  const ops = ['+', '−', '×', '÷'];
  const cells = [[70, 120], [210, 120], [70, 240], [210, 240]];
  cells.forEach(([x, y], i) => {
    group.append(glyph(ops[i], {
      x,
      y,
      size: 120,
      fill: i === rng.int(0, 3) ? 'var(--brand)' : 'var(--ink)',
      opacity: i === 0 ? 1 : 0.5,
    }));
  });
}

const DRAWERS = {
  sprint: drawSprint,
  survival: drawSurvival,
  timeattack: drawTimeAttack,
  truefalse: drawTrueFalse,
  hidden: drawHidden,
  daily: drawDaily,
};

// modeArt(modeId, { width, height }) → SVGElement decorativo (aria-hidden).
export function modeArt(modeId, { width = 280, height = 340 } = {}) {
  const key = String(modeId || '');
  const rng = createRng(seedFromString(key || 'default'));
  const { svg, group, defs, id } = svgRoot(key || 'default', width, height);
  // Ordem: fundo, desenho principal.
  group.append(backdropLayer(rng, rng.pick(['+', '×', '÷', '−', '√'])));
  const draw = DRAWERS[key] || drawGeneric;
  draw(rng, group, defs, id);
  return svg;
}

// Símbolo grande do operador (texto para glifos e cabeçalhos).
const OP_GLYPHS = {
  add: '+',
  sub: '−',
  mul: '×',
  div: '÷',
  pow: 'x²',
  log: 'log',
  sqrt: '√',
  cbrt: '∛',
  mixed: '∗',
};
export function operationGlyph(op) {
  return OP_GLYPHS[op] || '∗';
}

// Marca do app: "×" em brasa com três traços de velocidade à esquerda. Geometria em viewBox 0 0 100 100.
// O mesmo desenho está em icons/icon.svg (escala 5,12 e centrado em 512).
export function appMark(size = 32) {
  const svg = el('svg', {
    viewBox: '0 0 100 100',
    width: size,
    height: size,
    'aria-hidden': 'true',
    focusable: 'false',
    class: 'app-mark',
  });
  svg.append(
    el('path', { d: 'M12 36 H26', fill: 'none', style: 'stroke: var(--brand)', 'stroke-width': 6, 'stroke-linecap': 'round', opacity: 0.45 }),
    el('path', { d: 'M8 50 H28', fill: 'none', style: 'stroke: var(--brand)', 'stroke-width': 6, 'stroke-linecap': 'round', opacity: 0.8 }),
    el('path', { d: 'M12 64 H26', fill: 'none', style: 'stroke: var(--brand)', 'stroke-width': 6, 'stroke-linecap': 'round', opacity: 0.45 }),
    el('path', { d: 'M42 28 L86 72 M86 28 L42 72', fill: 'none', style: 'stroke: var(--brand)', 'stroke-width': 12, 'stroke-linecap': 'round' }),
  );
  return svg;
}
