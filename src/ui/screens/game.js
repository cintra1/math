// Stub temporário: a tela real será implementada por outro agente.
import { h, header } from '../dom.js';

export function render(container, params, ctx) {
  container.append(
    header('Jogo', { back: '#/play' }),
    h('p', { class: 'empty', text: 'Em construção' }),
  );
}
