// Estatísticas por operação: respondidas, precisão, tempo médio e ponto fraco.
import { h, header, formatSeconds, confirmDialog } from '../dom.js';
import { OPERATIONS } from '../../core/questions.js';
import { lessonsByOperation } from '../../learn/index.js';

const PRACTICE_OPERATIONS = OPERATIONS.filter((op) => op.id !== 'mixed');

function pct(correct, answered) {
  return Math.round((correct / answered) * 100);
}

function weakestBlock(ctx, stats) {
  const weakest = ctx.progress.getWeakestOperation();
  if (!weakest) {
    return h('p', { class: 'muted', text: 'Responda pelo menos 10 questões de uma operação para descobrir seu ponto fraco.' });
  }
  const info = OPERATIONS.find((op) => op.id === weakest);
  const group = lessonsByOperation().find((g) => g.operation === weakest);
  const firstLesson = group?.lessons[0];
  const acc = pct(stats[weakest].correct, stats[weakest].answered);
  const eligible = Object.values(stats).filter((s) => s.answered >= 10).length;
  // Com uma só operação praticada e boa precisão, não há "ponto fraco" de verdade.
  if (eligible < 2 && acc >= 90) {
    return h('p', { class: 'muted', text: `Ótimo: ${acc}% de precisão em ${info.label}. Pratique outras operações para comparar seu desempenho.` });
  }
  return h('div', { class: 'panel' },
    h('p', { class: 'hint', text: `Ponto fraco: ${info.label}` }),
    h('p', { class: 'muted', text: `Precisão de ${acc}% em ${stats[weakest].answered} questões.` }),
    firstLesson
      ? h('a', { class: 'btn primary', href: `#/lesson/${firstLesson.id}` }, 'Estudar esta operação')
      : h('a', { class: 'btn primary', href: `#/train?op=${weakest}&diff=easy` }, 'Treinar esta operação'),
  );
}

function table(stats) {
  const rows = PRACTICE_OPERATIONS.map((op) => {
    const s = stats[op.id];
    const answered = s?.answered ?? 0;
    const accuracy = answered ? pct(s.correct, answered) : null;
    const avg = answered ? formatSeconds(s.totalMs / answered) : '—';
    return h('tr', null,
      h('th', { scope: 'row', text: op.label }),
      h('td', { class: 'num', text: String(answered) }),
      h('td', { class: 'num', text: accuracy === null ? '—' : `${accuracy}%` }),
      h('td', { class: 'num', text: avg }),
      h('td', null,
        h('span', { class: 'bar', style: 'display: block; min-width: 96px', role: 'img', 'aria-label': accuracy === null ? 'sem dados' : `${accuracy}% de precisão` },
          h('span', { style: `width: ${accuracy ?? 0}%` }),
        ),
      ),
    );
  });
  return h('div', { class: 'table-wrap' },
    h('table', { class: 'table' },
      h('thead', null,
        h('tr', null,
          h('th', { scope: 'col', text: 'Operação' }),
          h('th', { scope: 'col', class: 'num', text: 'Respondidas' }),
          h('th', { scope: 'col', class: 'num', text: 'Precisão' }),
          h('th', { scope: 'col', class: 'num', text: 'Tempo médio' }),
          h('th', { scope: 'col', text: 'Gráfico' }),
        ),
      ),
      h('tbody', null, rows),
    ),
  );
}

export function render(container, params, ctx) {
  const stats = ctx.progress.getStats();
  const totalAnswered = Object.values(stats).reduce((sum, s) => sum + (s.answered || 0), 0);

  container.append(header('Estatísticas', { back: '#/' }));

  if (totalAnswered === 0) {
    container.append(
      h('p', { class: 'empty', text: 'Ainda não há dados. Resolva questões no Treino ou no Jogo para ver seu desempenho aqui.' }),
      h('div', { class: 'actions' },
        h('a', { class: 'btn primary', href: '#/train' }, 'Ir para o Treino'),
      ),
    );
    return undefined;
  }

  const resetBtn = h('button', { type: 'button', class: 'btn danger block' }, 'Zerar estatísticas');
  resetBtn.addEventListener('click', async () => {
    const ok = await confirmDialog('Zerar todas as estatísticas e as estrelas das lições? Esta ação não pode ser desfeita.', { okLabel: 'Zerar', danger: true });
    if (!ok) return;
    ctx.progress.reset();
    ctx.navigate('#/stats');
  });

  container.append(
    h('section', { class: 'stack' }, weakestBlock(ctx, stats)),
    table(stats),
    h('div', { class: 'actions' }, resetBtn),
  );
  return undefined;
}
