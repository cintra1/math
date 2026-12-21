// Fibo, o mascote: um coelho de massinha (os coelhos de Fibonacci) com a espiral áurea na barriga.
// As imagens são renders 3D estáticos em img/fibo/<pose>.webp (512×512, fundo transparente).
import { h } from './dom.js';

export const POSES = ['idle', 'happy', 'sad', 'cheer'];

// mascot('happy', { size: 160, className: 'x' }) → <img> decorativo.
export function mascot(pose = 'idle', { size = 160, className = '' } = {}) {
  const p = POSES.includes(pose) ? pose : 'idle';
  return h('img', {
    class: `fibo fibo-${p}${className ? ` ${className}` : ''}`,
    attrs: {
      src: `img/fibo/${p}.webp`,
      alt: '',
      'aria-hidden': 'true',
      width: String(size),
      height: String(size),
      decoding: 'async',
      draggable: 'false',
    },
  });
}

// Pose do Fibo para o resultado de uma partida: comemora recorde, fica feliz com boa precisão
// e triste quando errou mais do que acertou.
export function poseForResult(result, { isNew = false } = {}) {
  if (isNew) return 'cheer';
  const correct = result?.correct ?? 0;
  const wrong = result?.wrong ?? 0;
  const answered = correct + wrong;
  if (answered === 0) return 'idle';
  if (wrong > correct) return 'sad';
  return correct / answered >= 0.8 ? 'happy' : 'idle';
}

// Fibo brincalhão (capa): ao passar o mouse ou tocar, ele dá um pulinho de massinha,
// fica feliz e solta os números de Fibonacci em espiral. Devolve o elemento a inserir.
const FIB = [1, 1, 2, 3, 5, 8, 13];
const GOLDEN_ANGLE = 2.399963; // rad (137,5°), o ângulo da espiral das sementes de girassol

export function playfulMascot({ size = 280 } = {}) {
  const img = mascot('idle', { size });
  const body = h('div', { class: 'fibo-body' }, img);
  const wrap = h('div', { class: 'fibo-play', attrs: { role: 'img', 'aria-label': 'Fibo, o coelho mascote' } }, body);
  body.addEventListener('animationend', () => wrap.classList.remove('is-hop'));
  // Pré-carrega a pose feliz para a troca ser instantânea.
  const preload = new Image();
  preload.src = 'img/fibo/happy.webp';

  const reduce = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let busy = false;
  let leaveTimer = 0;

  function burst() {
    const box = wrap.getBoundingClientRect();
    const base = Math.max(box.width, 120) * 0.16;
    const start = Math.random() * Math.PI * 2;
    FIB.forEach((n, i) => {
      const a = start + i * GOLDEN_ANGLE;
      const r = base * 2.1 + i * base * 0.45;
      const el = h('span', { class: 'fib-num', text: String(n), attrs: { 'aria-hidden': 'true' } });
      el.style.setProperty('--x', `${Math.cos(a) * r}px`);
      el.style.setProperty('--y', `${Math.sin(a) * r * 0.8 - base * 0.6}px`);
      el.style.setProperty('--d', `${i * 55}ms`);
      el.style.setProperty('--s', String(0.8 + i * 0.12));
      el.addEventListener('animationend', () => el.remove(), { once: true });
      wrap.append(el);
    });
  }

  function excite() {
    clearTimeout(leaveTimer);
    img.src = 'img/fibo/happy.webp';
    if (reduce() || busy) return;
    busy = true;
    wrap.classList.remove('is-hop');
    void wrap.offsetWidth; // reinicia a animação
    wrap.classList.add('is-hop');
    burst();
    setTimeout(() => { busy = false; }, 700);
  }

  function calm(delay = 0) {
    clearTimeout(leaveTimer);
    leaveTimer = setTimeout(() => { img.src = 'img/fibo/idle.webp'; }, delay);
  }

  wrap.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') excite(); });
  wrap.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') calm(250); });
  wrap.addEventListener('click', () => { excite(); calm(1400); });
  return wrap;
}
