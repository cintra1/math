// Tela Aprender: grid de cartões de lição, agrupados por operação. Cada grupo tem seu símbolo grande.
import { h, header } from '../dom.js';
import { icon, stars } from '../icons.js';
import { operationGlyph } from '../art.js';
import { lessonsByOperation } from '../../learn/index.js';

// Mantido para quem importa daqui (ex.: prática): as estrelas agora vêm de icons.js.
export function starsNode(count) {
  return stars(count);
}

function lessonCard(lesson, operation, ctx) {
  return h('a', { class: 'lesson-card press', href: `#/lesson/${lesson.id}` },
    h('span', { class: 'lesson-glyph', 'aria-hidden': 'true', text: operationGlyph(operation) }),
    h('span', { class: 'card-title', text: lesson.title }),
    h('span', { class: 'lesson-sum', text: lesson.summary }),
    h('span', { class: 'lesson-foot' },
      stars(ctx.progress.getLessonStars(lesson.id)),
      h('span', { class: 'lesson-go', 'aria-hidden': 'true' }, icon('chevron-right', { size: 16 })),
    ),
  );
}

export function render(container, params, ctx) {
  container.append(
    header('Aprender', { back: '#/', backLabel: 'Início' }),
    h('p', {
      class: 'p2-intro',
      text: 'Técnicas de cálculo mental para resolver mais rápido. Estude uma lição e depois pratique 10 questões.',
    }),
    ...lessonsByOperation().map((group) => h('section', { class: 'learn-group' },
      h('div', { class: 'op-head' },
        h('span', { class: 'op-glyph', 'aria-hidden': 'true', text: operationGlyph(group.operation) }),
        h('h2', { class: 'h2', text: group.label }),
      ),
      h('div', { class: 'lesson-grid' }, group.lessons.map((lesson) => lessonCard(lesson, group.operation, ctx))),
    )),
  );
}
