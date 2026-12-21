// Ícones de traço (24×24) desenhados à mão, no estilo das interfaces Apple (sem SF Symbols).
// Tudo usa currentColor: a cor vem do CSS. Sem dependências; funciona com document.createElementNS.

const SVG_NS = 'http://www.w3.org/2000/svg';

const path = (d, fill = false) => ({ t: 'path', a: { d }, fill });
const circle = (cx, cy, r, fill = false) => ({ t: 'circle', a: { cx, cy, r }, fill });
const rect = (x, y, width, height, rx) => ({ t: 'rect', a: { x, y, width, height, rx }, fill: false });
const line = (x1, y1, x2, y2) => ({ t: 'line', a: { x1, y1, x2, y2 }, fill: false });

const GEAR =
  'M18.82 10.04 L21.16 10.39 L21.16 13.61 L18.82 13.96 L18.21 15.44 L19.62 17.33 L17.33 19.62 ' +
  'L15.44 18.21 L13.96 18.82 L13.61 21.16 L10.39 21.16 L10.04 18.82 L8.56 18.21 L6.67 19.62 ' +
  'L4.38 17.33 L5.79 15.44 L5.18 13.96 L2.84 13.61 L2.84 10.39 L5.18 10.04 L5.79 8.56 L4.38 6.67 ' +
  'L6.67 4.38 L8.56 5.79 L10.04 5.18 L10.39 2.84 L13.61 2.84 L13.96 5.18 L15.44 5.79 L17.33 4.38 ' +
  'L19.62 6.67 L18.21 8.56 Z';

const STAR = 'M12 3.2 L14.6 8.9 L20.8 9.6 L16.1 13.8 L17.5 20 L12 16.8 L6.5 20 L7.9 13.8 L3.2 9.6 L9.4 8.9 Z';

const HEART =
  'M12 20.5 C5 15.5 2.8 12.5 2.8 9 C2.8 6.3 4.9 4.3 7.5 4.3 C9.5 4.3 11 5.5 12 7 ' +
  'C13 5.5 14.5 4.3 16.5 4.3 C19.1 4.3 21.2 6.3 21.2 9 C21.2 12.5 19 15.5 12 20.5 Z';

const ICONS = {
  bolt: [path('M13 2.5 L4.5 13.5 H11 L10 21.5 L19.5 10 H13 Z')],
  heart: [path(HEART)],
  'heart-fill': [path(HEART, true)],
  timer: [
    circle(12, 13.5, 8),
    line(10, 2.5, 14, 2.5),
    line(12, 2.5, 12, 5),
    path('M12 13.5 V9.5'),
    path('M12 13.5 L14.5 15.5'),
  ],
  'checkmark-circle': [circle(12, 12, 9.25), path('M8 12.2 L10.8 15 L16.2 9.4')],
  'questionmark-square': [
    rect(3.5, 3.5, 17, 17, 5),
    path('M9.3 9.4 C9.3 7.6 10.5 6.6 12.1 6.6 C13.7 6.6 14.8 7.6 14.8 9 C14.8 10.5 13.3 11 12.5 11.8 C12.1 12.2 12 12.6 12 13.5'),
    line(12, 16.8, 12, 16.8),
  ],
  calendar: [
    rect(3.5, 5, 17, 15.5, 3.5),
    line(3.5, 10, 20.5, 10),
    line(8, 3, 8, 6.5),
    line(16, 3, 16, 6.5),
  ],
  lightbulb: [
    path('M12 2.8 C8.4 2.8 6 5.5 6 8.6 C6 10.8 7.2 12.4 8.6 13.6 C9.3 14.2 9.5 14.9 9.5 15.5 V16 H14.5 V15.5 C14.5 14.9 14.7 14.2 15.4 13.6 C16.8 12.4 18 10.8 18 8.6 C18 5.5 15.6 2.8 12 2.8 Z'),
    line(9.5, 19, 14.5, 19),
    line(10.5, 21.5, 13.5, 21.5),
  ],
  book: [
    path('M12 6.5 C10 5 7.5 4.5 3.5 4.8 V18.5 C7.5 18.2 10 18.7 12 20.2 C14 18.7 16.5 18.2 20.5 18.5 V4.8 C16.5 4.5 14 5 12 6.5 Z'),
    line(12, 6.5, 12, 20.2),
  ],
  trophy: [
    path('M7.5 4 H16.5 V9.5 C16.5 12.3 14.5 14.3 12 14.3 C9.5 14.3 7.5 12.3 7.5 9.5 Z'),
    path('M7.5 6 H4.5 C4.5 9 5.6 10.4 7.5 10.6'),
    path('M16.5 6 H19.5 C19.5 9 18.4 10.4 16.5 10.6'),
    line(12, 14.3, 12, 18.2),
    path('M8.5 20.5 H15.5'),
    path('M9 18.2 H15'),
  ],
  'chart-bar': [
    line(4, 20.5, 20.5, 20.5),
    line(7, 17, 7, 12),
    line(12, 17, 12, 7),
    line(17, 17, 17, 10),
  ],
  gear: [path(GEAR), circle(12, 12, 3)],
  plus: [path('M12 5 V19 M5 12 H19')],
  minus: [path('M5 12 H19')],
  multiply: [path('M6 6 L18 18 M18 6 L6 18')],
  divide: [path('M5 12 H19'), line(12, 6.5, 12, 6.5), line(12, 17.5, 12, 17.5)],
  power: [
    path('M3.5 11.5 L10.5 19.5 M10.5 11.5 L3.5 19.5'),
    path('M14.5 9.2 C14.5 7.8 15.4 6.9 16.6 6.9 C17.9 6.9 18.7 7.8 18.7 9 C18.7 10.6 14.5 13 14.5 16.5 H19'),
  ],
  function: [
    path('M4 3.5 V20.5 H20.5'),
    path('M6.5 17 C8.5 9.5 11 6.5 19 6.5'),
  ],
  shuffle: [
    path('M3.5 7.5 H7.5 C10 7.5 11 16.5 14 16.5 H20.5'),
    path('M3.5 16.5 H7.5 C10 16.5 11 7.5 14 7.5 H20.5'),
    path('M17.5 4.5 L20.5 7.5 L17.5 10.5'),
    path('M17.5 13.5 L20.5 16.5 L17.5 19.5'),
  ],
  'chevron-right': [path('M9.5 5.5 L16 12 L9.5 18.5')],
  'chevron-left': [path('M14.5 5.5 L8 12 L14.5 18.5')],
  check: [path('M5 12.5 L10 17.5 L19.5 7')],
  xmark: [path('M6 6 L18 18 M18 6 L6 18')],
  star: [path(STAR)],
  'star-fill': [path(STAR, true)],
  flame: [
    path('M12 21 C7.8 21 5.5 18.2 5.5 14.5 C5.5 11.5 7.2 9.4 8.8 7.6 C9.2 9.6 10.2 10.6 11.2 11 C10.8 7.5 11.8 4.5 14.5 3 C14.2 6.2 16.2 7.8 17.2 10 C17.9 11.2 18.5 12.6 18.5 14.5 C18.5 18.2 16.2 21 12 21 Z'),
  ],
  share: [
    path('M12 3.5 V14.5'),
    path('M8 7.5 L12 3.5 L16 7.5'),
    path('M7.5 10.5 H6 C5.2 10.5 4.5 11.2 4.5 12 V19 C4.5 19.8 5.2 20.5 6 20.5 H18 C18.8 20.5 19.5 19.8 19.5 19 V12 C19.5 11.2 18.8 10.5 18 10.5 H16.5'),
  ],
  'delete-left': [
    path('M9.5 5.5 H19 C19.8 5.5 20.5 6.2 20.5 7 V17 C20.5 17.8 19.8 18.5 19 18.5 H9.5 L3.5 12 Z'),
    path('M13.5 9.5 L18 14 M18 9.5 L13.5 14'),
  ],
  'arrow-clockwise': [
    path('M19.5 12 A7.5 7.5 0 1 1 17.3 6.7'),
    path('M17.5 3.5 V7 H14'),
  ],
  house: [
    path('M3.5 11 L12 3.8 L20.5 11'),
    path('M5.5 9.5 V19.5 H10 V14.5 H14 V19.5 H18.5 V9.5'),
  ],
  speaker: [
    path('M4 9.5 H7.5 L12.5 5.5 V18.5 L7.5 14.5 H4 Z'),
    path('M16 9 C17.2 10 17.2 14 16 15'),
    path('M18.8 6.5 C21.3 9 21.3 15 18.8 17.5'),
  ],
  vibrate: [
    rect(8, 3.5, 8, 17, 2),
    path('M4.5 8 V16'),
    path('M19.5 8 V16'),
    path('M2 10 V14'),
    path('M22 10 V14'),
  ],
  keyboard: [
    rect(2.5, 5.5, 19, 13, 2.5),
    line(6, 9.5, 6, 9.5),
    line(10, 9.5, 10, 9.5),
    line(14, 9.5, 14, 9.5),
    line(18, 9.5, 18, 9.5),
    line(7, 14.5, 17, 14.5),
  ],
  trash: [
    path('M4 6.5 H20'),
    path('M9.5 6.5 V4.5 H14.5 V6.5'),
    path('M6 6.5 L7 19.5 C7 20.2 7.5 20.5 8.2 20.5 H15.8 C16.5 20.5 17 20.2 17 19.5 L18 6.5'),
    path('M10 10.5 V17 M14 10.5 V17'),
  ],
  'circle-half': [
    circle(12, 12, 8.5),
    path('M12 3.5 A8.5 8.5 0 0 1 12 20.5 Z', true),
  ],
};

export const ICON_NAMES = Object.freeze(Object.keys(ICONS));

// Ícone SVG como elemento DOM. label → role="img" + aria-label; senão aria-hidden.
export function icon(name, { size = 22, label = null } = {}) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', size >= 28 ? '1.75' : '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('class', `icon icon-${name}`);
  svg.setAttribute('focusable', 'false');
  if (label) {
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label);
  } else {
    svg.setAttribute('aria-hidden', 'true');
  }
  for (const node of ICONS[name] || []) {
    const el = document.createElementNS(SVG_NS, node.t);
    for (const [k, v] of Object.entries(node.a)) el.setAttribute(k, String(v));
    if (node.fill) el.setAttribute('fill', 'currentColor');
    svg.appendChild(el);
  }
  return svg;
}

// Quadrado colorido arredondado com ícone branco (linhas de lista, hero). color: nome de token ('accent', 'orange'…).
export function iconTile(name, color) {
  const tile = document.createElement('span');
  tile.className = 'tile';
  tile.style.setProperty('--tile', `var(--${color})`);
  tile.setAttribute('aria-hidden', 'true');
  tile.appendChild(icon(name, { size: 18 }));
  return tile;
}

// Três estrelas: as preenchidas em amarelo, as vazias em label-3. n: 0 a 3.
export function stars(n) {
  const count = Math.max(0, Math.min(3, Math.round(Number(n) || 0)));
  const wrap = document.createElement('span');
  wrap.className = 'stars';
  wrap.setAttribute('role', 'img');
  wrap.setAttribute('aria-label', `${count} de 3 estrelas`);
  for (let i = 0; i < 3; i++) {
    const on = i < count;
    const star = icon(on ? 'star-fill' : 'star', { size: 16 });
    star.setAttribute('class', `icon star ${on ? 'on' : 'off'}`);
    wrap.appendChild(star);
  }
  return wrap;
}

export const MODE_ICON = Object.freeze({
  sprint: ['bolt', 'orange'],
  survival: ['heart-fill', 'red'],
  timeattack: ['timer', 'accent'],
  truefalse: ['checkmark-circle', 'green'],
  hidden: ['questionmark-square', 'indigo'],
  daily: ['calendar', 'red'],
  practice: ['lightbulb', 'yellow'],
});

export const OPERATION_ICON = Object.freeze({
  add: ['plus', 'accent'],
  sub: ['minus', 'teal'],
  mul: ['multiply', 'orange'],
  div: ['divide', 'green'],
  pow: ['power', 'indigo'],
  log: ['function', 'pink'],
  mixed: ['shuffle', 'gray'],
});
