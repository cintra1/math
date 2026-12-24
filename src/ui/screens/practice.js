// Prática de uma lição: 10 questões geradas pela própria lição, com dicas e estrelas.
import { h, header, clear, isTouchDevice } from '../dom.js';
import { icon, stars } from '../icons.js';
import { createKeypad } from '../keypad.js';
import { shouldShowKeypad } from '../../core/settings.js';
import { getLesson } from '../../learn/index.js';
import { createRng, randomSeed } from '../../core/rng.js';
import { checkAnswer } from '../../core/questions.js';
import { formatNumber } from '../../core/format.js';
import { starsFor } from '../../core/scoring.js';

const TOTAL = 10;
const NEXT_DELAY_MS = 600;
const MAX_CHARS = 12;

function notFound(container) {
  container.append(
    header('Prática', { back: '#/learn', backLabel: 'Aprender', large: false }),
    h('div', { class: 'banner error', role: 'alert' },
      'Lição não encontrada. ',
      h('a', { href: '#/learn' }, 'Ver todas as lições'),
    ),
  );
}

// TOTAL questões, sem repetir enunciado (se a lição tiver poucas, só evita repetir em sequência).
function buildQuestions(lesson, rng) {
  const list = [];
  const used = new Set();
  for (let i = 0; i < TOTAL; i++) {
    const previous = list[list.length - 1]?.text;
    let q = lesson.generate(rng);
    for (let tries = 0; tries < 200 && used.has(q.text); tries++) q = lesson.generate(rng);
    for (let tries = 0; tries < 20 && q.text === previous; tries++) q = lesson.generate(rng);
    used.add(q.text);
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
  const hinted = [];
  let index = 0;
  let status = 'playing'; // 'playing' | 'solved' | 'revealed'
  let buffer = '';
  let hintsShown = 0;
  let timer = null;
  let view = null; // referências da questão atual

  const meterFill = h('span', { style: 'width: 0%' });
  const countEl = h('span', { class: 'count' });
  const stage = h('div', { class: 'p2-stage' });
  const dock = h('div', { class: 'p2-dock' });
  const play = h('div', { class: 'p2-play' },
    h('div', { class: 'p2-progress' },
      h('div', { class: 'bar p2-track', role: 'progressbar', 'aria-label': 'Progresso' }, meterFill),
      countEl,
    ),
    stage,
    dock,
  );
  container.append(
    header(lesson.title, { back: `#/lesson/${lesson.id}`, backLabel: 'Lição', large: false }),
    play,
  );

  const current = () => questions[index];

  function updateProgress() {
    countEl.textContent = `${Math.min(index + 1, TOTAL)}/${TOTAL}`;
    meterFill.style.width = `${(outcomes.length / TOTAL) * 100}%`;
  }

  function drawAnswer(extraClass = null) {
    const { answerEl } = view;
    const empty = !buffer && status === 'playing';
    answerEl.className = ['answer', empty ? 'is-hint' : null, extraClass].filter(Boolean).join(' ');
    answerEl.textContent = buffer || 'Sua resposta';
  }

  function showFeedback(node) {
    clear(view.feedbackEl);
    view.feedbackEl.append(node);
  }

  function renderQuestion() {
    clearTimeout(timer);
    clear(stage);
    clear(dock);
    buffer = '';
    status = 'playing';
    hintsShown = 0;
    updateProgress();
    const question = current();

    const answerEl = h('div', { class: 'answer', 'aria-label': 'Sua resposta' });
    // Perguntas de escolha (Sim/Não) respondem pelos botões: o campo de resposta só aparece no feedback de erro.
    if (question.choices?.length) answerEl.hidden = true;
    const feedbackEl = h('div', { class: 'p2-feedback' });
    const hintSlot = h('div', { class: 'p2-hint-slot' });
    const hintBtn = h('button', { type: 'button', class: 'pill-btn ghost small press' },
      icon('lightbulb', { size: 20 }),
      'Dica',
    );
    hintBtn.addEventListener('click', () => {
      if (status !== 'playing') return;
      hintsShown = Math.min(hintsShown + 1, question.steps.length);
      clear(hintSlot);
      hintSlot.append(h('div', { class: 'callout p2-hint' },
        icon('lightbulb', { size: 22 }),
        h('div', { class: 'p2-hint-body' },
          h('ol', { class: 'steps' }, question.steps.slice(0, hintsShown).map((s) => h('li', { text: s }))),
        ),
      ));
      if (hintsShown >= question.steps.length) hintBtn.disabled = true;
    });

    let keypad = null;
    if (question.choices?.length) {
      dock.append(h('div', { class: 'p2-choices', role: 'group', 'aria-label': 'Opções' },
        question.choices.map((c) =>
          h('button', { type: 'button', class: 'btn secondary large', onclick: () => answerChoice(c.value) }, c.label),
        ),
      ));
    } else if (shouldShowKeypad(ctx.settings.get(), isTouchDevice())) {
      keypad = createKeypad({ onKey: handleKey, allowDecimal: question.tolerance > 0 });
      dock.append(keypad);
    }

    stage.append(
      h('div', { class: question.text.length > 16 ? 'question long xlong' : question.text.length > 9 ? 'question long' : 'question', 'aria-live': 'polite', text: question.text }),
      answerEl,
      h('div', { class: 'p2-hint-row' }, hintBtn),
      hintSlot,
      feedbackEl,
    );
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
    view.hintBtn.disabled = true;
    showFeedback(h('div', { class: 'p2-ok', role: 'status' },
      icon('check', { size: 20 }),
      h('span', { text: 'Correto' }),
    ));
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
    view.answerEl.hidden = false;
    clear(dock); // o teclado (ou as opções) some ao revelar a resposta
    view.hintBtn.disabled = true;
    const solution = question.choices
      ? choiceLabel(question, question.answer)
      : formatNumber(question.answer);
    showFeedback(h('div', { class: 'p2-card', role: 'status' },
      h('div', { class: 'p2-verdict bad' }, icon('xmark', { size: 26 }), h('span', { text: 'Não foi dessa vez' })),
      h('div', { class: 'p2-solution' },
        h('span', { class: 'p2-solution-label', text: 'Resposta' }),
        h('span', { class: 'p2-solution-value', text: solution }),
      ),
      h('ol', { class: 'steps' }, question.steps.map((s) => h('li', { text: s }))),
      h('button', { type: 'button', class: 'btn brand', onclick: advance }, 'Próxima'),
    ));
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
    clear(stage);
    clear(dock);
    const total = outcomes.length;
    const correctCount = outcomes.filter(Boolean).length;
    const withHint = outcomes.filter((ok, i) => ok && hinted[i]).length;
    // Acerto com dica vale meio ponto para as estrelas.
    const earned = starsFor(correctCount - withHint / 2, TOTAL);
    ctx.progress.setLessonStars(lesson.id, earned);
    const best = ctx.progress.getLessonStars(lesson.id);
    countEl.textContent = `${TOTAL}/${TOTAL}`;
    meterFill.style.width = '100%';

    stage.append(
      h('div', { class: 'p2-summary' },
        h('p', { class: 'p2-summary-value', text: `${correctCount}/${total}` }),
        h('p', { class: 'p2-summary-label', text: 'acertos' }),
        withHint ? h('p', { class: 'p2-note', text: `${withHint} com dica` }) : null,
        h('div', { class: 'p2-stars' }, stars(earned)),
        h('p', { class: 'p2-note', text: `Melhor resultado nesta lição: ${best} de 3 estrelas.` }),
        h('div', { class: 'actions' },
          h('button', { type: 'button', class: 'btn', onclick: () => ctx.navigate(`#/lesson/${lesson.id}/practice`) }, 'Repetir'),
          h('a', { class: 'btn plain', href: '#/learn' }, 'Voltar às lições'),
        ),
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
