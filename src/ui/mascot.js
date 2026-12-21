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
