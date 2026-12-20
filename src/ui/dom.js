// Utilitários de DOM e formatação de tempo para a camada de UI. Sem dependências.

const SKIP = new Set(['class', 'className', 'text', 'html', 'dataset', 'attrs']);

function appendChildren(el, children) {
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    if (Array.isArray(child)) {
      appendChildren(el, child);
    } else if (child instanceof Node) {
      el.appendChild(child);
    } else {
      el.appendChild(document.createTextNode(String(child)));
    }
  }
}

// h('button', { class: 'btn', onclick: fn }, 'Texto', [filhos...])
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  const p = props || {};

  for (const [key, value] of Object.entries(p)) {
    if (value === null || value === undefined || value === false) continue;

    if (key === 'class' || key === 'className') {
      el.className = String(value);
    } else if (key === 'text') {
      el.textContent = String(value);
    } else if (key === 'html') {
      el.innerHTML = String(value);
    } else if (key === 'dataset') {
      for (const [dk, dv] of Object.entries(value)) el.dataset[dk] = String(dv);
    } else if (key === 'attrs') {
      for (const [ak, av] of Object.entries(value)) {
        if (av !== null && av !== undefined && av !== false) el.setAttribute(ak, String(av));
      }
    } else if (key.startsWith('on') && typeof value === 'function') {
      el.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (!SKIP.has(key)) {
      el.setAttribute(key, value === true ? '' : String(value));
    }
  }

  appendChildren(el, children);
  return el;
}

export function clear(el) {
  if (!el) return el;
  while (el.firstChild) el.removeChild(el.firstChild);
  return el;
}

// Cabeçalho padrão de tela: botão voltar (‹) opcional + título.
// back: href do botão voltar (default '#/'); null → sem botão.
export function header(title, { back = '#/' } = {}) {
  return h('header', { class: 'header' },
    back === null
      ? h('span', { class: 'spacer', 'aria-hidden': 'true' })
      : h('a', { class: 'back', href: back, 'aria-label': 'Voltar', title: 'Voltar' }, '‹'),
    h('h1', { class: 'title' }, title),
    h('span', { class: 'spacer', 'aria-hidden': 'true' }),
  );
}

// '0:42' (m:ss). Minutos crescem além de 59 sem virar horas.
export function formatMs(ms) {
  const total = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

// '12,3 s' (uma casa decimal, vírgula).
export function formatSeconds(ms) {
  const seconds = (Math.max(0, Number(ms) || 0) / 1000).toFixed(1).replace('.', ',');
  return `${seconds} s`;
}
