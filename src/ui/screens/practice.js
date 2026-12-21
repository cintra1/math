// Prática de uma lição: 10 questões geradas pela própria lição, com dicas e estrelas.
import { h, header, clear, isTouchDevice } from '../dom.js';
import { createKeypad } from '../keypad.js';
import { shouldShowKeypad } from '../../core/settings.js';
import { getLesson } from '../../learn/index.js';
import { createRng, randomSeed } from '../../core/rng.js';
import { checkAnswer } from '../../core/questions.js';
import { formatNumber } from '../../core/format.js';
import { starsFor } from '../../core/scoring.js';
import { starsNode } from './learn.js';

const TOTAL = 10;
const NEXT_DELAY_MS = 600;
const MAX_CHARS = 12;

function notFound(container) {
  container.append(
    header('Prática', { back: '#/learn' }),
    h('div', { class: 'banner error', role: 'alert' },
      'Lição não encontrada. ',
      h('a', { href: '#/learn' }, 'Ver todas as lições'),
    ),
  );
}

// TOTAL questões, evitando enunciados iguais em sequência.
function buildQuestions(lesson, rng) {
  const list = [];
  for (let i = 0; i < TOTAL; i++) {
    const previous = list[list.length - 1]?.text;
    let q = lesson.generate(rng);
    for (let tries = 0; tries < 20 && q.text === previous; tries++) q = lesson.generate(rng);
    list.push(q);
  }
  return list;
}

function choiceLabel(question, value) {
  const choice = question.choices?.find((c) => c.value === value);
  return choice ? choice.label : formatNumber(value);
}

export function render(container, params, ctx) {
  const lesson = getLesson(params.id);
  if (!lesson) {
    notFound(container);
    return undefined;
  }

  const questions = buildQuestions(lesson, createRng(randomSeed()));
  const outcomes = [];
  let index = 0;
  let status = 'playing'; // 'playing' | 'solved' | 'revealed'
  let buffer = '';
  let hintsShown = 0;
  const hinted = [];
  let timer = null;
  let view = null; // referências da questão atual

  const progressFill = h('span', { style: 'width: 0%' });
  const countEl = h('span', { class: 'count' });
  const body = h('div', { class: 'stack' });
  container.append(
    header(lesson.title, { back: `#/lesson/${lesson.id}` }),
    h('div', { class: 'progress' }, h('span', { class: 'bar' }, progressFill), countEl),
    body,
  );

  const current = () => questions[index];

  function updateProgress() {
    countEl.textContent = `${Math.min(index + 1, TOTAL)}/${TOTAL}`;
    progressFill.style.width = `${(outcomes.length / TOTAL) * 100}%`;
  }

  function drawAnswer(extraClass = null) {
    const { answerEl } = view;
    const empty = !buffer && status === 'playing';
    answerEl.className = ['answer', empty ? 'empty-hint' : null, extraClass].filter(Boolean).join(' ');
    answerEl.textContent = buffer || 'sua resposta';
  }

  function showFeedback(kind, children) {
    const { feedbackEl } = view;
    feedbackEl.style.display = '';
    feedbackEl.className = `feedback ${kind}`;
    clear(feedbackEl);
    feedbackEl.append(...children);
  }

  function renderQuestion() {
    clearTimeout(timer);
    clear(body);
    buffer = '';
    status = 'playing';
    hintsShown = 0;
    updateProgress();
    const question = current();

    const answerEl = h('div', { 'aria-label': 'Sua resposta' });
    const feedbackEl = h('div', { role: 'status', style: 'display: none' });
    const hintEl = h('div', { class: 'hint' });
    const hintBtn = h('button', { type: 'button', class: 'btn ghost block' }, 'Dica 💡');
    hintBtn.addEventListener('click', () => {
      if (status !== 'playing') return;
      hintsShown = Math.min(hintsShown + 1, question.steps.length);
      clear(hintEl);
      hintEl.append(h('ol', { class: 'steps' }, question.steps.slice(0, hintsShown).map((s) => h('li', { text: s }))));
      if (hintsShown >= question.steps.length) hintBtn.disabled = true;
    });

    let input = null;
    let keypad = null;
    if (question.choices?.length) {
      input = h('div', { class: 'choices', role: 'group', 'aria-label': 'Opções' },
        question.choices.map((c) =>
          h('button', { type: 'button', onclick: () => answerChoice(c.value) }, c.label),
        ),
      );
    } else if (shouldShowKeypad(ctx.settings.get(), isTouchDevice())) {
      keypad = createKeypad({ onKey: handleKey, allowDecimal: question.tolerance > 0 });
      input = keypad;
    }

    body.append(...[
      h('div', { class: 'question', 'aria-live': 'polite', text: question.text }),
      answerEl,
      input,
      hintBtn,
      hintEl,
      feedbackEl,
    ].filter(Boolean));
    view = { answerEl, feedbackEl, hintBtn, keypad };
    drawAnswer();
  }

  function correct() {
    if (status !== 'playing') return;
    status = 'solved';
    outcomes.push(true);
    hinted.push(hintsShown > 0);
    ctx.feedback.correct();
    drawAnswer('flash-ok');
    showFeedback('ok', [h('div', { class: 'verdict', text: 'Correto! ✅' })]);
    updateProgress();
    timer = setTimeout(advance, NEXT_DELAY_MS);
  }

  function wrong(given) {
    if (status !== 'playing') return;
    status = 'revealed';
    outcomes.push(false);
    hinted.push(hintsShown > 0);
    ctx.feedback.wrong();
    const question = current();
    view.answerEl.className = 'answer wrong';
    view.answerEl.textContent = given || '—';
    if (view.keypad) view.keypad.style.display = 'none';
    view.hintBtn.disabled = true;
    const solution = question.choices
      ? choiceLabel(question, question.answer)
      : formatNumber(question.answer);
    showFeedback('bad', [
      h('div', { class: 'verdict', text: 'Não foi dessa vez.' }),
      h('div', { class: 'solution', text: `Resposta: ${solution}` }),
      h('ol', { class: 'steps' }, question.steps.map((s) => h('li', { text: s }))),
      h('button', { type: 'button', class: 'btn primary block', onclick: advance }, 'Próxima (Enter)'),
    ]);
    updateProgress();
  }

  function answerChoice(value) {
    if (status !== 'playing') return;
    const question = current();
    buffer = choiceLabel(question, value);
    if (value === question.answer) correct();
    else wrong(buffer);
  }

  function advance() {
    clearTimeout(timer);
    timer = null;
    if (index + 1 >= TOTAL) {
      finish();
      return;
    }
    index++;
    renderQuestion();
  }

  function handleKey(key) {
    if (status !== 'playing') {
      if (key === 'Enter' && status === 'revealed') advance();
      return;
    }
    if (key === 'Enter') {
      if (!buffer) return;
      if (checkAnswer(current(), buffer)) correct();
      else wrong(buffer);
      return;
    }
    if (key === 'Backspace') {
      buffer = buffer.slice(0, -1);
    } else if (key === '-') {
      if (buffer) return;
      buffer = '-';
    } else if (/^[0-9]$/.test(key) || key === ',') {
      if (buffer.length >= MAX_CHARS) return;
      buffer += key;
    } else {
      return;
    }
    drawAnswer();
    // Respostas aproximadas (tolerância > 0) exigem Enter: senão '7' seria aceito antes de digitar '7,1'.
    if (buffer && current().tolerance === 0 && checkAnswer(current(), buffer)) correct();
  }

  function onDocKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const { key } = e;
    if (key === 'Enter' || key === 'Backspace') {
      e.preventDefault(); // evita que o Enter dispare um botão focado em duplicidade
      handleKey(key);
    } else if (/^[0-9]$/.test(key) || key === '-') {
      handleKey(key);
    } else if (key === ',' || key === '.') {
      handleKey(',');
    } else if (status === 'playing' && current().choices?.length) {
      const k = key.toLowerCase();
      if (k === 's') answerChoice(1);
      else if (k === 'n') answerChoice(0);
    }
  }

  function finish() {
    clear(body);
    const total = outcomes.length;
    const correctCount = outcomes.filter(Boolean).length;
    const withHint = outcomes.filter((ok, i) => ok && hinted[i]).length;
    // Acerto com dica vale meio ponto para as estrelas.
    const stars = starsFor(correctCount - withHint / 2, TOTAL);
    ctx.progress.setLessonStars(lesson.id, stars);
    const best = ctx.progress.getLessonStars(lesson.id);
    countEl.textContent = `${TOTAL}/${TOTAL}`;
    progressFill.style.width = '100%';

    body.append(
      h('div', { class: 'summary-main' },
        h('div', { class: 'big', text: `${correctCount}/${total}` }),
        h('div', { class: 'big-label', text: withHint ? `acertos (${withHint} com dica)` : 'acertos' }),
        h('div', { class: 'center' }, starsNode(stars)),
        h('p', { class: 'muted center', text: `Melhor resultado nesta lição: ${best} de 3 estrelas.` }),
      ),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn primary', onclick: () => ctx.navigate(`#/lesson/${lesson.id}/practice`) }, 'Repetir'),
        h('a', { class: 'btn ghost', href: '#/learn' }, 'Voltar às lições'),
      ),
    );
  }

  document.addEventListener('keydown', onDocKey);
  renderQuestion();

  return () => {
    document.removeEventListener('keydown', onDocKey);
    clearTimeout(timer);
  };
}
