// Aviso curto em forma de pílula, no rodapé da tela. Um por vez; o novo substitui o anterior.
import { h } from './dom.js';

let current = null;
const reduceMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// showToast('Copiado!')
// showToast('Nova versão disponível', { action: { label: 'Atualizar', onClick }, duration: 0 })  // duration 0 = fica até fechar
export function showToast(message, { action = null, duration = 2500 } = {}) {
  hideToast();
  const el = h('div', { class: 'toast', role: 'status', 'aria-live': 'polite' },
    h('span', { class: 'toast-text', text: message }),
    action
      ? h('button', {
          type: 'button',
          class: 'toast-action',
          onclick: () => { hideToast(); action.onClick(); },
        }, action.label)
      : null,
  );
  document.body.append(el);
  // Entrada animada: a classe .open entra no quadro seguinte para a transição rodar.
  requestAnimationFrame(() => el.classList.add('open'));
  current = { el, timer: duration > 0 ? setTimeout(hideToast, duration) : 0 };
  return hideToast;
}

export function hideToast() {
  if (!current) return;
  clearTimeout(current.timer);
  const { el } = current;
  current = null;
  el.classList.remove('open');
  setTimeout(() => el.remove(), reduceMotion() ? 0 : 220);
}
