// Treino: escolha de operação/dificuldade e prática sem tempo, com explicação após cada resposta.
import { h, header, clear, isTouchDevice } from '../dom.js';
import { icon } from '../icons.js';
import { operationGlyph } from '../art.js';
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

// Cartão de operação: símbolo grande em display + nome. Selecionado = borda de marca (.card.selectable).
function operationCard(op, selected, onPick) {
  return h('button', {
    type: 'button',
    class: 'card selectable op-card',
    dataset: { op: op.id },
    'aria-pressed': selected ? 'true' : 'false',
    onclick: () => onPick(op.id),
  },
    h('span', { class: 'op-glyph', 'aria-hidden': 'true', text: operationGlyph(op.id) }),
    h('span', { class: 'card-title', text: op.label }),
  );
}

// Seletor de operação e dificuldade (rota '#/train' sem parâmetros válidos).
// Os elementos são atualizados no lugar (não redesenhados) para o indicador do slider deslizar com mola.
function renderSetup(container, ctx) {
  const state = { op: DEFAULT_OP, diff: DEFAULT_DIFF };
  const start = () => ctx.navigate(`#/train?op=${state.op}&diff=${state.diff}`);

  const cards = TRAIN_OPERATIONS.map((op) => operationCard(op, op.id === state.op, (id) => {
    state.op = id;
    for (const card of cards) card.setAttribute('aria-pressed', String(card.dataset.op === id));
  }));

  const slider = h('div', { class: 'slider3', role: 'radiogroup', 'aria-label': 'Dificuldade' },
    DIFFICULTIES.map((d) => h('button', {
      type: 'button',
      role: 'radio',
      'aria-checked': d.id === state.diff ? 'true' : 'false',
      onclick: () => {
        state.diff = d.id;
        const idx = DIFFICULTIES.findIndex((x) => x.id === d.id);
        slider.style.setProperty('--idx', String(Math.max(0, idx)));
        for (const btn of slider.querySelectorAll('button')) {
          btn.setAttribute('aria-checked', String(btn.textContent === d.label));
        }
      },
      text: d.label,
    })),
  );
  slider.style.setProperty('--idx', String(Math.max(0, DIFFICULTIES.findIndex((d) => d.id === state.diff))));

  const onKey = (e) => {
    if (e.key === 'Enter' && !e.target.closest?.('button')) start();
  };
  document.addEventListener('keydown', onKey);
  container.append(
    header('Treino', { back: '#/', backLabel: 'Início' }),
    h('p', { class: 'p2-intro', text: 'Pratique sem pressa. Depois de cada resposta, veja a explicação passo a passo.' }),
    h('section', { class: 'group' },
      h('h2', { class: 'section-title', text: 'Operação' }),
      h('div', { class: 'op-grid' }, cards),
    ),
    h('section', { class: 'group' },
      h('h2', { class: 'section-title', text: 'Dificuldade' }),
      slider,
    ),
    h('div', { class: 'actions train-start' },
      h('button', { type: 'button', class: 'btn brand large', onclick: start }, 'Começar'),
    ),
  );
  return () => document.removeEventListener('keydown', onKey);
}

function stepsList(steps) {
  return h('ol', { class: 'steps' }, steps.map((s) => h('li', { text: s })));
}

function metric(value, label) {
  return h('div', { class: 'metric' },
    h('span', { class: 'metric-value', text: value }),
    h('span', { class: 'metric-label', text: label }),
  );
}

function playTraining(container, { op, diff }, ctx) {
  const opInfo = OPERATIONS.find((o) => o.id === op);
  const diffInfo = DIFFICULTIES.find((d) => d.id === diff);
  const game = createGame({ modeId: 'practice', operation: op, difficulty: diff });

  let acertos = 0;
  let erros = 0;
  let totalMs = 0;
  let pending = null; // resultado da questão atual enquanto o painel está aberto
  let qStart = Date.now();
  let buffer = '';
  let explanation = null;
  let listening = true;

  const hudCorrect = h('span', { class: 'hud-value', text: '0' });
  const hudWrong = h('span', { class: 'hud-value', text: '0' });
  const hud = h('div', { class: 'hud p2-hud' },
    h('div', { class: 'hud-item' }, h('span', { class: 'hud-label', text: 'Acertos' }), hudCorrect),
    h('div', { class: 'hud-item' }, h('span', { class: 'hud-label', text: 'Erros' }), hudWrong),
    h('div', { class: 'hud-item' }, h('span', { class: 'hud-label', text: 'Nível' }), h('span', { class: 'hud-value', text: diffInfo.label })),
  );
  const stage = h('div', { class: 'p2-stage' });
  const dock = h('div', { class: 'p2-dock' });
  const body = h('div', { class: 'p2-play' }, stage, dock);
  const endBtn = h('button', { type: 'button', class: 'btn plain', onclick: () => finish() }, 'Encerrar');

  container.append(
    header(opInfo.label, { back: '#/train', backLabel: 'Treino', large: false, trailing: endBtn }),
    hud,
    body,
  );

  const answerEl = () => stage.querySelector('.answer');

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
    clear(stage);
    clear(dock);
    const showKeypad = shouldShowKeypad(ctx.settings.get(), isTouchDevice());
    stage.append(
      h('div', { class: question.text.length > 9 ? 'question long' : 'question', 'aria-live': 'polite', text: question.text }),
      h('div', { class: 'answer', 'aria-label': 'Sua resposta' }),
    );
    if (showKeypad) dock.append(createKeypad({ onKey: handleKey, allowDecimal: question.tolerance > 0 }));
    drawAnswer();
  }

  // Painel com a explicação; substitui o teclado até a próxima questão.
  function showPanel(result) {
    clear(dock);
    const el = answerEl();
    if (el) {
      el.className = `answer ${result.correct ? 'flash-ok' : 'wrong'}`;
      el.textContent = result.given || '—';
    }
    const { correct, given, expected, explanationForQuestion, questionText } = result;
    const children = [
      h('div', { class: `p2-verdict ${correct ? 'ok' : 'bad'}` },
        icon(correct ? 'check' : 'xmark', { size: 26 }),
        h('span', { text: correct ? 'Correto' : 'Errado' }),
      ),
      h('p', { class: 'p2-note', text: questionText }),
      h('div', { class: 'p2-solution' },
        h('span', { class: 'p2-solution-label', text: 'Resposta' }),
        h('span', { class: 'p2-solution-value', text: formatNumber(expected) }),
      ),
    ];
    if (!correct) children.push(h('p', { class: 'p2-note', text: `Você respondeu: ${given || '—'}` }));
    children.push(stepsList(explanationForQuestion.steps));
    const links = [];
    if (explanationForQuestion.lessonId) {
      links.push(h('a', { class: 'btn plain', href: `#/lesson/${explanationForQuestion.lessonId}` }, 'Ver lição'));
    }
    links.push(h('button', { type: 'button', class: 'btn brand', onclick: next }, 'Próxima'));
    children.push(h('div', { class: 'actions' }, links));
    stage.append(h('div', { class: 'p2-card', role: 'status' }, children));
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
    clear(stage);
    clear(dock);
    endBtn.remove();
    const answered = acertos + erros;
    const precision = answered ? `${Math.round((acertos / answered) * 100)}%` : '—';
    const avg = answered ? `${((totalMs / answered) / 1000).toFixed(1).replace('.', ',')} s` : '—';
    stage.append(
      h('div', { class: 'p2-summary' },
        h('p', { class: 'p2-summary-value', text: precision }),
        h('p', { class: 'p2-summary-label', text: 'de precisão' }),
        h('div', { class: 'metrics' },
          metric(String(acertos), 'Acertos'),
          metric(String(erros), 'Erros'),
          metric(avg, 'Tempo médio'),
        ),
        h('div', { class: 'actions' },
          h('button', { type: 'button', class: 'btn', onclick: () => ctx.navigate(`#/train?op=${op}&diff=${diff}`) }, 'Treinar de novo'),
          h('a', { class: 'btn plain', href: '#/train' }, 'Trocar operação'),
          h('a', { class: 'btn plain', href: '#/stats' }, 'Ver estatísticas'),
        ),
      ),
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
