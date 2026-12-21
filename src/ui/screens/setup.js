// Tela de configuração da partida: modo e operação em listas com check, dificuldade em segmentado.
// Lembra a última escolha. Enter começa a partida.
import { h, header, formatSeconds } from '../dom.js';
import { icon, iconTile, MODE_ICON, OPERATION_ICON } from '../icons.js';
import { MODES, getMode } from '../../core/modes.js';
import { OPERATIONS, DIFFICULTIES } from '../../core/questions.js';
import { leaderboardKey } from '../../core/leaderboard.js';
import { formatNumber } from '../../core/format.js';

const PLAYABLE = MODES.filter((m) => !m.daily && m.id !== 'practice');
// Subtítulos curtos para a lista (cabem em uma ou duas linhas); os modos mantêm a descrição completa.
const SHORT_DESCRIPTION = {
  sprint: '60 s para acertar o máximo',
  survival: '3 vidas, o tempo encolhe',
  timeattack: '20 contas, cada erro custa 5 s',
  truefalse: '60 s, certo ou errado',
  hidden: 'Ache o número que falta',
};
const DEFAULT_SETUP = { mode: 'sprint', op: 'mixed', diff: 'medium' };

function has(list, id) {
  return list.some((item) => item.id === id);
}

function loadSetup(ctx, params) {
  const saved = ctx.storage.get('lastSetup', null);
  const base = { ...DEFAULT_SETUP, ...(saved && typeof saved === 'object' ? saved : {}) };
  let mode = has(PLAYABLE, base.mode) ? base.mode : DEFAULT_SETUP.mode;
  if (has(PLAYABLE, params.mode)) mode = params.mode;
  return {
    mode,
    op: has(OPERATIONS, base.op) ? base.op : DEFAULT_SETUP.op,
    diff: has(DIFFICULTIES, base.diff) ? base.diff : DEFAULT_SETUP.diff,
  };
}

function setPressed(el, on) {
  el.classList.toggle('selected', on);
  el.setAttribute('aria-pressed', on ? 'true' : 'false');
}

// Célula de escolha: tile opcional, título, subtítulo opcional e check (visível só quando selecionada).
function choiceCell({ tile = null, title, subtitle = null, onPick }) {
  return h('button', { type: 'button', class: 'cell', onclick: onPick },
    tile ? iconTile(tile[0], tile[1]) : null,
    h('span', { class: 'cell-text' },
      h('span', { class: 'cell-title', text: title }),
      subtitle ? h('span', { class: 'cell-subtitle', text: subtitle }) : null,
    ),
    h('span', { class: 'cell-accessory' }, icon('check', { size: 20 })),
  );
}

export function render(container, params, ctx) {
  const state = loadSetup(ctx, params || {});
  const modeButtons = new Map();
  const opButtons = new Map();
  const diffButtons = new Map();
  const bestEl = h('p', { class: 'group-footer', attrs: { 'aria-live': 'polite' } });

  function bestText() {
    const mode = getMode(state.mode);
    const best = ctx.leaderboard.personalBest(leaderboardKey(state.mode, state.op, state.diff, null));
    if (best === null) return 'Ainda sem recorde nesta combinação. Bata o primeiro!';
    const value = mode.rankBy === 'time' ? formatSeconds(best) : `${formatNumber(best)} pontos`;
    return `Seu recorde nesta combinação: ${value}`;
  }

  function refresh() {
    for (const [id, btn] of modeButtons) setPressed(btn, id === state.mode);
    for (const [id, btn] of opButtons) setPressed(btn, id === state.op);
    for (const [id, btn] of diffButtons) setPressed(btn, id === state.diff);
    bestEl.textContent = bestText();
  }

  function start() {
    ctx.storage.set('lastSetup', { mode: state.mode, op: state.op, diff: state.diff });
    ctx.navigate(`#/game?mode=${state.mode}&op=${state.op}&diff=${state.diff}`);
  }

  const modeList = h('div', { class: 'list', attrs: { role: 'group', 'aria-label': 'Modo de jogo' } },
    PLAYABLE.map((m) => {
      const btn = choiceCell({
        tile: MODE_ICON[m.id],
        title: m.name,
        subtitle: SHORT_DESCRIPTION[m.id] ?? m.description,
        onPick: () => {
          state.mode = m.id;
          refresh();
        },
      });
      modeButtons.set(m.id, btn);
      return btn;
    }),
  );

  const opList = h('div', { class: 'list', attrs: { role: 'group', 'aria-label': 'Operação' } },
    OPERATIONS.map((o) => {
      const btn = choiceCell({
        tile: OPERATION_ICON[o.id],
        title: o.label,
        onPick: () => {
          state.op = o.id;
          refresh();
        },
      });
      opButtons.set(o.id, btn);
      return btn;
    }),
  );

  const diffControl = h('div', { class: 'segmented', attrs: { role: 'group', 'aria-label': 'Dificuldade' } },
    DIFFICULTIES.map((d) => {
      const btn = h('button', {
        type: 'button',
        onclick: () => {
          state.diff = d.id;
          refresh();
        },
      }, d.label);
      diffButtons.set(d.id, btn);
      return btn;
    }),
  );

  const startButton = h('button', { type: 'button', class: 'btn large', onclick: start }, 'Começar');

  container.append(
    header('Jogar', { back: '#/', backLabel: 'Início' }),
    h('section', { class: 'group' },
      h('h2', { class: 'group-header', text: 'Modo' }),
      modeList,
    ),
    h('section', { class: 'group' },
      h('h2', { class: 'group-header', text: 'Operação' }),
      opList,
    ),
    h('section', { class: 'group' },
      h('h2', { class: 'group-header', text: 'Dificuldade' }),
      diffControl,
      bestEl,
    ),
    h('div', { class: 'setup-foot' },
      startButton,
      h('p', { class: 'setup-hint', text: 'Pressione Enter para começar.' }),
    ),
  );

  refresh();

  const onKey = (e) => {
    if (e.key !== 'Enter' || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.target instanceof Element && e.target.closest('a')) return;
    e.preventDefault();
    start();
  };
  document.addEventListener('keydown', onKey);
  return () => document.removeEventListener('keydown', onKey);
}
