// Tela de resultado: números da partida, registro no ranking, revisão de erros e ações.
import { h, header, formatMs, formatSeconds } from '../dom.js';
import { icon } from '../icons.js';
import { getMode } from '../../core/modes.js';
import { leaderboardKey } from '../../core/leaderboard.js';
import { formatNumber } from '../../core/format.js';
import { OPERATIONS, DIFFICULTIES } from '../../core/questions.js';
import { shareText } from '../../core/share.js';
import { showToast } from '../toast.js';

const MAX_NAME = 16;
const TIMEOUT_MARK = '\u23F1'; // valor de resposta que o motor grava quando o tempo da questão acaba

function givenLabel(result, given) {
  if (given === '') return 'pulou';
  if (given === TIMEOUT_MARK) return 'tempo esgotado';
  if (result.modeId === 'truefalse') {
    if (given === '1') return 'Verdadeiro';
    if (given === '0') return 'Falso';
  }
  return given;
}

function correctLabel(result, answer) {
  if (result.modeId === 'truefalse') return answer === 1 ? 'Verdadeiro' : 'Falso';
  return formatNumber(answer);
}

function metric(value, label, primary = false) {
  return h('div', { class: `metric${primary ? ' primary' : ''}` },
    h('span', { class: 'metric-value', text: value }),
    h('span', { class: 'metric-label', text: label }),
  );
}

function rankingHash(result) {
  if (result.modeId === 'daily') return '#/ranking?mode=daily';
  return `#/ranking?mode=${result.modeId}&op=${result.operation}&diff=${result.difficulty}`;
}

function labelsOf(result) {
  return {
    operation: OPERATIONS.find((o) => o.id === result.operation)?.label ?? String(result.operation),
    difficulty: DIFFICULTIES.find((d) => d.id === result.difficulty)?.label ?? String(result.difficulty),
  };
}

// Compartilhar: nativo (se houver) → área de transferência + toast → textarea selecionada.
async function shareResult(text, anchor) {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ text });
      return;
    } catch (err) {
      if (err?.name === 'AbortError') return;
      // falha que não é cancelamento: cai para a cópia
    }
  }
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      showToast('Resultado copiado!');
      return;
    } catch {
      // sem permissão: cai para o campo de texto
    }
  }
  showShareBox(text, anchor);
}

function showShareBox(text, anchor) {
  const existing = anchor.parentNode?.querySelector('.share-box');
  if (existing) existing.remove();
  const box = h('textarea', {
    class: 'share-box',
    readonly: true,
    rows: 4,
    'aria-label': 'Texto do resultado para copiar',
  });
  box.value = text;
  anchor.after(box);
  box.focus();
  box.select();
}

function replayHash(result) {
  if (result.modeId === 'daily') return '#/game?mode=daily';
  return `#/game?mode=${result.modeId}&op=${result.operation}&diff=${result.difficulty}`;
}

export function render(container, params, ctx) {
  const last = ctx.lastResult;
  if (!last || !last.result) {
    ctx.navigate('#/');
    return;
  }
  const { result } = last;
  const mode = getMode(result.modeId) ?? last.mode;
  const byTime = result.rankBy === 'time';
  const key = leaderboardKey(result.modeId, result.operation, result.difficulty, result.dateKey);

  // Recorde calculado uma única vez por partida (voltar a esta tela não muda o resultado).
  if (last.isNew === undefined) {
    last.isNew = result.qualifiesForRanking
      ? ctx.leaderboard.updatePersonalBest(key, result.rankValue, result.rankBy).isNew
      : false;
  }

  const penaltyMs = result.totalTimeMs - result.elapsedMs;
  const metrics = [
    metric(String(result.correct), 'Acertos'),
    metric(String(result.wrong), 'Erros'),
    metric(formatSeconds(result.avgMs), 'Tempo médio por acerto'),
    metric(String(result.bestStreak), 'Melhor sequência'),
  ];
  if (!byTime) metrics.push(metric(formatMs(result.elapsedMs), 'Tempo'));
  if (penaltyMs > 0) metrics.push(metric(formatSeconds(penaltyMs), 'Penalidade'));

  const bigValue = byTime ? formatSeconds(result.totalTimeMs) : formatNumber(result.score);
  const bigLabel = byTime ? 'Tempo total' : 'Pontos';

  const labels = labelsOf(result);
  const caption = result.modeId === 'daily'
    ? 'Fim de jogo'
    : `Fim de jogo · ${labels.operation} · ${labels.difficulty}`;

  const headline = last.isNew
    ? h('h2', { class: 'result-title record' }, icon('trophy', { size: 30 }), h('span', { text: 'Novo recorde' }))
    : h('h2', { class: 'result-title', text: mode.name });

  container.append(
    header('Resultado', { back: '#/', backLabel: 'Início' }),
    h('div', { class: 'result-head' },
      headline,
      h('p', { class: 'result-caption', text: caption }),
    ),
    h('div', { class: 'metrics' }, metric(bigValue, bigLabel, true), metrics),
  );

  const pb = ctx.leaderboard.personalBest(key);
  if (pb !== null) {
    container.append(h('p', {
      class: 'result-note',
      text: `Recorde pessoal nesta combinação: ${byTime ? formatSeconds(pb) : `${formatNumber(pb)} pontos`}`,
    }));
  }

  // Registro no ranking (só se a partida entra no top 10).
  if (result.qualifiesForRanking && ctx.leaderboard.qualifies(key, result.rankValue, result.rankBy)) {
    if (last.savedPosition !== undefined) {
      container.append(savedBanner(last.savedPosition));
    } else {
      container.append(recordForm(ctx, last, key, result));
    }
  }

  if (result.mistakes.length) {
    container.append(
      h('section', { class: 'group' },
        h('h2', { class: 'group-header', text: 'Para revisar' }),
        h('ul', { class: 'list mistake-list' }, result.mistakes.map((m) =>
          h('li', { class: 'cell mistake' },
            h('span', { class: 'cell-text' },
              h('span', { class: 'cell-title mistake-question', text: m.text }),
              h('span', { class: 'cell-subtitle' },
                'Sua resposta: ',
                h('s', { class: 'm-given', text: givenLabel(result, m.given) }),
              ),
              h('span', { class: 'cell-subtitle' },
                'Correta: ',
                h('span', { class: 'm-correct', text: correctLabel(result, m.answer) }),
              ),
            ),
          ),
        )),
      ),
    );
  } else {
    container.append(h('div', { class: 'banner ok', text: 'Nenhum erro. Ótimo trabalho!' }));
  }

  const url = location.origin + location.pathname;
  const shareBtn = h('button', {
    type: 'button',
    class: 'btn secondary',
    onclick: () => shareResult(shareText(result, mode, url, labelsOf(result)), actions),
  }, icon('share', { size: 20 }), 'Compartilhar');
  const actions = h('div', { class: 'actions' },
    h('a', { class: 'btn', href: replayHash(result), text: 'Jogar de novo' }),
    shareBtn,
    h('a', { class: 'btn plain', href: rankingHash(result), text: 'Ranking' }),
    h('a', { class: 'btn plain', href: '#/', text: 'Início' }),
  );
  container.append(actions);
}

function savedBanner(position) {
  return h('div', { class: 'banner ok', role: 'status' },
    position > 0
      ? `Salvo! Você está em #${position} no ranking.`
      : 'Não entrou no top 10 desta vez.',
  );
}

function recordForm(ctx, last, key, result) {
  const input = h('input', {
    class: 'cell-input',
    id: 'player-name',
    type: 'text',
    maxlength: String(MAX_NAME),
    placeholder: 'Seu nome',
    autocomplete: 'nickname',
  });
  input.value = ctx.progress.getPlayerName();

  const form = h('form', { class: 'record-form' },
    h('section', { class: 'group' },
      h('label', { class: 'group-header', for: 'player-name', text: 'Seu nome no ranking' }),
      h('div', { class: 'list' },
        h('div', { class: 'cell cell-field' }, input),
      ),
    ),
    h('button', { type: 'submit', class: 'btn' }, 'Salvar no ranking'),
  );

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (last.savedPosition !== undefined) return;
    const name = input.value.trim().slice(0, MAX_NAME);
    ctx.progress.setPlayerName(name);
    const position = ctx.leaderboard.add(key, {
      name,
      value: result.rankValue,
      correct: result.correct,
      date: new Date().toISOString(),
    }, result.rankBy);
    last.savedPosition = position;
    form.replaceWith(savedBanner(position));
  });

  return form;
}
