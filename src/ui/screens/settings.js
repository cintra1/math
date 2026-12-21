// Tela de configurações: som, vibração, teclado na tela e apagar dados. Rota '#/settings'.
import { h, header, clear, confirmDialog } from '../dom.js';

const KEYPAD_OPTIONS = [
  { id: 'auto', label: 'Automático' },
  { id: 'always', label: 'Sempre' },
  { id: 'never', label: 'Nunca' },
];

// Remove todas as chaves do app (prefixo 'mathsprint:') do localStorage. Best-effort.
function clearAppData() {
  try {
    const store = globalThis.localStorage;
    const keys = [];
    for (let i = 0; i < store.length; i++) {
      const key = store.key(i);
      if (key && key.startsWith('mathsprint:')) keys.push(key);
    }
    for (const key of keys) store.removeItem(key);
  } catch {
    // sem localStorage: nada a apagar
  }
}

function switchRow({ label, checked, disabled = false, onToggle }) {
  return h('button', {
    type: 'button',
    role: 'switch',
    class: 'switch-row',
    attrs: { 'aria-checked': checked ? 'true' : 'false', 'aria-disabled': disabled ? 'true' : null },
    disabled: disabled ? true : null,
    onclick: onToggle,
  },
    h('span', { class: 'switch-label', text: label }),
    h('span', { class: `switch-track${checked ? ' on' : ''}`, attrs: { 'aria-hidden': 'true' } },
      h('span', { class: 'switch-thumb' }),
    ),
  );
}

export function render(container, params, ctx) {
  const hasVibrate = typeof navigator !== 'undefined' && 'vibrate' in navigator;
  const area = h('div', { class: 'stack' });

  const draw = () => {
    const s = ctx.settings.get();
    clear(area);
    area.append(
      h('section', { class: 'stack' },
        h('h2', { class: 'group-title', text: 'Sons e vibração' }),
        switchRow({
          label: 'Efeitos sonoros',
          checked: s.sound,
          onToggle: () => { ctx.settings.set({ sound: !s.sound }); draw(); },
        }),
        hasVibrate
          ? switchRow({
              label: 'Vibração ao errar',
              checked: s.vibration,
              onToggle: () => { ctx.settings.set({ vibration: !s.vibration }); draw(); },
            })
          : null,
        h('div', { class: 'actions' },
          h('button', {
            type: 'button',
            class: 'btn ghost block',
            disabled: s.sound ? null : true,
            onclick: () => ctx.feedback.correct(),
          }, 'Testar som'),
        ),
      ),
      h('section', { class: 'stack' },
        h('h2', { class: 'group-title', text: 'Teclado na tela' }),
        h('p', {
          class: 'muted',
          text: 'Automático mostra o teclado só em telas de toque. O teclado físico funciona sempre.',
        }),
        h('div', { class: 'chips', role: 'group', 'aria-label': 'Teclado na tela' },
          KEYPAD_OPTIONS.map((opt) => h('button', {
            type: 'button',
            class: `chip${opt.id === s.keypad ? ' selected' : ''}`,
            'aria-pressed': opt.id === s.keypad ? 'true' : 'false',
            onclick: () => { ctx.settings.set({ keypad: opt.id }); draw(); },
            text: opt.label,
          })),
        ),
      ),
      h('section', { class: 'stack' },
        h('h2', { class: 'group-title', text: 'Dados' }),
        h('button', {
          type: 'button',
          class: 'btn danger block',
          onclick: async () => {
            const ok = await confirmDialog(
              'Apagar todos os dados? Recordes, progresso, estatísticas e configurações serão removidos.',
              { okLabel: 'Apagar tudo', cancelLabel: 'Cancelar', danger: true },
            );
            if (!ok) return;
            clearAppData();
            location.reload();
          },
        }, 'Apagar todos os dados'),
      ),
    );
  };

  container.append(header('Configurações', { back: '#/' }), area);
  draw();
  return undefined;
}
