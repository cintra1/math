// Treino: escolha de operação/dificuldade e prática sem tempo, com explicação após cada resposta.
import { h, header, clear, isTouchDevice } from '../dom.js';
import { createKeypad } from '../keypad.js';
import { shouldShowKeypad } from '../../core/settings.js';
import { createGame } from '../../core/modes.js';
import { OPERATIONS, DIFFICULTIES, checkAnswer } from '../../core/questions.js';
import { formatNumber } from '../../core/format.js';
import { explainQuestion } from '../../learn/solver.js';

const TRAIN_OPERATIONS = OPERATIONS.filter((op) => op.id !== 'mixed');
const DEFAULT_OP = 'add';
const DEFAULT_DIFF = 'easy';
const MAX_CHARS = 12;

function chipGroup(label, items, selectedId, onPick) {
  return h('section', { class: 'stack' },
    h('h2', { class: 'group-title', text: label }),
    h('div', { class: 'chips', role: 'group', 'aria-label': label },
      items.map((item) => h('button', {
        type: 'button',
        class: `chip${item.id === selectedId ? ' selected' : ''}`,
        'aria-pressed': item.id === selectedId ? 'true' : 'false',
        onclick: () => onPick(item.id),
        text: item.label,
      })),
    ),
  );
}

// Seletor de operação e dificuldade (rota '#/train' sem parâmetros válidos).
function renderSetup(container, ctx) {
  const state = { op: DEFAULT_OP, diff: DEFAULT_DIFF };
  const area = h('div', { class: 'stack' });
  const start = () => ctx.navigate(`#/train?op=${state.op}&diff=${state.diff}`);

  const draw = () => {
    clear(area);
    area.append(
      chipGroup('Operação', TRAIN_OPERATIONS, state.op, (id) => { state.op = id; draw(); }),
      chipGroup('Dificuldade', DIFFICULTIES, state.diff, (id) => { state.diff = id; draw(); }),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn primary block', onclick: start }, 'Começar'),
      ),
    );
  };

  const onKey = (e) => {
    if (e.key === 'Enter' && !e.target.closest?.('button')) start();
  };
  document.addEventListener('keydown', onKey);
  container.append(
    header('Treino', { back: '#/' }),
    h('p', { class: 'muted', text: 'Pratique sem pressa. Depois de cada resposta, veja a explicação passo a passo.' }),
    area,
  );
  draw();
  return () => document.removeEventListener('keydown', onKey);
}

function stepsList(steps) {
  return h('ol', { class: 'steps' }, steps.map((s) => h('li', { text: s })));
}

function playTraining(container, { op, diff }, ctx) {
  const opInfo = OPERATIONS.find((o) => o.id === op);
  const diffInfo = DIFFICULTIES.find((d) => d.id === diff);
  const game = createGame({ modeId: 'practice', operation: op, difficulty: diff });

  let acertos = 0;
  let erros = 0;
  let totalMs = 0;
  let pending = null; // { explanation, correct, given, expected, question } enquanto o painel está aberto
  let qStart = Date.now();
  let buffer = '';
  let explanation = null;
  let listening = true;

  const hudCorrect = h('span', { class: 'hud-value', text: '0' });
  const hudWrong = h('span', { class: 'hud-value', text: '0' });
  const hud = h('div', { class: 'hud' },
    h('div', { class: 'hud-item' }, h('span', { class: 'hud-label', text: 'Acertos' }), hudCorrect),
    h('div', { class: 'hud-item' }, h('span', { class: 'hud-label', text: 'Erros' }), hudWrong),
    h('div', { class: 'hud-item' }, h('span', { class: 'hud-label', text: 'Nível' }), h('span', { class: 'hud-value', text: diffInfo.label })),
  );
  const body = h('div', { class: 'stack' });
  const endBtn = h('button', { type: 'button', class: 'btn ghost block', onclick: () => finish() }, 'Encerrar');

  container.append(header(`Treino · ${opInfo.label}`, { back: '#/train' }), hud, body);

  const answerEl = () => body.querySelector('.answer');
  const keypadEl = () => body.querySelector('.keypad');

  function drawAnswer(extraClass = null) {
    const el = answerEl();
    if (!el) return;
    const empty = !buffer && !pending;
    el.className = ['answer', empty ? 'empty-hint' : null, extraClass].filter(Boolean).join(' ');
    el.textContent = buffer || 'sua resposta';
  }

  function renderQuestion() {
    const question = game.question;
    buffer = '';
    pending = null;
    explanation = safeExplain(question);
    qStart = Date.now();
    clear(body);
    const showKeypad = shouldShowKeypad(ctx.settings.get(), isTouchDevice());
    body.append(...[
      h('div', { class: 'question', 'aria-live': 'polite', text: question.text }),
      h('div', { class: 'answer', 'aria-label': 'Sua resposta' }),
      showKeypad ? createKeypad({ onKey: handleKey, allowDecimal: question.tolerance > 0 }) : null,
      endBtn,
    ].filter(Boolean));
    drawAnswer();
  }

  // Mostra o painel com a explicação; a questão anterior já foi registrada.
  function showPanel(result) {
    const { correct, given, expected, explanationForQuestion, questionText } = result;
    const keypad = keypadEl();
    if (keypad) keypad.style.display = 'none';
    const el = answerEl();
    if (el) {
      el.className = `answer ${correct ? 'flash-ok' : 'wrong'}`;
      el.textContent = given || '—';
    }
    const children = [
      h('div', { class: 'verdict', text: correct ? 'Correto! ✅' : 'Errado ❌' }),
      h('div', { class: 'solution', text: `${questionText} → resposta: ${formatNumber(expected)}` }),
    ];
    if (!correct) children.push(h('div', { class: 'muted', text: `Você respondeu: ${given || '—'}` }));
    children.push(stepsList(explanationForQuestion.steps));
    if (explanationForQuestion.lessonId) {
      children.push(h('a', { class: 'btn ghost', href: `#/lesson/${explanationForQuestion.lessonId}` }, 'Ver lição'));
    }
    children.push(h('button', { type: 'button', class: 'btn primary block', onclick: next }, 'Próxima (Enter)'));
    const panel = h('div', { class: `feedback ${correct ? 'ok' : 'bad'}`, role: 'status' }, children);
    body.insertBefore(panel, endBtn);
  }

  function submit(raw) {
    const question = game.question;
    const now = Date.now();
    const timeMs = now - qStart;
    const explanationForQuestion = explanation;
    const res = game.submit(raw, now);
    ctx.progress.recordAnswer(question.operation, res.correct, timeMs);
    totalMs += timeMs;
    if (res.correct) acertos++;
    else erros++;
    if (res.correct) ctx.feedback.correct();
    else ctx.feedback.wrong();
    hudCorrect.textContent = String(acertos);
    hudWrong.textContent = String(erros);
    pending = { correct: res.correct };
    showPanel({
      correct: res.correct,
      given: raw,
      expected: res.expected,
      explanationForQuestion: explanationForQuestion ?? { lessonId: null, steps: question.steps ?? [] },
      questionText: question.text,
    });
  }

  function next() {
    if (!listening) return;
    renderQuestion();
  }

  function handleKey(key) {
    if (pending) {
      if (key === 'Enter') next();
      return;
    }
    if (key === 'Enter') {
      if (buffer) submit(buffer);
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
    if (buffer && checkAnswer(game.question, buffer)) submit(buffer);
  }

  function onDocKey(e) {
    if (!listening || e.ctrlKey || e.metaKey || e.altKey) return;
    const { key } = e;
    if (key === 'Enter' || key === 'Backspace') {
      e.preventDefault(); // evita o clique duplicado em botão focado
      handleKey(key);
    } else if (/^[0-9]$/.test(key) || key === '-') {
      handleKey(key);
    } else if (key === ',' || key === '.') {
      handleKey(',');
    }
  }

  function finish() {
    if (!listening) return;
    listening = false;
    document.removeEventListener('keydown', onDocKey);
    game.finish(Date.now());
    clear(body);
    const answered = acertos + erros;
    const precision = answered ? `${Math.round((acertos / answered) * 100)}%` : '—';
    const avg = answered ? `${((totalMs / answered) / 1000).toFixed(1).replace('.', ',')} s` : '—';
    body.append(
      h('div', { class: 'summary-main' },
        h('div', { class: 'big', text: precision }),
        h('div', { class: 'big-label', text: 'de precisão' }),
      ),
      h('div', { class: 'stats-grid' },
        stat('Acertos', acertos),
        stat('Erros', erros),
        stat('Tempo médio', avg),
      ),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn primary', onclick: () => ctx.navigate(`#/train?op=${op}&diff=${diff}`) }, 'Treinar de novo'),
        h('a', { class: 'btn ghost', href: '#/train' }, 'Trocar operação'),
        h('a', { class: 'btn ghost', href: '#/stats' }, 'Ver estatísticas'),
      ),
    );
  }

  function stat(label, value) {
    return h('div', { class: 'stat' },
      h('span', { class: 'value', text: String(value) }),
      h('span', { class: 'label', text: label }),
    );
  }

  document.addEventListener('keydown', onDocKey);
  renderQuestion();
  return () => {
    listening = false;
    document.removeEventListener('keydown', onDocKey);
  };
}

// explainQuestion nunca deve derrubar a tela: se falhar, o painel mostra só a resposta.
function safeExplain(question) {
  try {
    return explainQuestion(question);
  } catch (error) {
    console.error(error);
    return null;
  }
}

export function render(container, params, ctx) {
  const validOp = TRAIN_OPERATIONS.some((o) => o.id === params.op);
  const validDiff = DIFFICULTIES.some((d) => d.id === params.diff);
  if (!validOp || !validDiff) {
    return renderSetup(container, ctx);
  }
  return playTraining(container, { op: params.op, diff: params.diff }, ctx);
}
