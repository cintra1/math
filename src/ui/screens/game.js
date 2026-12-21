// Tela de partida: contagem regressiva, HUD, entrada pelo teclado físico ou na tela, loop de tempo.
import { h, header, formatMs, formatSeconds, clear, confirmDialog, isTouchDevice } from '../dom.js';
import { icon } from '../icons.js';
import { createKeypad } from '../keypad.js';
import { shouldShowKeypad } from '../../core/settings.js';
import { createGame, getMode } from '../../core/modes.js';
import { checkAnswer, OPERATIONS, DIFFICULTIES } from '../../core/questions.js';
import { comboMultiplier } from '../../core/scoring.js';
import { formatNumber } from '../../core/format.js';

const MAX_DIGITS = 12;
const COUNTDOWN = ['3', '2', '1', 'Vai!'];
const COUNTDOWN_STEP_MS = 700;
const PULSE_MS = { 'flash-ok': 160, shake: 320 };
const COMBO_MIN_STREAK = 5;
const DANGER_TIME_MS = 10000;
const MODIFIERS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock']);

// Resposta imediata no ponteiro, sem roubar o foco (Enter não deve disparar o botão de novo).
function press(el, fn) {
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    fn();
  });
  el.addEventListener('mousedown', (e) => e.preventDefault());
  el.addEventListener('click', (e) => {
    if (e.detail === 0) fn();
  });
}

// HUD: cada item tem um valor (span que recebe o texto ou os ícones) e um rótulo em caixa normal.
function buildHud(mode) {
  const items = {};
  const add = (key, label, cls, lead = null) => {
    const value = h('span', { class: 'hud-value', text: '—' });
    if (lead) value.prepend(lead);
    const el = h('div', { class: cls ? `hud-item ${cls}` : 'hud-item' },
      value,
      h('span', { class: 'hud-label', text: label }),
    );
    items[key] = { el, value };
    return el;
  };

  const cells = [];
  if (mode.durationMs != null) cells.push(add('primary', 'Tempo'));
  else if (mode.questionLimit != null) {
    cells.push(add('primary', 'Questão'));
    cells.push(add('time', 'Tempo'));
  } else cells.push(add('primary', 'Acertos'));
  if (mode.lives != null) cells.push(add('lives', 'Vidas', 'lives'));
  cells.push(add('score', 'Pontos'));
  cells.push(add('combo', 'Combo', 'combo', icon('flame', { size: 18 })));
  items.combo.el.style.display = 'none';

  let livesShown = -1;

  function update(s) {
    if (mode.durationMs != null) {
      items.primary.value.textContent = formatMs(s.timeLeftMs);
      items.primary.el.classList.toggle('danger', s.timeLeftMs <= DANGER_TIME_MS);
    } else if (mode.questionLimit != null) {
      items.primary.value.textContent = `${s.questionIndex}/${s.questionLimit}`;
      items.time.value.textContent = formatSeconds(s.elapsedMs + s.penaltyMs);
    } else {
      items.primary.value.textContent = String(s.correct);
    }
    if (items.lives && s.lives !== livesShown) {
      livesShown = s.lives;
      clear(items.lives.value);
      for (let i = 0; i < mode.lives; i++) {
        const heart = icon('heart-fill', { size: 18 });
        heart.classList.add(i < s.lives ? 'on' : 'off');
        items.lives.value.append(heart);
      }
      items.lives.el.classList.toggle('danger', s.lives === 1);
    }
    items.score.value.textContent = formatNumber(s.score);
    const comboOn = s.streak >= COMBO_MIN_STREAK;
    items.combo.el.style.display = comboOn ? '' : 'none';
    if (comboOn) items.combo.value.lastChild.textContent = `×${formatNumber(comboMultiplier(s.streak))}`;
  }

  return { root: h('div', { class: 'hud' }, cells), update };
}

function keyToInput(key) {
  if (/^[0-9]$/.test(key)) return key;
  switch (key) {
    case '-': return '-';
    case ',':
    case '.': return ',';
    case 'Backspace': return 'Backspace';
    case 'Enter': return 'Enter';
    default: return null;
  }
}

export function render(container, params, ctx) {
  const mode = getMode(params.mode);
  if (!mode || mode.id === 'practice') {
    ctx.navigate('#/play');
    return;
  }
  const operation = OPERATIONS.some((o) => o.id === params.op) ? params.op : 'mixed';
  const difficulty = DIFFICULTIES.some((d) => d.id === params.diff) ? params.diff : 'medium';
  const isTF = mode.format === 'truefalse';

  let game = null;
  let phase = 'countdown'; // countdown | running | done
  let buffer = '';
  let shown = null;
  let raf = 0;
  let timer = 0;
  let pulseTimer = 0;
  let countdownIdx = 0;

  // Durante a partida, qualquer saída (voltar do navegador, ‹, Esc) passa por esta confirmação.
  const leaveGuard = () => confirmDialog('Sair da partida? O progresso desta partida será perdido.', {
    okLabel: 'Sair',
    cancelLabel: 'Continuar jogando',
  });

  const hud = buildHud(mode);
  const fill = h('span');
  const timerBar = mode.perQuestion
    ? h('div', { class: 'timer-bar', attrs: { 'aria-hidden': 'true' } }, fill)
    : null;

  const questionEl = h('div', { class: 'question', attrs: { 'aria-live': 'polite' } });
  const answerEl = isTF ? null : h('div', { class: 'answer' });
  const showKeypad = !isTF && shouldShowKeypad(ctx.settings.get(), isTouchDevice());
  const keypad = showKeypad ? createKeypad({ onKey: (key) => input(key) }) : null;

  const tfButton = (label, hint, cls, value, iconName) => {
    const btn = h('button', { type: 'button', class: cls, tabindex: '-1' },
      icon(iconName, { size: 26 }),
      h('span', { class: 'tf-label', text: label }),
      h('span', { class: 'key-hint', text: hint }),
    );
    press(btn, () => answer(value));
    return btn;
  };
  const tfButtons = isTF
    ? h('div', { class: 'tf-buttons' },
        tfButton('Verdadeiro', '← ou V', 'tf-true', '1', 'check'),
        tfButton('Falso', '→ ou F', 'tf-false', '0', 'xmark'),
      )
    : null;

  // Pular fica na barra de navegação (não ocupa espaço da grade do teclado).
  const skipBtn = mode.canSkip
    ? h('button', { type: 'button', class: 'btn small secondary skip-btn', tabindex: '-1', title: 'Pular (Tab)' }, 'Pular')
    : null;
  if (skipBtn) press(skipBtn, skip);

  const back = header(mode.name, {
    back: '#/play',
    backLabel: 'Jogar',
    large: false,
    trailing: skipBtn,
  });

  const gameArea = h('div', { class: 'game-area' },
    questionEl,
    answerEl,
    tfButtons,
    keypad,
  );

  const play = h('div', { class: 'play is-countdown' },
    hud.root,
    timerBar,
    gameArea,
  );

  container.append(back, play);

  function showQuestion(text) {
    clear(questionEl);
    const at = text.indexOf('  (');
    // Equações completas (V/F, oculto) não cabem no tamanho grande numa linha de celular.
    questionEl.classList.toggle('long', (at > 0 ? at : text.length) > 9);
    if (at > 0) {
      questionEl.append(text.slice(0, at), h('span', { class: 'question-sub', text: text.slice(at).trim() }));
    } else {
      questionEl.append(text);
    }
  }

  function renderAnswer() {
    if (!answerEl) return;
    answerEl.classList.toggle('empty-hint', buffer === '');
    answerEl.textContent = buffer === '' ? 'Sua resposta' : buffer;
  }

  function pulse(cls) {
    const el = isTF ? questionEl : answerEl;
    clearTimeout(pulseTimer);
    el.classList.remove('flash-ok', 'shake');
    void el.offsetWidth; // reinicia a animação
    el.classList.add(cls);
    pulseTimer = setTimeout(() => el.classList.remove(cls), PULSE_MS[cls]);
  }

  function updateTimer(s) {
    const pq = mode.perQuestion;
    const limit = Math.max(pq.minMs, pq.startMs * pq.factor ** Math.floor(s.correct / pq.every));
    const ratio = Math.max(0, Math.min(1, s.questionTimeLeftMs / limit));
    fill.style.width = `${(ratio * 100).toFixed(1)}%`;
    timerBar.classList.toggle('warn', ratio < 0.5 && ratio >= 0.25);
    timerBar.classList.toggle('danger', ratio < 0.25);
  }

  // Sincroniza a tela com o estado do jogo; uma questão nova limpa a resposta digitada.
  function refresh(now = Date.now()) {
    const q = game.question;
    if (q !== shown) {
      shown = q;
      buffer = '';
      questionEl.classList.remove('countdown', 'count-tick');
      showQuestion(q.text);
    }
    renderAnswer();
    const s = game.state(now);
    hud.update(s);
    if (timerBar) updateTimer(s);
  }

  function stop() {
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    clearTimeout(pulseTimer);
    document.removeEventListener('keydown', onKeyDown);
  }

  function finish() {
    if (phase === 'done') return;
    phase = 'done';
    stop();
    const result = game.result();
    if (mode.ranked) {
      for (const item of result.history) {
        ctx.progress.recordAnswer(item.operation, item.correct, item.timeMs);
      }
    }
    ctx.lastResult = { result, mode };
    ctx.feedback.finish();
    ctx.setLeaveGuard(null);
    ctx.navigate('#/result', { replace: true });
  }

  function settle(res) {
    if (res.finished) {
      finish();
      return;
    }
    if (res.correct) ctx.feedback.correct();
    else ctx.feedback.wrong();
    pulse(res.correct ? 'flash-ok' : 'shake');
    refresh();
  }

  function send(raw) {
    const res = game.submit(raw, Date.now());
    buffer = '';
    settle(res);
  }

  function answer(value) {
    if (phase !== 'running') return;
    send(value);
  }

  function skip() {
    if (phase !== 'running' || !mode.canSkip) return;
    const res = game.skip(Date.now());
    buffer = '';
    if (res.finished) finish();
    else refresh();
  }

  function input(key) {
    if (phase !== 'running' || isTF) return;
    if (key === 'Backspace') {
      buffer = buffer.slice(0, -1);
      renderAnswer();
      return;
    }
    if (key === 'Enter') {
      if (buffer !== '') send(buffer);
      return;
    }
    if (key === '-' && buffer !== '') return;
    if (key === ',' && (buffer === '' || buffer === '-' || buffer.includes(','))) return;
    if (buffer.length >= MAX_DIGITS) return;
    buffer += key;
    // Aceita assim que a resposta estiver correta; senão só mostra o que foi digitado.
    if (checkAnswer(game.question, buffer)) send(buffer);
    else renderAnswer();
  }

  function onKeyDown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || MODIFIERS.has(e.key)) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      ctx.navigate('#/'); // na partida em andamento, a guarda de saída pergunta antes
      return;
    }

    if (phase === 'countdown') {
      if (e.repeat) return;
      e.preventDefault();
      startGame();
      return;
    }
    if (phase !== 'running') return;

    if (e.key === 'Tab') {
      e.preventDefault();
      skip();
      return;
    }

    if (isTF) {
      if (e.key === 'ArrowLeft' || e.key === 'v' || e.key === 'V') {
        e.preventDefault();
        answer('1');
      } else if (e.key === 'ArrowRight' || e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        answer('0');
      }
      return;
    }

    const key = keyToInput(e.key);
    if (key === null) return;
    e.preventDefault();
    input(key);
  }

  function frame() {
    raf = requestAnimationFrame(frame);
    const now = Date.now();
    const t = game.tick(now);
    if (t.finished) {
      finish();
      return;
    }
    if (t.questionTimedOut) {
      ctx.feedback.wrong();
      pulse('shake');
    }
    refresh(now);
  }

  function startGame() {
    if (phase !== 'countdown') return;
    clearTimeout(timer);
    phase = 'running';
    play.classList.remove('is-countdown');
    ctx.setLeaveGuard(leaveGuard);
    game = createGame({ modeId: mode.id, operation, difficulty, now: Date.now() });
    refresh();
    raf = requestAnimationFrame(frame);
  }

  function showCountdown(text) {
    showQuestion(text);
    questionEl.classList.add('countdown');
    questionEl.classList.remove('count-tick');
    void questionEl.offsetWidth; // reinicia a animação de cada número
    questionEl.classList.add('count-tick');
  }

  function countdownStep() {
    if (phase !== 'countdown') return;
    if (countdownIdx >= COUNTDOWN.length) {
      startGame();
      return;
    }
    showCountdown(COUNTDOWN[countdownIdx++]);
    timer = setTimeout(countdownStep, COUNTDOWN_STEP_MS);
  }

  document.addEventListener('keydown', onKeyDown);
  countdownStep();

  return () => {
    phase = 'done';
    stop();
  };
}
