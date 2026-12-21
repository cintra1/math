// Ranking local: filtros por modo, operação e dificuldade; top 10 por combinação.
import { h, header, formatSeconds, clear } from '../dom.js';
import { icon } from '../icons.js';
import { MODES, getMode } from '../../core/modes.js';
import { OPERATIONS, DIFFICULTIES } from '../../core/questions.js';
import { leaderboardKey } from '../../core/leaderboard.js';
import { todayKey } from '../../core/rng.js';
import { formatNumber } from '../../core/format.js';

const MODE_OPTIONS = MODES.filter((m) => m.id !== 'practice');
const TOP_CLASS = ['gold', 'silver', 'bronze'];

function resolveState(params, ctx) {
  const saved = ctx.storage.get('lastSetup', null) || {};
  const pick = (list, value, fallback) => (list.some((x) => x.id === value) ? value : fallback);
  return {
    mode: pick(MODE_OPTIONS, params.mode ?? saved.mode, 'sprint'),
    op: pick(OPERATIONS, params.op ?? saved.op, 'mixed'),
    diff: pick(DIFFICULTIES, params.diff ?? saved.diff, 'medium'),
  };
}

// Fileira de pílulas roláveis (uma escolha). Retorna { el, sync } para marcar a escolha atual.
function pillRow(label, options, current, onPick) {
  const buttons = new Map();
  const sync = (value) => {
    for (const [id, btn] of buttons) {
      const on = id === value();
      btn.classList.toggle('selected', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  };
  const el = h('div', { class: 'filter' },
    h('p', { class: 'filter-label', text: label }),
    h('div', { class: 'pill-row', attrs: { role: 'group', 'aria-label': label } },
      options.map(([id, text]) => {
        const btn = h('button', {
          type: 'button',
          class: 'chip',
          onclick: () => {
            onPick(id);
          },
        }, text);
        buttons.set(id, btn);
        return btn;
      }),
    ),
  );
  sync(current);
  return { el, sync };
}

function formatDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function render(container, params, ctx) {
  const state = resolveState(params || {}, ctx);
  const body = h('div', { class: 'stack' });

  const modePill = pillRow('Modo', MODE_OPTIONS.map((m) => [m.id, m.name]), () => state.mode, (v) => {
    state.mode = v;
    changed();
  });
  const opPill = pillRow('Operação', OPERATIONS.map((o) => [o.id, o.label]), () => state.op, (v) => {
    state.op = v;
    changed();
  });

  // Dificuldade: controle segmentado.
  const diffButtons = new Map();
  const diffControl = h('div', { class: 'segmented', attrs: { role: 'group', 'aria-label': 'Dificuldade' } },
    DIFFICULTIES.map((d) => {
      const btn = h('button', {
        type: 'button',
        onclick: () => {
          state.diff = d.id;
          changed();
        },
      }, d.label);
      diffButtons.set(d.id, btn);
      return btn;
    }),
  );
  const syncDiff = () => {
    for (const [id, btn] of diffButtons) btn.setAttribute('aria-pressed', String(id === state.diff));
  };
  syncDiff();
  const diffField = h('div', { class: 'filter' },
    h('p', { class: 'filter-label', text: 'Dificuldade' }),
    diffControl,
  );

  const filters = h('div', { class: 'filters' }, modePill.el, opPill.el, diffField);

  function isDaily() {
    return getMode(state.mode)?.daily === true;
  }

  function updateHash() {
    const query = isDaily()
      ? new URLSearchParams({ mode: state.mode })
      : new URLSearchParams({ mode: state.mode, op: state.op, diff: state.diff });
    ctx.replaceRoute(`#/ranking?${query.toString()}`);
  }

  function changed() {
    modePill.sync(() => state.mode);
    opPill.sync(() => state.op);
    syncDiff();
    opPill.el.style.display = isDaily() ? 'none' : '';
    diffField.style.display = isDaily() ? 'none' : '';
    updateHash();
    draw();
  }

  function heading(mode) {
    if (mode.daily) return `Desafio de hoje · ${formatDate(new Date().toISOString())}`;
    const op = OPERATIONS.find((o) => o.id === state.op);
    const diff = DIFFICULTIES.find((d) => d.id === state.diff);
    return `${mode.name} · ${op.label} · ${diff.label}`;
  }

  function draw() {
    clear(body);
    const mode = getMode(state.mode);
    const key = mode.daily
      ? leaderboardKey('daily', null, null, todayKey())
      : leaderboardKey(state.mode, state.op, state.diff, null);
    const entries = ctx.leaderboard.list(key);
    const byTime = mode.rankBy === 'time';

    if (entries.length === 0) {
      body.append(h('div', { class: 'empty-state' },
        icon('trophy', { size: 44 }),
        h('p', { class: 'empty-title', text: 'Nenhum recorde ainda' }),
        h('p', { class: 'muted', text: 'Jogue esta combinação e seja o primeiro.' }),
      ));
      return;
    }

    body.append(h('section', { class: 'group' },
      h('h2', { class: 'group-header', text: heading(mode) }),
      h('ol', { class: 'list rank-list', attrs: { 'aria-label': 'Classificação' } },
        entries.map((entry, i) => h('li', { class: 'cell rank-row' },
          h('span', { class: `rank-pos${i < 3 ? ` ${TOP_CLASS[i]}` : ''}`, text: String(i + 1) }),
          h('span', { class: 'cell-text' },
            h('span', { class: 'cell-title', text: entry.name || 'Anônimo' }),
            h('span', { class: 'cell-subtitle', text: `${formatDate(entry.date)} · ${entry.correct ?? 0} acertos` }),
          ),
          h('span', { class: 'cell-detail rank-value', text: byTime ? formatSeconds(entry.value) : formatNumber(entry.value) }),
        )),
      ),
    ));
  }

  container.append(
    header('Ranking', { back: '#/', backLabel: 'Início' }),
    filters,
    body,
  );

  opPill.el.style.display = isDaily() ? 'none' : '';
  diffField.style.display = isDaily() ? 'none' : '';
  updateHash();
  draw();
}
