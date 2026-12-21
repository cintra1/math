// Utilitários de DOM e formatação de tempo para a camada de UI. Sem dependências.
import { icon } from './icons.js';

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

// Barra de navegação + Large Title (contrato design-system §4). Retorna um DocumentFragment.
// back: href do botão voltar (default '#/'); null → sem botão (home). backLabel: texto do botão ('Início', 'Aprender'…).
// large: mostra o título grande abaixo da barra; sem ele, o título fica sempre visível na barra (classe .plain).
// trailing: nó(s) à direita (ex.: botão de ação).
export function header(title, { back = '#/', backLabel = 'Voltar', large = true, trailing = null } = {}) {
  const frag = document.createDocumentFragment();
  const nav = h('nav', { class: `navbar${large ? '' : ' plain'}`, 'aria-label': 'Navegação' },
    back === null
      ? h('span', { class: 'nav-side', 'aria-hidden': 'true' })
      : h('a', { class: 'nav-back', href: back },
          icon('chevron-left', { size: 22 }),
          h('span', { class: 'nav-back-label', text: backLabel }),
        ),
    h('span', { class: 'nav-title', text: title }),
    trailing
      ? h('span', { class: 'nav-trailing' }, trailing)
      : h('span', { class: 'nav-side', 'aria-hidden': 'true' }),
  );
  frag.append(nav);
  if (large) frag.append(h('h1', { class: 't-large large-title' }, title));
  return frag;
}

// Dispositivo com toque: ponteiro grosso ou pontos de toque (usado pelo teclado automático).
export function isTouchDevice() {
  try {
    if (globalThis.matchMedia?.('(pointer: coarse)').matches) return true;
  } catch {
    // ignora
  }
  return (globalThis.navigator?.maxTouchPoints || 0) > 0;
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

// Diálogo de confirmação dentro da página (confirm() nativo é bloqueado em iframes com sandbox).
// Enquanto aberto, captura o teclado: Enter confirma, Escape cancela, demais teclas são ignoradas.
// Visual: sheet inferior (≤ 600 px) ou alerta central (> 600 px), com entrada/saída animadas (CSS).
export function confirmDialog(message, { okLabel = 'Confirmar', cancelLabel = 'Cancelar', danger = false } = {}) {
  return new Promise((resolve) => {
    const prevFocus = document.activeElement;
    const reduceMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const onRoute = () => close(false); // ex.: a partida terminou enquanto o diálogo estava aberto
    const close = (value) => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('routechange', onRoute);
      overlay.classList.remove('open');
      setTimeout(() => overlay.remove(), reduceMotion ? 0 : 260);
      if (prevFocus && prevFocus.focus) prevFocus.focus();
      resolve(value);
    };
    const onKey = (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); close(false); }
      else if (e.key === 'Enter') { e.preventDefault(); close(true); }
      else if (e.key !== 'Tab') e.preventDefault();
    };
    const okBtn = h('button', {
      type: 'button',
      class: `btn${danger ? ' destructive filled' : ''}`,
      onclick: () => close(true),
    }, okLabel);
    const overlay = h('div', { class: 'sheet-backdrop', onclick: (e) => { if (e.target === overlay) close(false); } },
      h('div', { class: 'sheet', role: 'alertdialog', 'aria-modal': 'true', 'aria-label': message },
        h('p', { class: 'sheet-message t-callout', text: message }),
        h('div', { class: 'sheet-actions' },
          okBtn,
          h('button', { type: 'button', class: 'btn plain', onclick: () => close(false) }, cancelLabel),
        ),
      ),
    );
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('routechange', onRoute);
    document.body.append(overlay);
    // Dois quadros: o overlay precisa estar no DOM sem a classe .open para a transição de entrada rodar.
    requestAnimationFrame(() => overlay.classList.add('open'));
    okBtn.focus();
  });
}
