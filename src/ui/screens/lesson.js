// Tela de lição: explicação, exemplos resolvidos e botão para a prática.
import { h, header } from '../dom.js';
import { getLesson } from '../../learn/index.js';

function notFound(container) {
  container.append(
    header('Lição', { back: '#/learn', backLabel: 'Aprender' }),
    h('div', { class: 'banner error', role: 'alert' },
      'Lição não encontrada. ',
      h('a', { href: '#/learn' }, 'Ver todas as lições'),
    ),
  );
}

// Um grupo por exemplo: problema grande, passos numerados e a resposta em destaque.
function example(ex, index) {
  return h('section', { class: 'group' },
    h('h2', { class: 'group-header', text: `Exemplo ${index + 1}` }),
    h('div', { class: 'list' },
      h('div', { class: 'p2-example' },
        h('div', { class: 'p2-problem', text: ex.problem }),
        h('ol', { class: 'steps' }, ex.steps.map((step) => h('li', { text: step }))),
        h('div', { class: 'p2-answer' },
          h('span', { class: 'p2-answer-label', text: 'Resposta' }),
          h('span', { class: 'p2-answer-value', text: ex.answer }),
        ),
      ),
    ),
  );
}

export function render(container, params, ctx) {
  const lesson = getLesson(params.id);
  if (!lesson) return notFound(container);

  container.append(
    header(lesson.title, { back: '#/learn', backLabel: 'Aprender' }),
    h('div', { class: 'p2-lesson' },
      h('p', { class: 't-title3 p2-lead', text: lesson.summary }),
      h('section', { class: 'group' },
        h('h2', { class: 'group-header', text: 'Como funciona' }),
        h('div', { class: 'p2-text' }, lesson.explanation.map((paragraph) => h('p', { text: paragraph }))),
      ),
      lesson.examples.map((ex, i) => example(ex, i)),
    ),
    h('div', { class: 'p2-cta' },
      h('a', { class: 'btn large', href: `#/lesson/${lesson.id}/practice` },
        'Praticar',
        h('span', { class: 'p2-btn-sub', text: '10 questões' }),
      ),
    ),
  );
}
