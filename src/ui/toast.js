// Aviso curto no rodapé da tela. Um por vez; o novo substitui o anterior.
import { h } from './dom.js';

let current = null;

// showToast('Copiado!')
// showToast('Nova versão disponível', { action: { label: 'Atualizar', onClick }, duration: 0 })  // duration 0 = fica até fechar
export function showToast(message, { action = null, duration = 2500 } = {}) {
  hideToast();
  const el = h('div', { class: 'toast', role: 'status', 'aria-live': 'polite' },
    h('span', { class: 'toast-text', text: message }),
    action
      ? h('button', {
          type: 'button',
          class: 'btn primary toast-action',
          onclick: () => { hideToast(); action.onClick(); },
        }, action.label)
      : null,
  );
  document.body.append(el);
  current = { el, timer: duration > 0 ? setTimeout(hideToast, duration) : 0 };
  return hideToast;
}

export function hideToast() {
  if (!current) return;
  clearTimeout(current.timer);
  current.el.remove();
  current = null;
}
