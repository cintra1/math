// Movimento da identidade fluida (contracts/identity.md §4). Sem dependências.
// Os tokens de mola vêm do CSS (--spring, --spring-bouncy); aqui só são lidos para WAAPI.
import { formatNumber } from '../core/format.js';

const MQ_REDUCE = '(prefers-reduced-motion: reduce)';

export function prefersReducedMotion() {
  return Boolean(globalThis.matchMedia?.(MQ_REDUCE).matches);
}

const supportsLinear = () => {
  try {
    return Boolean(globalThis.CSS?.supports?.('transition-timing-function', 'linear(0, 1)'));
  } catch {
    return false;
  }
};

// Easing para WAAPI: a mola medida (linear()) quando suportada; senão o cubic-bezier equivalente.
export function springEasing(bouncy = false) {
  const name = bouncy ? '--spring-bouncy' : '--spring';
  if (!supportsLinear()) return cssVar('--spring-fallback') || 'cubic-bezier(0.2, 1.2, 0.35, 1)';
  return cssVar(name) || cssVar('--spring-fallback') || 'cubic-bezier(0.2, 1.2, 0.35, 1)';
}

function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

// Resolve 'var(--x)' (ou um nome --x) para o valor computado; cores sem var passam direto.
export function resolveColor(value) {
  const m = /var\((--[\w-]+)\)/.exec(String(value));
  if (m) return cssVar(m[1]) || '#ffffff';
  if (String(value).startsWith('--')) return cssVar(String(value)) || '#ffffff';
  return String(value);
}

// Blur-in escalonado: marca os alvos com .reveal e --i (índice). Sem alvos marcados, usa os filhos diretos.
// Itens além de `max` aparecem sem animação. Reduced motion: nada é animado.
export function reveal(root, { selector = '[data-reveal]', stagger = 40, max = 6 } = {}) {
  if (!root || prefersReducedMotion()) return [];
  let targets = [...root.querySelectorAll(selector)];
  if (targets.length === 0) {
    targets = [...root.children].filter((el) => !el.classList.contains('island') && el.tagName !== 'SCRIPT');
  }
  const animated = [];
  targets.slice(0, max).forEach((el, i) => {
    el.classList.add('reveal');
    el.style.setProperty('--i', String(i));
    el.style.setProperty('--stagger', `${stagger}ms`);
    animated.push(el);
  });
  return animated;
}

// Wrapper de el.animate() com a curva de mola. Com reduced motion, aplica só o último keyframe.
export function springTo(el, keyframes, { duration = 550, bouncy = false } = {}) {
  const frames = Array.isArray(keyframes) ? keyframes : [keyframes];
  if (prefersReducedMotion()) {
    const last = frames[frames.length - 1] || {};
    for (const [prop, value] of Object.entries(last)) {
      if (prop !== 'offset' && prop !== 'easing') el.style[prop] = String(value);
    }
    return el.animate([{}, {}], { duration: 1, fill: 'forwards' });
  }
  return el.animate(frames, {
    duration,
    easing: springEasing(bouncy),
    fill: 'both',
  });
}

// Anima o número exibido de `from` até `to` (ease-out). Reduced motion: valor final direto.
// Retorna uma Promise que resolve ao terminar.
export function odometer(el, from, to, { duration = 700, format = (n) => formatNumber(n) } = {}) {
  const start = Number(from) || 0;
  const end = Number(to) || 0;
  if (prefersReducedMotion() || start === end) {
    el.textContent = format(end);
    return Promise.resolve(end);
  }
  return new Promise((resolve) => {
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / duration);
      const eased = 1 - (1 - t) ** 3;
      const value = Math.round(start + (end - start) * eased);
      el.textContent = format(value);
      if (t < 1) requestAnimationFrame(step);
      else {
        el.textContent = format(end);
        resolve(end);
      }
    };
    requestAnimationFrame(step);
  });
}

// Partículas de dígitos a partir de um elemento (recorde). Canvas fixo sobre a tela, removido em ~1,2 s.
export function burstDigits(anchorEl, {
  count = 28,
  colors = ['var(--brand)', 'var(--gold)', 'var(--ink)'],
} = {}) {
  if (prefersReducedMotion() || !anchorEl) return null;
  const rect = anchorEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const dpr = globalThis.devicePixelRatio || 1;
  const w = globalThis.innerWidth;
  const h = globalThis.innerHeight;

  const canvas = document.createElement('canvas');
  canvas.className = 'burst-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  document.body.append(canvas);

  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  const palette = colors.map(resolveColor);
  const family = cssVar('--font-mono') || cssVar('--font') || 'sans-serif';
  const particles = [];
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4;
    const speed = 160 + Math.random() * 360;
    particles.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      digit: String(Math.floor(Math.random() * 10)),
      size: 16 + Math.random() * 22,
      color: palette[i % palette.length],
      rot: (Math.random() - 0.5) * 1.2,
    });
  }

  const DURATION = 1200;
  const GRAVITY = 900;
  const t0 = performance.now();
  let raf = 0;
  const frame = (now) => {
    const t = (now - t0) / 1000;
    ctx.clearRect(0, 0, w, h);
    const life = 1 - Math.min(1, (now - t0) / DURATION);
    for (const p of particles) {
      const x = p.x + p.vx * t;
      const y = p.y + p.vy * t + 0.5 * GRAVITY * t * t;
      ctx.save();
      ctx.globalAlpha = Math.max(0, life);
      ctx.translate(x, y);
      ctx.rotate(p.rot * t);
      ctx.fillStyle = p.color;
      ctx.font = `300 ${p.size}px ${family}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.digit, 0, 0);
      ctx.restore();
    }
    if (now - t0 < DURATION) raf = requestAnimationFrame(frame);
    else canvas.remove();
  };
  raf = requestAnimationFrame(frame);
  return () => {
    cancelAnimationFrame(raf);
    canvas.remove();
  };
}
