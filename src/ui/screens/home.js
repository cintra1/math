// Tela inicial: Large Title, Desafio Diário em destaque e listas agrupadas (estilo Ajustes).
import { h, header, formatSeconds } from '../dom.js';
import { icon, iconTile } from '../icons.js';
import { leaderboardKey } from '../../core/leaderboard.js';
import { todayKey } from '../../core/rng.js';

const DATE_FORMAT = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

function navCell({ href, tile, color, title, subtitle }) {
  return h('a', { class: 'cell', href },
    iconTile(tile, color),
    h('span', { class: 'cell-text' },
      h('span', { class: 'cell-title', text: title }),
      h('span', { class: 'cell-subtitle', text: subtitle }),
    ),
    h('span', { class: 'cell-accessory' }, icon('chevron-right', { size: 16 })),
  );
}

// Melhor tempo do Desafio Diário de hoje (ms) ou null.
function dailyBest(ctx) {
  try {
    const best = ctx.leaderboard?.personalBest(leaderboardKey('daily', null, null, todayKey()));
    return best === undefined ? null : best;
  } catch {
    return null;
  }
}

export function render(container, params, ctx) {
  const best = dailyBest(ctx);

  container.append(
    header('Math Sprint', { back: null, large: true }),
    h('p', { class: 'home-sub', text: 'Treine o raciocínio matemático rápido' }),

    h('section', { class: 'hero', 'aria-labelledby': 'daily-title' },
      h('div', { class: 'hero-head' },
        h('span', { class: 'tile lg', style: '--tile: var(--red)' }, icon('calendar', { size: 26 })),
        h('div', { class: 'hero-titles' },
          h('h2', { id: 'daily-title', class: 't-title2', text: 'Desafio Diário' }),
          h('p', { class: 'hero-date', text: DATE_FORMAT.format(new Date()) }),
        ),
      ),
      h('p', {
        class: 'hero-desc',
        text: 'As mesmas 15 questões mistas para todos hoje. Quanto menor o tempo, melhor.',
      }),
      best !== null
        ? h('p', { class: 'hero-best' },
            'Melhor tempo hoje: ',
            h('strong', { text: formatSeconds(best) }),
          )
        : h('p', { class: 'hero-best muted', text: 'Ainda sem tempo hoje' }),
      h('a', { class: 'btn large', href: '#/game?mode=daily', text: 'Jogar o desafio' }),
    ),

    h('section', { class: 'group' },
      h('div', { class: 'list' },
        navCell({ href: '#/play', tile: 'bolt', color: 'orange', title: 'Jogar', subtitle: 'Modo, operação e dificuldade' }),
        navCell({ href: '#/learn', tile: 'book', color: 'accent', title: 'Aprender', subtitle: 'Técnicas de cálculo mental' }),
        navCell({ href: '#/train', tile: 'lightbulb', color: 'yellow', title: 'Treino', subtitle: 'Pratique sem pressa, com explicação' }),
      ),
    ),

    h('section', { class: 'group' },
      h('div', { class: 'list' },
        navCell({ href: '#/ranking', tile: 'trophy', color: 'indigo', title: 'Ranking', subtitle: 'Melhores recordes por modo' }),
        navCell({ href: '#/stats', tile: 'chart-bar', color: 'teal', title: 'Estatísticas', subtitle: 'Precisão e tempo por operação' }),
        navCell({ href: '#/settings', tile: 'gear', color: 'gray', title: 'Configurações', subtitle: 'Sons, aparência e teclado' }),
      ),
      h('p', { class: 'group-footer home-footnote', text: 'Funciona offline. Seus recordes ficam neste dispositivo.' }),
    ),
  );
}
