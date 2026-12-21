// Tela de lição com layout editorial: título grande, texto confortável, exemplos resolvidos e prática.
import { h, header } from '../dom.js';
import { icon } from '../icons.js';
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

// Exemplo resolvido: problema em display leve, passos numerados e a resposta em um cartão de destaque.
function example(ex, index) {
  return h('section', { class: 'example' },
    h('span', { class: 'eyebrow', text: `Exemplo ${index + 1}` }),
    h('p', { class: 'example-problem', text: ex.problem }),
    h('ol', { class: 'steps' }, ex.steps.map((step) => h('li', { text: step }))),
    h('div', { class: 'callout example-answer' },
      icon('check', { size: 20 }),
      h('div', { class: 'example-answer-text' },
        h('span', { class: 'micro', text: 'Resposta' }),
        h('span', { class: 'example-answer-value', text: ex.answer }),
      ),
    ),
  );
}

export function render(container, params, ctx) {
  const lesson = getLesson(params.id);
  if (!lesson) return notFound(container);

  container.append(
    header(lesson.title, { back: '#/learn', backLabel: 'Aprender' }),
    h('article', { class: 'lesson-article' },
      h('p', { class: 'lesson-lead', text: lesson.summary }),
      h('section', { class: 'lesson-section' },
        h('span', { class: 'eyebrow', text: 'Como funciona' }),
        h('div', { class: 'lesson-text' }, lesson.explanation.map((paragraph) => h('p', { text: paragraph }))),
      ),
      h('div', { class: 'lesson-examples' }, lesson.examples.map((ex, i) => example(ex, i))),
      h('div', { class: 'lesson-cta' },
        h('a', { class: 'btn brand large', href: `#/lesson/${lesson.id}/practice` },
          'Praticar',
          h('span', { class: 'p2-btn-sub', text: '10 questões' }),
        ),
      ),
    ),
  );
}
