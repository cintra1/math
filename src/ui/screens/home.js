// Tela inicial: logo e cartões de navegação.
import { h, formatSeconds } from '../dom.js';
import { leaderboardKey } from '../../core/leaderboard.js';
import { todayKey } from '../../core/rng.js';

function card({ href, icon, title, desc, meta = null, featured = false }) {
  return h('a', { class: `card${featured ? ' featured' : ''}`, href },
    h('span', { class: 'card-icon', 'aria-hidden': 'true', text: icon }),
    h('span', { class: 'card-title', text: title }),
    h('span', { class: 'card-desc', text: desc }),
    meta ? h('span', { class: 'card-meta', text: meta }) : null,
  );
}

function dailyMeta(ctx) {
  try {
    const key = leaderboardKey('daily', null, null, todayKey());
    const best = ctx.leaderboard?.personalBest(key);
    return best !== null && best !== undefined
      ? `Seu recorde de hoje: ${formatSeconds(best)}`
      : 'Ainda sem recorde hoje';
  } catch {
    return null;
  }
}

export function render(container, params, ctx) {
  container.appendChild(
    h('div', { class: 'logo' },
      h('h1', { class: 'logo-name', text: 'Math Sprint' }),
      h('p', { class: 'subtitle', text: 'Treine o raciocínio matemático rápido' }),
    ),
  );

  container.appendChild(
    h('nav', { class: 'cards', 'aria-label': 'Menu principal' },
      card({
        href: '#/play',
        icon: '⚡',
        title: 'Jogar',
        desc: 'Escolha o modo, a operação e a dificuldade e entre em jogo.',
      }),
      card({
        href: '#/game?mode=daily',
        icon: '📅',
        title: 'Desafio Diário',
        desc: 'As mesmas 15 questões mistas para todos hoje. Quanto menor o tempo, melhor.',
        meta: dailyMeta(ctx),
        featured: true,
      }),
      card({
        href: '#/learn',
        icon: '📚',
        title: 'Aprender',
        desc: 'Técnicas de cálculo mental com exemplos passo a passo.',
      }),
      card({
        href: '#/train',
        icon: '🧠',
        title: 'Treino',
        desc: 'Pratique sem pressa, com explicação após cada resposta.',
      }),
      card({
        href: '#/ranking',
        icon: '🏆',
        title: 'Ranking',
        desc: 'Os melhores recordes por modo, operação e dificuldade.',
      }),
      card({
        href: '#/stats',
        icon: '📊',
        title: 'Estatísticas',
        desc: 'Precisão e tempo médio por operação, e o seu ponto fraco.',
      }),
    ),
  );

  container.appendChild(
    h('p', { class: 'home-footer' },
      h('a', { class: 'link-subtle', href: '#/settings' }, '⚙️ Configurações'),
    ),
  );
}
