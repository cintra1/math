// Tela de partida: contagem regressiva na Ilha, Ilha como HUD (tempo, pontos, combo, vidas), entrada pelo
// teclado físico ou na tela, loop de tempo. A lógica de jogo é a mesma de antes (motor em core/modes.js).
import { h, formatMs, formatSeconds, clear, confirmDialog, isTouchDevice } from '../dom.js';
import { icon } from '../icons.js';
import { createKeypad } from '../keypad.js';
import { createIsland } from '../island.js';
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

// Conteúdo da Ilha em repouso: à esquerda o progresso (tempo, ou questão e tempo, ou acertos);
// à direita as vidas (●●○, na sobrevivência) e os pontos.
function islandSides(mode, s) {
  let left;
  if (mode.durationMs != null) left = formatMs(s.timeLeftMs);
  else if (mode.questionLimit != null) left = `${s.questionIndex}/${s.questionLimit} · ${formatSeconds(s.elapsedMs + s.penaltyMs)}`;
  else left = `${s.correct} acertos`;

  let right = formatNumber(s.score);
  if (mode.lives != null) {
    const lives = Math.max(0, s.lives ?? 0);
    right = `${'●'.repeat(lives)}${'○'.repeat(Math.max(0, mode.lives - lives))}  ${right}`;
  }
  return { left, right };
}

// Alerta visual: pouco tempo (partidas cronometradas) ou última vida (sobrevivência).
function isDanger(mode, s) {
  if (mode.durationMs != null) return s.timeLeftMs <= DANGER_TIME_MS;
  if (mode.lives != null) return s.lives === 1;
  return false;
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

  const island = createIsland();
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

  // Pular fica no topo, à direita da Ilha (não ocupa espaço da grade do teclado).
  const skipBtn = mode.canSkip
    ? h('button', { type: 'button', class: 'btn small secondary skip-btn', tabindex: '-1', title: 'Pular (Tab)' }, 'Pular')
    : null;
  if (skipBtn) press(skipBtn, skip);

  // Topo: botão sair circular (à esquerda), Ilha (centro), pular ou espaço (à direita).
  const exitBtn = h('a', { class: 'back-btn press', href: '#/play', 'aria-label': 'Sair da partida' },
    icon('chevron-left', { size: 20 }),
  );
  const top = h('div', { class: 'game-top' },
    exitBtn,
    island.el,
    skipBtn ?? h('span', { class: 'top-spacer', 'aria-hidden': 'true' }),
  );

  const gameArea = h('div', { class: 'game-area' },
    h('p', { class: 'game-mode micro', text: mode.name }),
    questionEl,
    answerEl,
    tfButtons,
    keypad,
  );

  const play = h('div', { class: 'play is-countdown' },
    top,
    timerBar,
    gameArea,
  );

  container.append(play);

  // Estado inicial da Ilha (antes da primeira questão), para não aparecer vazia.
  island.setIdle(islandSides(mode, {
    timeLeftMs: mode.durationMs,
    questionIndex: 1,
    questionLimit: mode.questionLimit,
    elapsedMs: 0,
    penaltyMs: 0,
    correct: 0,
    lives: mode.lives,
    score: 0,
  }));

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

  // Ilha: acerto mostra "+pontos"; erro mostra "−pontos" (ou ✕ sem penalidade); a cada 5 acertos seguidos, combo.
  function announce(res) {
    if (res.correct) {
      const s = game.state(Date.now());
      if (s.streak >= COMBO_MIN_STREAK && s.streak % COMBO_MIN_STREAK === 0) {
        island.expand([icon('flame', { size: 18 }), `Combo ×${formatNumber(comboMultiplier(s.streak))}`], { tone: 'brand' });
      } else {
        island.flash(`+${formatNumber(res.points)}`, { tone: 'good' });
      }
    } else if (res.points < 0) {
      island.flash(`−${formatNumber(-res.points)}`, { tone: 'bad' });
    } else {
      island.flash(icon('xmark', { size: 18 }), { tone: 'bad' });
    }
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
      showQuestion(q.text);
    }
    renderAnswer();
    const s = game.state(now);
    island.setIdle(islandSides(mode, s));
    island.el.classList.toggle('is-danger', isDanger(mode, s));
    if (timerBar) updateTimer(s);
  }

  function stop() {
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    clearTimeout(pulseTimer);
    document.removeEventListener('keydown', onKeyDown);
  }

  // A Ilha não é removida aqui: ela sai na transição (morph) para o resultado.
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
    announce(res);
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
      island.flash(icon('xmark', { size: 18 }), { tone: 'bad' });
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

  // Contagem 3-2-1-Vai na Ilha (hero no centro). "Vai!" libera a Ilha para o topo.
  function countdownStep() {
    if (phase !== 'countdown') return;
    if (countdownIdx >= COUNTDOWN.length) {
      startGame();
      return;
    }
    island.countdown(COUNTDOWN[countdownIdx++]);
    timer = setTimeout(countdownStep, COUNTDOWN_STEP_MS);
  }

  document.addEventListener('keydown', onKeyDown);
  countdownStep();

  return () => {
    phase = 'done';
    stop();
  };
}
