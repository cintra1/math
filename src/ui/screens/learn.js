// Tela Aprender: lições agrupadas por operação, com estrelas de progresso.
import { h, header } from '../dom.js';
import { icon, iconTile, stars, OPERATION_ICON } from '../icons.js';
import { lessonsByOperation } from '../../learn/index.js';

// Mantido para quem importa daqui (ex.: prática): as estrelas agora vêm de icons.js.
export function starsNode(count) {
  return stars(count);
}

function lessonCell(lesson, operation, ctx) {
  const [name, color] = OPERATION_ICON[operation];
  return h('a', { class: 'cell', href: `#/lesson/${lesson.id}` },
    iconTile(name, color),
    h('span', { class: 'cell-text' },
      h('span', { class: 'cell-title', text: lesson.title }),
      h('span', { class: 'cell-subtitle', text: lesson.summary }),
    ),
    h('span', { class: 'cell-detail' }, stars(ctx.progress.getLessonStars(lesson.id))),
    h('span', { class: 'cell-accessory' }, icon('chevron-right', { size: 14 })),
  );
}

export function render(container, params, ctx) {
  container.append(
    header('Aprender', { back: '#/', backLabel: 'Início' }),
    h('p', {
      class: 'p2-intro t-callout',
      text: 'Técnicas de cálculo mental para resolver mais rápido. Estude uma lição e depois pratique 10 questões.',
    }),
    ...lessonsByOperation().map((group) => h('section', { class: 'group' },
      h('h2', { class: 'group-header', text: group.label }),
      h('div', { class: 'list' }, group.lessons.map((lesson) => lessonCell(lesson, group.operation, ctx))),
    )),
  );
}
