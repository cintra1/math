// Tela de configuração da partida: modo, operação e dificuldade. Lembra a última escolha.
import { h, header, formatSeconds } from '../dom.js';
import { MODES, getMode } from '../../core/modes.js';
import { OPERATIONS, DIFFICULTIES } from '../../core/questions.js';
import { leaderboardKey } from '../../core/leaderboard.js';
import { formatNumber } from '../../core/format.js';

const PLAYABLE = MODES.filter((m) => !m.daily && m.id !== 'practice');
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

export function render(container, params, ctx) {
  const state = loadSetup(ctx, params || {});
  const modeButtons = new Map();
  const opButtons = new Map();
  const diffButtons = new Map();
  const bestEl = h('p', { class: 'hint', attrs: { 'aria-live': 'polite' } });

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

  const modeList = h('div', { class: 'choice-list', attrs: { role: 'group', 'aria-label': 'Modo de jogo' } },
    PLAYABLE.map((m) => {
      const btn = h('button', {
        type: 'button',
        class: 'choice',
        onclick: () => {
          state.mode = m.id;
          refresh();
        },
      },
        h('span', { class: 'choice-icon', 'aria-hidden': 'true', text: m.icon }),
        h('span', {},
          h('span', { class: 'choice-name', text: m.name }),
          h('span', { class: 'choice-desc', text: m.description }),
        ),
      );
      modeButtons.set(m.id, btn);
      return btn;
    }),
  );

  const chipGroup = (items, map, key) => h('div', { class: 'chips' },
    items.map((item) => {
      const btn = h('button', {
        type: 'button',
        class: 'chip',
        onclick: () => {
          state[key] = item.id;
          refresh();
        },
      }, item.label);
      map.set(item.id, btn);
      return btn;
    }),
  );

  const startButton = h('button', { type: 'button', class: 'btn primary block', onclick: start }, 'Começar');

  container.append(
    header('Jogar', { back: '#/' }),
    h('p', { class: 'group-title', text: 'Modo' }),
    modeList,
    h('p', { class: 'group-title', text: 'Operação' }),
    chipGroup(OPERATIONS, opButtons, 'op'),
    h('p', { class: 'group-title', text: 'Dificuldade' }),
    chipGroup(DIFFICULTIES, diffButtons, 'diff'),
    bestEl,
    startButton,
    h('p', { class: 'muted small center', text: 'Dica: pressione Enter para começar.' }),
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
