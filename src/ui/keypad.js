// Teclado numérico na tela, no estilo do discador do iPhone. Retorna um elemento; não gerencia foco (teclas tabindex -1).
// Grade 3×4: 1–9 / [−|,|vazio] 0 [apagar]. Com decimal e negativo ativos, ',' vai ao lado do OK.
// Tamanhos de tecla acompanham a altura da tela (clamp com dvh), para caber sem rolagem.
// Teclas levam .press (encolhem ao toque); OK é .btn.brand.key-ok (CTA de marca).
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
      class: `key press${extra.class ? ' ' + extra.class : ''}`,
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

  // Casa inferior esquerda: '−' se negativo é permitido; senão ',' se decimal; senão vazia.
  let leftSlot = blank();
  if (allowNegative) leftSlot = key('−', '-', { class: 'key-fn', aria: 'menos' });
  else if (allowDecimal) leftSlot = key(',', ',', { class: 'key-fn', aria: 'vírgula' });

  const zero = key('0', '0', { class: 'key-digit' });

  const backspace = key('', 'Backspace', {
    class: 'key-fn key-back',
    aria: 'apagar',
    content: icon('delete-left', { size: 26 }),
  });

  // Com as duas teclas ativas, a vírgula fica ao lado do OK (a casa esquerda já é o '−').
  const extraDecimal = allowNegative && allowDecimal
    ? key(',', ',', { class: 'key-extra', aria: 'vírgula' })
    : null;

  const ok = h('button', {
    type: 'button',
    class: 'btn brand key-ok press',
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
    h('div', { class: 'keypad-grid' }, digits, leftSlot, zero, backspace),
    h('div', { class: 'keypad-actions' }, extraDecimal, ok),
  );
}
