# Contract: Site de Produção

## Roteamento (`src/ui/app.js`) — C1

```js
// A rota vive em location.hash (ex.: '#/lesson/mul-11'). Sem interceptação de cliques: links '#/...' são normais.
ctx.navigate(hash)        // location.hash = hash (cria histórico); se já for o atual, re-renderiza
ctx.replaceRoute(hash)    // history.replaceState(null, '', hash) — sem render, sem histórico (filtros do ranking)
ctx.setLeaveGuard(fn|null)
// fn(targetHash) → boolean | Promise<boolean>. Enquanto houver guarda, toda mudança de hash
// (voltar do navegador, link, navigate) é interceptada: o app restaura a URL atual com
// history.pushState(null, '', currentHash), chama fn; se true → remove a guarda e navega ao alvo.
// O router remove a guarda automaticamente ao trocar de tela.
// Rota desconhecida → history.replaceState(null, '', '#/') e mostra home.
// A cada troca de tela: window.dispatchEvent(new Event('routechange')) (confirmDialog fecha com isso).
ctx.settings  // createSettings(storage)
ctx.feedback  // createFeedback(ctx.settings)
```

game.js: durante `phase === 'running'` registra `ctx.setLeaveGuard(() => confirmDialog('Sair da partida? …', {okLabel:'Sair', cancelLabel:'Continuar jogando'}))`;
‹ e Esc apenas navegam (a guarda pergunta). Antes de ir para `#/result`, `ctx.setLeaveGuard(null)`.

## `src/core/settings.js` — C1 (puro)

```js
export const DEFAULT_SETTINGS = { sound: true, vibration: true, keypad: 'auto' };
export function createSettings(storage)
// → { get(): Settings (cópia, com defaults para chaves ausentes/ inválidas), set(patch): Settings, reset() }
//   chave de storage 'settings'
export function shouldShowKeypad(settings, isTouch)   // 'always' → true; 'never' → false; 'auto' → isTouch
```

UI detecta toque com `matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0`.
Com teclado oculto, o jogo/prática/treino continuam aceitando o teclado físico normalmente.

## `src/ui/feedback.js` — C1

```js
export function createFeedback(settings)
// → { correct(), wrong(), finish() }
// Web Audio (AudioContext criado preguiçosamente na 1ª chamada; try/catch em tudo; nunca lança).
// correct: senoide 880 Hz, 70 ms, ganho 0.08 com rampa. wrong: onda quadrada 196 Hz, 140 ms, ganho 0.05.
// finish: 3 notas ascendentes (523, 659, 784 Hz), 90 ms cada.
// Respeita settings.get().sound. wrong() também chama navigator.vibrate?.(40) se settings.get().vibration.
```

Integração: game (acerto/erro/fim), practice e train (acerto/erro).

## Tela Configurações (`src/ui/screens/settings.js`, rota `#/settings`) — C1

Header "Configurações". Itens (switches acessíveis `role="switch"` ou checkbox estilizado, alvos ≥ 44 px):
- Efeitos sonoros (botão "Testar som" toca `correct()`)
- Vibração ao errar (oculto se `!('vibrate' in navigator)`)
- Teclado na tela: chips Automático / Sempre / Nunca
- "Apagar todos os dados" (confirmDialog danger): limpa ranking, recordes, progresso, configurações — remove todas as chaves `mathsprint:*` do localStorage — e recarrega.
Home: link discreto "⚙️ Configurações" (ex.: rodapé ou botão no topo).

## `src/core/share.js` — C3 (puro)

```js
export function shareText(result, mode, url, labels)
// labels = { operation: 'Multiplicação', difficulty: 'Médio' }
// score:  `Math Sprint ${mode.icon} ${mode.name} · ${op} · ${dif} — ${formatNumber(score)} pontos (${correct} acertos). Consegue bater? ${url}`
// time:   `Math Sprint ${mode.icon} ${mode.name} · ${op} · ${dif} — ${formatSeconds} (${correct}/${answered} acertos). Consegue bater? ${url}`
// daily:  `Math Sprint 📅 Desafio Diário ${dd/mm/aaaa} — ${formatSeconds} (${correct}/${answered} acertos). Consegue bater? ${url}`
// formatSeconds: 1 casa, vírgula, ' s' (ex.: '42,3 s').
```

result.js: botão "Compartilhar" → `navigator.share({ text })` se existir (AbortError ignorado) → senão
`navigator.clipboard.writeText` + `showToast('Resultado copiado!')` → senão `<textarea readonly>` com o texto selecionado.
url = `location.origin + location.pathname`.

## PWA — C2

- `manifest.webmanifest`: name "Math Sprint — Cálculo Mental Rápido", short_name "Math Sprint", lang "pt-BR",
  start_url "./", scope "./", display "standalone", background_color "#0f1220", theme_color "#0f1220",
  icons 192/512 (purpose any) + maskable 512. Caminhos relativos (o site roda em `/math/` no Pages).
- `sw.js` (raiz): `const VERSION = 'dev';` (CI substitui pela SHA do commit) ; `const CACHE = 'mathsprint-' + VERSION;`
  `const PRECACHE = [ './', 'index.html', 'manifest.webmanifest', 'css/style.css', ...todos os .js de src/, ícones ];`
  install: `cache.addAll(PRECACHE)` (sem skipWaiting automático). activate: apaga caches antigos `mathsprint-*`, `clients.claim()`.
  fetch (GET mesma origem): navegação → cache-first em `index.html` com atualização em segundo plano; demais → stale-while-revalidate.
  message `'SKIP_WAITING'` → `self.skipWaiting()`.
- `src/ui/pwa.js`: registra `sw.js` (`{ scope: './' }`) se `'serviceWorker' in navigator`, contexto seguro, não estiver em iframe
  e `location.hostname !== 'localhost'` (dev local sem cache; para testar offline use 127.0.0.1).
  Se houver `registration.waiting` (ou ao instalar uma nova com controller existente) → `showToast('Nova versão disponível', { action: { label: 'Atualizar', onClick: () => waiting.postMessage('SKIP_WAITING') }, duration: 0 })`;
  em `controllerchange` → `location.reload()` (uma vez).
- `tests/sw.test.js`: lê `sw.js` como texto, extrai PRECACHE e verifica que contém exatamente: `./`, `index.html`, `manifest.webmanifest`,
  `css/style.css`, todos os `.js` sob `src/` (varredura recursiva no disco) e todos os arquivos de `icons/`. Também valida o manifest (JSON, campos e arquivos de ícones existentes).
- `index.html`: `<meta name="description">`, `theme-color`, `og:title`, `og:description`, `og:type=website`, `link rel=manifest`,
  `link rel=icon` (icons/icon.svg, type image/svg+xml), `apple-touch-icon`, `apple-mobile-web-app-capable`; mantém o meta `claude:search`;
  `<script type="module" src="src/ui/pwa.js"></script>` após o app.

## Deploy — C3

`.github/workflows/deploy.yml`: `on: push` (todas as branches), `pull_request`, `workflow_dispatch`. O deploy só roda na branch padrão (condição abaixo).
- job `test`: checkout, setup-node 22, `npm test`.
- job `deploy` (needs test; `if: github.event_name != 'pull_request' && github.ref_name == github.event.repository.default_branch`):
  permissions pages: write, id-token: write; environment github-pages; copia para `_site/`: `index.html manifest.webmanifest sw.js css src icons`
  + `.nojekyll`; `sed -i "s/const VERSION = 'dev'/const VERSION = '${GITHUB_SHA::8}'/" _site/sw.js`; configure-pages, upload-pages-artifact (`_site`), deploy-pages.
- `concurrency: { group: pages, cancel-in-progress: false }`.
