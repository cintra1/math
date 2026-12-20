// Tela Aprender: lições agrupadas por operação, com estrelas de progresso.
import { h, header } from '../dom.js';
import { lessonsByOperation } from '../../learn/index.js';

// ★★☆ — estrelas preenchidas (★) e vazias (☆).
export function starsNode(count) {
  const n = Math.max(0, Math.min(3, Number(count) || 0));
  const glyphs = [0, 1, 2].map((i) => h('span', { class: i < n ? 'on' : '' }, i < n ? '★' : '☆'));
  return h('span', { class: 'stars', 'aria-label': `${n} de 3 estrelas`, title: `${n} de 3 estrelas` }, glyphs);
}

function lessonCard(lesson, ctx) {
  const stars = ctx.progress.getLessonStars(lesson.id);
  return h('a', { class: 'lesson-card', href: `#/lesson/${lesson.id}` },
    h('span', { class: 'lesson-body' },
      h('span', { class: 'lesson-title', text: lesson.title }),
      h('span', { class: 'lesson-summary', text: lesson.summary }),
    ),
    starsNode(stars),
    h('span', { class: 'chev', 'aria-hidden': 'true', text: '›' }),
  );
}

export function render(container, params, ctx) {
  const groups = lessonsByOperation();
  container.append(
    header('Aprender', { back: '#/' }),
    h('p', { class: 'muted', text: 'Técnicas de cálculo mental. Estude a lição e depois pratique 10 questões.' }),
    ...groups.map((group) => h('section', { class: 'stack' },
      h('h2', { class: 'group-title', text: group.label }),
      group.lessons.map((lesson) => lessonCard(lesson, ctx)),
    )),
  );
}
