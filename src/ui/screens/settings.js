// Tela de configurações: aparência, som, vibração, teclado na tela e apagar dados. Rota '#/settings'.
import { h, header, clear, confirmDialog } from '../dom.js';
import { icon, iconTile } from '../icons.js';

const APPEARANCE_OPTIONS = [
  { id: 'auto', label: 'Automático' },
  { id: 'light', label: 'Claro' },
  { id: 'dark', label: 'Escuro' },
];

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

function segmented(label, options, current, onPick) {
  return h('div', { class: 'segmented', role: 'group', 'aria-label': label },
    options.map((opt) => h('button', {
      type: 'button',
      'aria-pressed': opt.id === current ? 'true' : 'false',
      onclick: () => onPick(opt.id),
      text: opt.label,
    })),
  );
}

// Linha com interruptor iOS. onChange recebe o novo valor; a tela não é redesenhada (mantém o foco).
function switchCell({ title, tile = null, checked, onChange }) {
  const input = h('input', { type: 'checkbox', role: 'switch', class: 'switch' });
  input.checked = checked;
  input.addEventListener('change', () => onChange(input.checked));
  return h('label', { class: 'cell p2-switch' },
    tile ? iconTile(tile[0], tile[1]) : null,
    h('span', { class: 'cell-text' }, h('span', { class: 'cell-title', text: title })),
    input,
  );
}

export function render(container, params, ctx) {
  const hasVibrate = typeof navigator !== 'undefined' && 'vibrate' in navigator;
  const area = h('div', { class: 'settings-page' });

  const draw = () => {
    const s = ctx.settings.get();
    clear(area);

    const testBtn = h('button', {
      type: 'button',
      class: 'cell p2-action',
      disabled: s.sound ? null : true,
      onclick: () => ctx.feedback.correct(),
    }, 'Testar som');

    area.append(
      h('section', { class: 'group' },
        h('h2', { class: 'group-header', text: 'Aparência' }),
        h('div', { class: 'list' },
          h('div', { class: 'p2-row' },
            segmented('Aparência', APPEARANCE_OPTIONS, s.appearance, (id) => {
              ctx.settings.set({ appearance: id });
              ctx.applyTheme();
              draw();
            }),
          ),
        ),
      ),
      h('section', { class: 'group' },
        h('h2', { class: 'group-header', text: 'Jogo' }),
        h('div', { class: 'list' },
          switchCell({
            title: 'Efeitos sonoros',
            tile: ['speaker', 'pink'],
            checked: s.sound,
            onChange: (checked) => {
              ctx.settings.set({ sound: checked });
              testBtn.disabled = !checked;
            },
          }),
          hasVibrate
            ? switchCell({
                title: 'Vibração ao errar',
                tile: ['vibrate', 'orange'],
                checked: s.vibration,
                onChange: (checked) => ctx.settings.set({ vibration: checked }),
              })
            : null,
          testBtn,
        ),
      ),
      h('section', { class: 'group' },
        h('h2', { class: 'group-header', text: 'Teclado na tela' }),
        h('div', { class: 'list' },
          h('div', { class: 'p2-row' },
            segmented('Teclado na tela', KEYPAD_OPTIONS, s.keypad, (id) => {
              ctx.settings.set({ keypad: id });
              draw();
            }),
          ),
        ),
        h('p', {
          class: 'group-footer',
          text: 'Automático mostra o teclado só em telas de toque. O teclado físico funciona sempre.',
        }),
      ),
      ...(ctx.cloud?.enabled ? [h('section', { class: 'group' },
        h('h2', { class: 'group-header', text: 'Nuvem' }),
        h('p', {
          class: 'group-footer',
          text: ctx.sync.state() === 'offline'
            ? 'Sem conexão agora. Seu progresso e recordes ficam neste aparelho e sobem quando voltar a internet.'
            : 'Seu progresso, recordes e configurações são salvos na nuvem e entram no ranking global. A conta é anônima, ligada a este aparelho.',
        }),
      )] : []),
      h('section', { class: 'group' },
        h('h2', { class: 'group-header', text: 'Dados' }),
        h('div', { class: 'list' },
          h('button', {
            type: 'button',
            class: 'cell p2-danger',
            onclick: async () => {
              const ok = await confirmDialog(
                ctx.cloud?.enabled
                  ? 'Apagar todos os dados? Recordes, progresso, estatísticas e configurações serão removidos daqui e da nuvem, inclusive do ranking global.'
                  : 'Apagar todos os dados? Recordes, progresso, estatísticas e configurações serão removidos.',
                { okLabel: 'Apagar tudo', cancelLabel: 'Cancelar', danger: true },
              );
              if (!ok) return;
              if (ctx.cloud?.enabled) await ctx.cloud.deleteMine().catch(() => {});
              clearAppData();
              location.reload();
            },
          },
            icon('trash', { size: 20 }),
            h('span', { class: 'cell-text' }, h('span', { class: 'cell-title', text: 'Apagar todos os dados' })),
          ),
        ),
      ),
      h('div', { class: 'p2-footer' },
        h('span', { class: 't-footnote', text: 'Fibo' }),
        h('span', { class: 't-caption', text: 'Funciona offline' }),
      ),
    );
  };

  container.append(header('Configurações', { back: '#/', backLabel: 'Início' }), area);
  draw();
  return undefined;
}
