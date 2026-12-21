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
export function confirmDialog(message, { okLabel = 'Confirmar', cancelLabel = 'Cancelar', danger = false } = {}) {
  return new Promise((resolve) => {
    const prevFocus = document.activeElement;
    const onRoute = () => close(false); // ex.: a partida terminou enquanto o diálogo estava aberto
    const close = (value) => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('routechange', onRoute);
      overlay.remove();
      if (prevFocus && prevFocus.focus) prevFocus.focus();
      resolve(value);
    };
    const onKey = (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); close(false); }
      else if (e.key === 'Enter') { e.preventDefault(); close(true); }
      else if (e.key !== 'Tab') e.preventDefault();
    };
    const okBtn = h('button', { type: 'button', class: `btn ${danger ? 'danger' : 'primary'}`, onclick: () => close(true) }, okLabel);
    const overlay = h('div', { class: 'dialog-backdrop', onclick: (e) => { if (e.target === overlay) close(false); } },
      h('div', { class: 'dialog', role: 'alertdialog', 'aria-modal': 'true', 'aria-label': message },
        h('p', { class: 'dialog-text', text: message }),
        h('div', { class: 'dialog-actions' },
          h('button', { type: 'button', class: 'btn ghost', onclick: () => close(false) }, cancelLabel),
          okBtn,
        ),
      ),
    );
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('routechange', onRoute);
    document.body.append(overlay);
    okBtn.focus();
  });
}
