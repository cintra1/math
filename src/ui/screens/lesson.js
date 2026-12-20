// Tela de lição: explicação, exemplos resolvidos e link para a prática.
import { h, header } from '../dom.js';
import { getLesson } from '../../learn/index.js';

function notFound(container) {
  container.append(
    header('Lição', { back: '#/learn' }),
    h('div', { class: 'banner error', role: 'alert' },
      'Lição não encontrada. ',
      h('a', { href: '#/learn' }, 'Ver todas as lições'),
    ),
  );
}

function example(ex, index) {
  return h('article', { class: 'example' },
    h('span', { class: 'muted small', text: `Exemplo ${index + 1}` }),
    h('div', { class: 'problem', text: ex.problem }),
    h('ol', { class: 'steps' }, ex.steps.map((step) => h('li', { text: step }))),
    h('div', { class: 'answer-line', text: `Resposta: ${ex.answer}` }),
  );
}

export function render(container, params, ctx) {
  const lesson = getLesson(params.id);
  if (!lesson) return notFound(container);

  container.append(
    header('Lição', { back: '#/learn' }),
    h('div', { class: 'lesson-article' },
      h('h2', { class: 'title', text: lesson.title }),
      h('p', { class: 'lesson-summary', text: lesson.summary }),
      lesson.explanation.map((paragraph) => h('p', { text: paragraph })),
      lesson.examples.map((ex, i) => example(ex, i)),
      h('div', { class: 'actions' },
        h('a', { class: 'btn primary block', href: `#/lesson/${lesson.id}/practice` }, 'Praticar (10 questões)'),
      ),
    ),
  );
}
