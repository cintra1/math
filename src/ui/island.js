// A Ilha: pílula preta no topo que vive durante a partida e se transforma (contracts/identity.md §5).
// Estados: repouso (idle), flash (acerto/erro, volta sozinha), expand (combo, volta sozinha), hero (contagem).
// Reduced motion: sem escala, tremida nem largura animada; só troca de conteúdo com fade de 120 ms.
import { h } from './dom.js';
import { prefersReducedMotion, springEasing } from './motion.js';

const TONES = ['good', 'bad', 'brand'];
const RELEASE_HOLD_MS = 700;

// Conteúdo aceito: texto, nó ou lista de nós/textos.
function fill(slot, content) {
  while (slot.firstChild) slot.removeChild(slot.firstChild);
  const items = Array.isArray(content) ? content : [content];
  for (const item of items) {
    if (item === null || item === undefined || item === false) continue;
    slot.append(item instanceof Node ? item : document.createTextNode(String(item)));
  }
}

const textOf = (content) => (Array.isArray(content) ? content : [content])
  .map((c) => (c instanceof Node ? c.textContent : String(c ?? '')))
  .join('');

// createIsland({ compact }) → { el, setIdle, flash, expand, countdown, destroy }
export function createIsland({ compact = false } = {}) {
  const left = h('span', { class: 'island-side island-left' });
  const center = h('span', { class: 'island-center' });
  const right = h('span', { class: 'island-side island-right' });
  const el = h('div', {
    class: `island${compact ? ' island--compact' : ''}`,
    role: 'status',
    'aria-live': 'polite',
  }, left, center, right);

  let idle = { left: '', right: '' };
  let timer = 0;
  let mode = 'idle'; // 'idle' | 'flash' | 'expand' | 'hero'
  let heroFinal = false;
  const reduce = () => prefersReducedMotion();

  const cancelTimer = () => {
    if (timer) clearTimeout(timer);
    timer = 0;
  };

  function clearTone() {
    for (const t of TONES) el.classList.remove(`tone-${t}`);
  }

  function setTone(tone) {
    clearTone();
    if (tone && TONES.includes(tone)) el.classList.add(`tone-${tone}`);
  }

  // Volta ao repouso: conteúdo de idle, sem flash/expand/hero.
  function restore() {
    cancelTimer();
    mode = 'idle';
    el.classList.remove('is-expanded', 'is-flash', 'island--hero');
    el.style.removeProperty('--grow');
    clearTone();
    fill(center, '');
    fill(left, idle.left);
    fill(right, idle.right);
  }

  // Animação de centro (texto que sobe e some).
  function popCenter(content, hold) {
    const pop = h('span', { class: 'island-pop' }, content);
    fill(center, '');
    center.append(pop);
    if (reduce()) {
      pop.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'ease-out' });
    } else {
      pop.animate([
        { opacity: 0, transform: 'translateY(8px)', offset: 0 },
        { opacity: 1, transform: 'translateY(0)', offset: 0.18 },
        { opacity: 1, transform: 'translateY(0)', offset: 0.78 },
        { opacity: 0, transform: 'translateY(-8px)', offset: 1 },
      ], { duration: hold, easing: 'linear' });
    }
  }

  // setIdle({ left, right }): só toca o DOM se o texto mudou.
  function setIdle({ left: l = '', right: r = '' } = {}) {
    const next = { left: textOf(l), right: textOf(r) };
    const same = next.left === idle.left && next.right === idle.right;
    idle = { left: l, right: r };
    if (same || mode !== 'idle') return;
    if (textOf(left) !== next.left) fill(left, l);
    if (textOf(right) !== next.right) fill(right, r);
  }

  // flash(text, { tone, hold }): acerto/erro. Expande um pouco com mola, mostra o texto e volta.
  function flash(text, { tone = 'good', hold = 700 } = {}) {
    cancelTimer();
    if (mode === 'hero') return;
    mode = 'flash';
    el.classList.remove('is-expanded');
    setTone(tone);
    if (reduce()) {
      el.classList.add('is-flash');
      popCenter(text, 120);
      timer = setTimeout(restore, 120 + 80);
      return;
    }
    el.classList.add('is-flash');
    el.style.setProperty('--grow', '20px');
    popCenter(text, hold);
    if (tone === 'bad') {
      el.animate([
        { transform: 'translateX(0)' },
        { transform: 'translateX(-6px)', offset: 0.2 },
        { transform: 'translateX(6px)', offset: 0.45 },
        { transform: 'translateX(-4px)', offset: 0.7 },
        { transform: 'translateX(0)' },
      ], { duration: 280, easing: 'ease-in-out' });
    } else {
      el.animate([
        { transform: 'scale(1)' },
        { transform: 'scale(1.04)', offset: 0.35 },
        { transform: 'scale(1)' },
      ], { duration: 420, easing: springEasing(true) });
    }
    timer = setTimeout(restore, hold);
  }

  // expand(content, { hold, tone }): combo. A pílula cresce a 72 px e mostra o conteúdo; depois volta.
  function expand(content, { hold = 1100, tone = 'brand' } = {}) {
    cancelTimer();
    if (mode === 'hero') return;
    mode = 'expand';
    setTone(tone);
    el.classList.add('is-expanded');
    fill(center, '');
    const body = h('span', { class: 'island-expanded' }, content);
    center.append(body);
    if (!reduce()) {
      body.animate([
        { opacity: 0, filter: 'blur(8px)', transform: 'translateY(6px)' },
        { opacity: 1, filter: 'blur(0px)', transform: 'none' },
      ], { duration: 450, easing: springEasing(false), fill: 'both' });
    } else {
      body.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, fill: 'both' });
    }
    timer = setTimeout(restore, hold);
  }

  // Posição de topo (sticky) ↔ hero (centro da área de jogo) com FLIP.
  function setHero(on) {
    const before = el.getBoundingClientRect();
    el.classList.toggle('island--hero', on);
    const after = el.getBoundingClientRect();
    if (reduce() || before.width === 0 || after.width === 0) return;
    const dx = before.left + before.width / 2 - (after.left + after.width / 2);
    const dy = before.top + before.height / 2 - (after.top + after.height / 2);
    const sx = before.width / after.width;
    const sy = before.height / after.height;
    el.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
      { transform: 'none' },
    ], { duration: 550, easing: springEasing(false), fill: 'none' });
  }

  // countdown(n): a Ilha vira hero no centro com n em display. Valor 0 ou texto 'Vai…' libera
  // a Ilha para o topo depois de um instante (FLIP). Qualquer outro valor mantém o hero.
  function countdown(n) {
    cancelTimer();
    const text = String(n ?? '');
    const release = n === 0 || /^vai/i.test(text);
    if (mode !== 'hero') {
      mode = 'hero';
      el.classList.remove('is-expanded', 'is-flash');
      clearTone();
      setHero(true);
    }
    heroFinal = release;
    fill(center, '');
    const num = h('span', { class: 'island-hero-value' }, text);
    center.append(num);
    if (!reduce()) {
      num.animate([
        { transform: 'scale(1.25)', opacity: 0, filter: 'blur(6px)' },
        { transform: 'scale(1)', opacity: 1, filter: 'blur(0px)' },
      ], { duration: 550, easing: springEasing(true) });
    }
    if (release) {
      timer = setTimeout(() => {
        if (!heroFinal) return;
        mode = 'idle';
        setHero(false);
        restore();
      }, RELEASE_HOLD_MS);
    }
  }

  function destroy() {
    cancelTimer();
    el.getAnimations?.().forEach((a) => a.cancel());
    el.remove();
  }

  restore();
  return { el, setIdle, flash, expand, countdown, destroy };
}
