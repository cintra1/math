// Ranking local: filtros por modo, operação e dificuldade; top 10 por combinação.
import { h, header, formatSeconds, clear } from '../dom.js';
import { MODES, getMode } from '../../core/modes.js';
import { OPERATIONS, DIFFICULTIES } from '../../core/questions.js';
import { leaderboardKey } from '../../core/leaderboard.js';
import { todayKey } from '../../core/rng.js';
import { formatNumber } from '../../core/format.js';

const MODE_OPTIONS = MODES.filter((m) => m.id !== 'practice');

function resolveState(params, ctx) {
  const saved = ctx.storage.get('lastSetup', null) || {};
  const pick = (list, value, fallback) => (list.some((x) => x.id === value) ? value : fallback);
  return {
    mode: pick(MODE_OPTIONS, params.mode ?? saved.mode, 'sprint'),
    op: pick(OPERATIONS, params.op ?? saved.op, 'mixed'),
    diff: pick(DIFFICULTIES, params.diff ?? saved.diff, 'medium'),
  };
}

function filterField(id, label, options, value, onChange) {
  const select = h('select', { class: 'input', id, onchange: (e) => onChange(e.target.value) });
  for (const [optValue, optLabel] of options) {
    const option = h('option', { value: optValue, text: optLabel });
    if (optValue === value) option.selected = true;
    select.append(option);
  }
  return h('div', { class: 'field' }, h('label', { for: id, text: label }), select);
}

function formatDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function render(container, params, ctx) {
  const state = resolveState(params || {}, ctx);
  const body = h('div', { class: 'stack' });

  const opField = filterField('rank-op', 'Operação',
    OPERATIONS.map((o) => [o.id, o.label]), state.op,
    (v) => { state.op = v; changed(); });
  const diffField = filterField('rank-diff', 'Dificuldade',
    DIFFICULTIES.map((d) => [d.id, d.label]), state.diff,
    (v) => { state.diff = v; changed(); });
  const modeField = filterField('rank-mode', 'Modo',
    MODE_OPTIONS.map((m) => [m.id, `${m.icon} ${m.name}`]), state.mode,
    (v) => { state.mode = v; changed(); });

  const filters = h('div', { class: 'filters' }, modeField, opField, diffField);

  function isDaily() {
    return getMode(state.mode)?.daily === true;
  }

  function updateHash() {
    const query = isDaily()
      ? new URLSearchParams({ mode: state.mode })
      : new URLSearchParams({ mode: state.mode, op: state.op, diff: state.diff });
    history.replaceState(null, '', `#/ranking?${query.toString()}`);
  }

  function changed() {
    opField.style.display = isDaily() ? 'none' : '';
    diffField.style.display = isDaily() ? 'none' : '';
    updateHash();
    draw();
  }

  function heading(mode) {
    if (mode.daily) return `${mode.icon} Desafio de hoje · ${formatDate(new Date().toISOString())}`;
    const op = OPERATIONS.find((o) => o.id === state.op);
    const diff = DIFFICULTIES.find((d) => d.id === state.diff);
    return `${mode.icon} ${mode.name} · ${op.label} · ${diff.label}`;
  }

  function draw() {
    clear(body);
    const mode = getMode(state.mode);
    const key = mode.daily
      ? leaderboardKey('daily', null, null, todayKey())
      : leaderboardKey(state.mode, state.op, state.diff, null);
    const entries = ctx.leaderboard.list(key);
    const byTime = mode.rankBy === 'time';

    body.append(h('p', { class: 'hint', text: heading(mode) }));

    if (entries.length === 0) {
      body.append(h('p', { class: 'empty', text: 'Nenhum recorde ainda — seja o primeiro!' }));
      return;
    }

    body.append(h('div', { class: 'table-wrap' },
      h('table', { class: 'table' },
        h('thead', {},
          h('tr', {},
            h('th', { text: '#' }),
            h('th', { text: 'Nome' }),
            h('th', { class: 'num', text: byTime ? 'Tempo' : 'Pontos' }),
            h('th', { class: 'num', text: 'Acertos' }),
            h('th', { text: 'Data' }),
          ),
        ),
        h('tbody', {},
          entries.map((entry, i) => h('tr', {},
            h('td', { class: `rank-pos${i < 3 ? ' top' : ''}`, text: String(i + 1) }),
            h('td', { text: entry.name }),
            h('td', { class: 'num', text: byTime ? formatSeconds(entry.value) : formatNumber(entry.value) }),
            h('td', { class: 'num', text: String(entry.correct ?? 0) }),
            h('td', { text: formatDate(entry.date) }),
          )),
        ),
      ),
    ));
  }

  container.append(
    header('Ranking', { back: '#/' }),
    filters,
    body,
  );

  opField.style.display = isDaily() ? 'none' : '';
  diffField.style.display = isDaily() ? 'none' : '';
  updateHash();
  draw();
}
