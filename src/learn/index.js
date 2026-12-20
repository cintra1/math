// Catálogo de lições de aprendizado de técnicas de cálculo mental. Módulo puro, sem DOM.
import { OPERATIONS } from '../core/questions.js';
import { lessons as additionLessons } from './lessons/addition.js';
import { lessons as subtractionLessons } from './lessons/subtraction.js';
import { lessons as multiplicationLessons } from './lessons/multiplication.js';
import { lessons as divisionLessons } from './lessons/division.js';
import { lessons as powersLessons } from './lessons/powers.js';
import { lessons as logarithmsLessons } from './lessons/logarithms.js';

export const LESSONS = [
  ...additionLessons,
  ...subtractionLessons,
  ...multiplicationLessons,
  ...divisionLessons,
  ...powersLessons,
  ...logarithmsLessons,
];

const BY_ID = new Map(LESSONS.map((lesson) => [lesson.id, lesson]));

export function getLesson(id) {
  return BY_ID.get(id);
}

const GROUP_ORDER = ['add', 'sub', 'mul', 'div', 'pow', 'log'];

export function lessonsByOperation() {
  return GROUP_ORDER.map((operation) => {
    const info = OPERATIONS.find((op) => op.id === operation);
    return {
      operation,
      label: info.label,
      lessons: LESSONS.filter((lesson) => lesson.operation === operation),
    };
  });
}
