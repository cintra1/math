// Teclado numérico na tela. Retorna um elemento; não gerencia foco (botões tabindex -1).
import { h } from './dom.js';

export function createKeypad({ onKey, allowNegative = true, allowDecimal = false } = {}) {
  const emit = (key) => {
    if (typeof onKey === 'function') onKey(key);
  };

  const key = (label, value, extra = {}) => {
    const button = h('button', {
      type: 'button',
      class: `key${extra.class ? ' ' + extra.class : ''}`,
      tabindex: '-1',
      text: label,
      'aria-label': extra.aria || undefined,
    });
    // pointerdown responde na hora; click só vale para cliques sintéticos (teclado/AT, detail 0).
    button.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      emit(value);
    });
    button.addEventListener('mousedown', (e) => e.preventDefault());
    button.addEventListener('click', (e) => {
      if (e.detail === 0) emit(value);
    });
    return button;
  };

  const blank = () => h('span', { class: 'key-blank', 'aria-hidden': 'true' });

  const digits = [];
  for (let d = 1; d <= 9; d++) digits.push(key(String(d), String(d)));

  const bottomRow = [
    allowNegative ? key('−', '-', { aria: 'menos' }) : blank(),
    key('0', '0'),
    allowDecimal ? key(',', ',', { aria: 'vírgula' }) : blank(),
  ];

  return h('div', { class: 'keypad', role: 'group', 'aria-label': 'Teclado numérico' },
    digits,
    bottomRow,
    h('div', { class: 'keypad-actions' },
      key('⌫', 'Backspace', { class: 'key-back', aria: 'apagar' }),
      key('OK', 'Enter', { class: 'key-ok', aria: 'confirmar resposta' }),
    ),
  );
}
