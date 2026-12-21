// Ranking: global (nuvem) quando configurado, senão local. Filtros por modo, operação e dificuldade; pódio para o top 3 e lista para o resto (top 10).
import { h, header, formatSeconds, clear } from '../dom.js';
import { icon } from '../icons.js';
import { MODES, getMode } from '../../core/modes.js';
import { OPERATIONS, DIFFICULTIES } from '../../core/questions.js';
import { leaderboardKey } from '../../core/leaderboard.js';
import { todayKey } from '../../core/rng.js';
import { formatNumber } from '../../core/format.js';

const MODE_OPTIONS = MODES.filter((m) => m.id !== 'practice');
const PODIUM_SIZE = 3;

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
      btn.setAttribute('aria-pressed', id === value() ? 'true' : 'false');
    }
  };
  const el = h('div', { class: 'filter' },
    h('p', { class: 'filter-label', text: label }),
    h('div', { class: 'pill-row', attrs: { role: 'group', 'aria-label': label } },
      options.map(([id, text]) => {
        const btn = h('button', {
          type: 'button',
          class: 'pill',
          onclick: () => onPick(id),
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

// Pódio: 2º à esquerda, 1º no centro (mais alto), 3º à direita. Lugares vazios mantêm a coluna.
function podium(top, byTime) {
  const order = [1, 0, 2]; // índices em `top` na ordem visual
  const valueOf = (entry) => (byTime ? formatSeconds(entry.value) : formatNumber(entry.value));
  return h('div', { class: 'podium', attrs: { 'aria-label': 'Pódio' } },
    order.map((idx) => {
      const entry = top[idx];
      if (!entry) return h('span', { class: 'podium-empty', 'aria-hidden': 'true' });
      return h('div', { class: 'podium-place', dataset: { rank: String(idx + 1) } },
        h('span', { class: entry.mine ? 'podium-name is-mine' : 'podium-name', text: entry.name || 'Anônimo' }),
        h('span', { class: 'podium-value', text: valueOf(entry) }),
        h('span', { class: 'micro podium-sub', text: `${formatDate(entry.date)} · ${entry.correct ?? 0} acertos` }),
      );
    }),
  );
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

  // Dificuldade: controle de 3 posições (slider3), como na tela de jogar.
  const diffControl = h('div', { class: 'slider3', role: 'group', 'aria-label': 'Dificuldade' });
  const diffButtons = new Map();
  for (const d of DIFFICULTIES) {
    const btn = h('button', {
      type: 'button',
      onclick: () => {
        state.diff = d.id;
        changed();
      },
    }, d.label);
    diffButtons.set(d.id, btn);
    diffControl.append(btn);
  }
  const syncDiff = () => {
    const index = Math.max(0, DIFFICULTIES.findIndex((d) => d.id === state.diff));
    diffControl.style.setProperty('--idx', String(index));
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

  let drawSeq = 0;

  function draw() {
    const mode = getMode(state.mode);
    const key = mode.daily
      ? leaderboardKey('daily', null, null, todayKey())
      : leaderboardKey(state.mode, state.op, state.diff, null);
    if (!ctx.leaderboard.cloud) {
      drawEntries(mode, ctx.leaderboard.list(key), 'local');
      return;
    }
    // Global: mostra "carregando" e troca pela lista quando chegar (ignora respostas de filtros antigos).
    const seq = ++drawSeq;
    clear(body);
    body.append(h('p', { class: 'muted ranking-note', text: 'Carregando ranking global…', attrs: { role: 'status' } }));
    ctx.leaderboard.fetchTop(key, mode.rankBy).then(({ entries, source }) => {
      if (seq === drawSeq) drawEntries(mode, entries, source);
    });
  }

  function drawEntries(mode, entries, source) {
    clear(body);
    const byTime = mode.rankBy === 'time';
    if (ctx.leaderboard.cloud) {
      body.append(h('p', {
        class: 'muted ranking-note',
        text: source === 'cloud' ? 'Ranking global · todos os jogadores' : 'Sem conexão: mostrando seus recordes neste aparelho.',
      }));
    }

    if (entries.length === 0) {
      body.append(h('div', { class: 'empty-state' },
        icon('trophy', { size: 44 }),
        h('p', { class: 'empty-title', text: 'Nenhum recorde ainda' }),
        h('p', { class: 'muted', text: 'Jogue esta combinação e seja o primeiro.' }),
      ));
      return;
    }

    const top = entries.slice(0, PODIUM_SIZE);
    const rest = entries.slice(PODIUM_SIZE);
    body.append(h('section', { class: 'ranking-block' },
      h('h2', { class: 'micro ranking-title', text: heading(mode) }),
      podium(top, byTime),
    ));
    if (rest.length > 0) {
      body.append(h('section', { class: 'group' },
        h('ol', { class: 'list rank-list', attrs: { 'aria-label': 'Demais colocações' } },
          rest.map((entry, i) => h('li', { class: entry.mine ? 'cell rank-row is-mine' : 'cell rank-row' },
            h('span', { class: 'rank-pos', text: String(i + PODIUM_SIZE + 1) }),
            h('span', { class: 'cell-text' },
              h('span', { class: 'cell-title', text: entry.name || 'Anônimo' }),
              h('span', { class: 'cell-subtitle', text: `${formatDate(entry.date)} · ${entry.correct ?? 0} acertos` }),
            ),
            h('span', { class: 'cell-detail rank-value', text: byTime ? formatSeconds(entry.value) : formatNumber(entry.value) }),
          )),
        ),
      ));
    }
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
