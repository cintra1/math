// Teclado numérico na tela (discador). Retorna um elemento; não gerencia foco (botões tabindex -1).
// Layout: grade 3×4 (1–9, linha de funções −, 0, ,) + tecla apagar em largura total + OK (.btn) abaixo.
import { h } from './dom.js';
import { icon } from './icons.js';

export function createKeypad({ onKey, allowNegative = true, allowDecimal = false } = {}) {
  const emit = (key) => {
    if (typeof onKey === 'function') onKey(key);
  };

  // extra.class: classes extras; extra.content: conteúdo (texto ou ícone); extra.aria: rótulo acessível.
  const key = (label, value, extra = {}) => {
    const button = h('button', {
      type: 'button',
      class: `key${extra.class ? ' ' + extra.class : ''}`,
      tabindex: '-1',
      'aria-label': extra.aria || undefined,
    }, extra.content ?? label);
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

  const blank = () => h('span', { class: 'key key-blank', 'aria-hidden': 'true' });

  const digits = [];
  for (let d = 1; d <= 9; d++) digits.push(key(String(d), String(d), { class: 'key-digit' }));

  const bottomRow = [
    allowNegative ? key('−', '-', { class: 'key-fn', aria: 'menos' }) : blank(),
    key('0', '0', { class: 'key-digit' }),
    allowDecimal ? key(',', ',', { class: 'key-fn', aria: 'vírgula' }) : blank(),
  ];

  const backspace = key('', 'Backspace', {
    class: 'key-fn key-back',
    aria: 'apagar',
    content: icon('delete-left', { size: 28 }),
  });

  const ok = h('button', {
    type: 'button',
    class: 'btn key-ok',
    tabindex: '-1',
    'aria-label': 'confirmar resposta',
    text: 'OK',
  });
  ok.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    emit('Enter');
  });
  ok.addEventListener('mousedown', (e) => e.preventDefault());
  ok.addEventListener('click', (e) => {
    if (e.detail === 0) emit('Enter');
  });

  return h('div', { class: 'keypad', role: 'group', 'aria-label': 'Teclado numérico' },
    h('div', { class: 'keypad-grid' }, digits, bottomRow),
    h('div', { class: 'keypad-actions' }, backspace, ok),
  );
}
