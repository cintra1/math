// Stub temporário: a tela real será implementada por outro agente.
import { h, header } from '../dom.js';

export function render(container, params, ctx) {
  container.append(
    header('Estatísticas', { back: '#/' }),
    h('p', { class: 'empty', text: 'Em construção' }),
  );
}
