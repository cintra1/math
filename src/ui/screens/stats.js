// Estatísticas por operação: respondidas, precisão, tempo médio e ponto fraco.
import { h, header, formatSeconds, confirmDialog } from '../dom.js';
import { icon, iconTile, OPERATION_ICON } from '../icons.js';
import { OPERATIONS } from '../../core/questions.js';
import { lessonsByOperation } from '../../learn/index.js';

const PRACTICE_OPERATIONS = OPERATIONS.filter((op) => op.id !== 'mixed');

function pct(correct, answered) {
  return Math.round((correct / answered) * 100);
}

function meterLevel(accuracy) {
  if (accuracy >= 80) return 'good';
  if (accuracy >= 50) return 'mid';
  return 'low';
}

// Cartão "Para praticar" com o ponto fraco; mensagem simples quando ainda não há dados suficientes.
function weakestBlock(ctx, stats) {
  const weakest = ctx.progress.getWeakestOperation();
  if (!weakest) {
    return h('p', { class: 'p2-intro t-callout', text: 'Responda pelo menos 10 questões de uma operação para descobrir seu ponto fraco.' });
  }
  const info = OPERATIONS.find((op) => op.id === weakest);
  const group = lessonsByOperation().find((g) => g.operation === weakest);
  const firstLesson = group?.lessons[0];
  const acc = pct(stats[weakest].correct, stats[weakest].answered);
  const eligible = Object.values(stats).filter((s) => s.answered >= 10).length;
  // Com uma só operação praticada e boa precisão, não há "ponto fraco" de verdade.
  if (eligible < 2 && acc >= 90) {
    return h('p', { class: 'p2-intro t-callout', text: `Ótimo: ${acc}% de precisão em ${info.label}. Pratique outras operações para comparar seu desempenho.` });
  }
  const [name, color] = OPERATION_ICON[weakest];
  return h('section', { class: 'p2-hero' },
    h('div', { class: 'p2-hero-head' },
      iconTile(name, color),
      h('div', { class: 'p2-hero-text' },
        h('span', { class: 'p2-hero-kicker', text: 'Para praticar' }),
        h('span', { class: 'p2-hero-title', text: info.label }),
      ),
    ),
    h('p', { class: 'p2-hero-sub', text: `Ponto fraco: precisão de ${acc}% em ${stats[weakest].answered} questões.` }),
    firstLesson
      ? h('a', { class: 'btn secondary', href: `#/lesson/${firstLesson.id}` }, 'Estudar esta operação')
      : h('a', { class: 'btn secondary', href: `#/train?op=${weakest}&diff=easy` }, 'Treinar esta operação'),
  );
}

function operationGroup(stats) {
  return h('section', { class: 'group' },
    h('h2', { class: 'group-header', text: 'Por operação' }),
    h('div', { class: 'list' },
      PRACTICE_OPERATIONS.map((op) => {
        const s = stats[op.id];
        const answered = s?.answered ?? 0;
        const accuracy = answered ? pct(s.correct, answered) : null;
        const [name, color] = OPERATION_ICON[op.id];
        const subtitle = answered
          ? `${answered} respondidas · tempo médio ${formatSeconds(s.totalMs / answered)}`
          : 'Ainda não praticada';
        return h('div', { class: 'cell p2-stat-cell' },
          iconTile(name, color),
          h('span', { class: 'cell-text' },
            h('span', { class: 'cell-title', text: op.label }),
            h('span', { class: 'cell-subtitle', text: subtitle }),
            h('span', {
              class: accuracy === null ? 'meter' : `meter ${meterLevel(accuracy)}`,
              role: 'img',
              'aria-label': accuracy === null ? 'sem dados' : `${accuracy}% de precisão`,
            }, h('span', { style: `width: ${accuracy ?? 0}%` })),
          ),
          h('span', { class: 'cell-detail', text: accuracy === null ? '—' : `${accuracy}%` }),
        );
      }),
    ),
  );
}

export function render(container, params, ctx) {
  const stats = ctx.progress.getStats();
  const totalAnswered = Object.values(stats).reduce((sum, s) => sum + (s.answered || 0), 0);

  container.append(header('Estatísticas', { back: '#/', backLabel: 'Início' }));

  if (totalAnswered === 0) {
    container.append(
      h('div', { class: 'p2-empty' },
        icon('chart-bar', { size: 48 }),
        h('p', { class: 't-title3', text: 'Ainda não há dados' }),
        h('p', { class: 'p2-intro t-callout', text: 'Resolva questões no Treino ou no Jogo para ver seu desempenho aqui.' }),
        h('a', { class: 'btn', href: '#/train' }, 'Ir para o Treino'),
      ),
    );
    return undefined;
  }

  const resetBtn = h('button', { type: 'button', class: 'btn plain destructive' }, 'Zerar estatísticas');
  resetBtn.addEventListener('click', async () => {
    const ok = await confirmDialog('Zerar todas as estatísticas e as estrelas das lições? Esta ação não pode ser desfeita.', { okLabel: 'Zerar', danger: true });
    if (!ok) return;
    ctx.progress.reset();
    ctx.navigate('#/stats');
  });

  container.append(
    h('div', { class: 'p2-picker' },
      weakestBlock(ctx, stats),
      operationGroup(stats),
      h('div', { class: 'actions' }, resetBtn),
    ),
  );
  return undefined;
}
