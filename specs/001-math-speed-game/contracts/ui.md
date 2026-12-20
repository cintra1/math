# Contract: UI (`index.html`, `css/style.css`, `src/ui/*`)

## Bootstrap

`index.html`: `<!DOCTYPE html>`, `lang="pt-BR"`, viewport meta, `<title>Math Sprint</title>`,
`<link rel="stylesheet" href="css/style.css">`, `<main id="app"></main>`,
`<script type="module" src="src/ui/app.js"></script>`. Sem CDN, sem fontes externas (usar stack de sistema).

## `src/ui/dom.js`

```js
export function h(tag, props = {}, ...children)
// cria elemento. props: class/className, text, html (evitar), on<Event> (ex.: onclick), dataset, attrs aria-*,
// demais → setAttribute. children: Node | string | number | arrays (achatados) | null/false (ignorados)
export function clear(el)
export function formatMs(ms)       // '0:42' (m:ss) ; ≥ 1 h não precisa
export function formatSeconds(ms)  // '12,3 s' (1 casa, vírgula)
```

## `src/ui/keypad.js`

```js
export function createKeypad({ onKey, allowNegative = true, allowDecimal = false })
// → HTMLElement (class 'keypad'): grade 3×4 com 1–9, '−' (se allowNegative), 0, ',' (se allowDecimal) ou vazio, '⌫'
//   e uma linha com 'OK' largo. onKey(key) com key ∈ '0'..'9' | '-' | ',' | 'Backspace' | 'Enter'.
//   Botões type="button", tabindex="-1" (não roubam foco), ≥ 48 px, pointerdown para resposta imediata.
```

## `src/ui/app.js` — roteador por hash

```js
// ctx compartilhado passado a cada tela:
// ctx = { navigate(hash), storage, leaderboard, progress, lastResult /* set pela tela game */ }
// Rotas → módulo em src/ui/screens/ (cada um exporta `render(container, params, ctx)` que pode retornar cleanup())
//   ''|'#/'                         → home.js
//   '#/play'                        → setup.js       (params: { mode? })
//   '#/game?mode=&op=&diff='        → game.js
//   '#/result'                      → result.js      (usa ctx.lastResult; sem resultado → navigate('#/'))
//   '#/ranking?mode=&op=&diff='     → ranking.js
//   '#/learn'                       → learn.js
//   '#/lesson/<id>'                 → lesson.js      (params: { id })
//   '#/lesson/<id>/practice'        → practice.js    (params: { id })
//   '#/train?op=&diff='             → train.js
//   '#/stats'                       → stats.js
// params = query string parseada + segmentos nomeados. Ao trocar de rota chama o cleanup anterior,
// limpa #app, rola para o topo. Se storage.available === false, mostra faixa de aviso discreta:
// 'Armazenamento indisponível: recordes não serão salvos.'
// Escuta 'hashchange'. Importa telas estaticamente.
```

## Telas

Todas começam com um cabeçalho: botão voltar (‹) quando não for home, título da tela.

- **home.js**: logo "Math Sprint" + subtítulo "Treine o raciocínio matemático rápido". Cartões grandes:
  "Jogar" (#/play), "Desafio Diário" (#/game?mode=daily, mostra recorde do dia se houver),
  "Aprender" (#/learn), "Treino" (#/train), "Ranking" (#/ranking), "Estatísticas" (#/stats).
- **setup.js**: 3 grupos de seleção (chips/cartões, um selecionado por grupo, persistir última escolha em
  storage 'lastSetup'): Modo (MODES sem daily e practice; mostra ícone, nome, descrição), Operação
  (OPERATIONS), Dificuldade (DIFFICULTIES). Mostra recorde pessoal da combinação. Botão "Começar" →
  `#/game?mode=..&op=..&diff=..`. Enter também começa.
- **game.js**: cria `createGame`. Layout: barra superior (tempo restante ou questão n/limite, vidas ❤️, pontos, combo ×N),
  questão grande centralizada (`font-size` ≥ 2.5rem, `aria-live="polite"`), campo de resposta exibido
  (não é `<input>` real no mobile para não abrir teclado do sistema: um `div` com o texto digitado e cursor),
  teclado na tela (createKeypad) e captura de teclado físico em `document` (dígitos, '-', ',', '.', Backspace, Enter, Escape → sair com confirmação, Tab → pular quando canSkip).
  - formato direct/hidden: a cada tecla, se `checkAnswer(game.question, buffer)` → `submit` imediato; Enter → submit (errado).
  - formato truefalse: dois botões grandes "Verdadeiro" (teclas ← ou V) e "Falso" (teclas → ou F); keypad oculto. Envia '1' ou '0'.
  - feedback: acerto → flash verde curto (classe CSS, 150 ms, não bloqueia); erro → tremor vermelho + limpa buffer.
  - barra de progresso do tempo por questão no modo survival.
  - loop `requestAnimationFrame` chamando `game.tick(Date.now())` e atualizando HUD; cleanup cancela o loop e remove listeners.
  - ao finalizar: registra cada item de history em `progress.recordAnswer` (exceto practice), salva `ctx.lastResult = { result, mode }` → `#/result`.
  - botão "Pular" visível quando `canSkip`.
- **result.js**: título ("Fim de jogo!" / "Novo recorde! 🏆"), números grandes: pontuação (ou tempo total para rankBy time), acertos, erros,
  tempo médio por acerto, melhor sequência. Se `qualifiesForRanking` e `leaderboard.qualifies`: formulário com nome (pré-preenchido
  com `progress.getPlayerName()`, maxlength 16) + "Salvar no ranking" → `leaderboard.add`, `progress.setPlayerName`, mostra posição.
  Sempre chama `updatePersonalBest`. Lista "Para revisar" com `mistakes` (texto, sua resposta, correta). Botões: "Jogar de novo" (mesma rota),
  "Ranking" (filtrado na combinação), "Início".
- **ranking.js**: filtros (modo, operação, dificuldade — selects), tabela top-10 (#, nome, valor formatado: pontos ou tempo `formatSeconds`, data dd/mm).
  Modo daily: mostra a data de hoje e ignora op/dif. Lista vazia: "Nenhum recorde ainda — seja o primeiro!".
- **learn.js**: lista `lessonsByOperation()`; cada grupo com título da operação; cada lição um cartão (título, summary, estrelas ★★☆ de `progress.getLessonStars`) → `#/lesson/<id>`.
- **lesson.js**: título, parágrafos de explicação, exemplos (problema em destaque, passos numerados `<ol>`, resposta), botão "Praticar (10 questões)" → `#/lesson/<id>/practice`.
- **practice.js**: 10 questões `lesson.generate(rng)` sem tempo. Mostra n/10, questão, entrada (keypad com `allowDecimal` se tolerance > 0; botões se `choices`).
  Botão "Dica 💡" revela `steps` progressivamente (um passo por clique). Auto-aceita resposta correta; Enter com resposta errada → mostra
  "Resposta: X" + todos os passos + botão "Próxima". Acerto → feedback "Correto!" breve e próxima. Ao fim: acertos/10, estrelas `starsFor`,
  `progress.setLessonStars`, botões "Repetir", "Voltar às lições".
- **train.js**: se sem `op`/`diff` nos params, mostra seletor de operação e dificuldade e "Começar". Usa `createGame({modeId:'practice'})`.
  Após cada resposta (certa ou errada) mostra painel com `explainQuestion(question)` (passos numerados, link "Ver lição" se lessonId)
  e botão "Próxima" (Enter). Contadores acertos/erros, botão "Encerrar" → resumo na própria tela. Registra respostas em `progress.recordAnswer`.
- **stats.js**: tabela por operação (respondidas, precisão %, tempo médio `formatSeconds`), barra de precisão por operação. Destaque
  "Ponto fraco: <op>" com botão para a primeira lição dessa operação (via `lessonsByOperation`). Botão "Zerar estatísticas" com confirm().

## Design (css/style.css)

- Tema escuro: fundo `#0f1220`, superfícies `#181c2f`, borda `#2a3050`, texto `#e8ebff`, texto secundário `#9aa3c7`,
  acento `#7c5cff` (roxo), sucesso `#22c55e`, erro `#ef4444`, aviso `#f59e0b`. Variáveis CSS em `:root`.
- Fonte: `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`; números com `font-variant-numeric: tabular-nums`.
- Container central `max-width: 720px`, padding 16 px; responsivo a partir de 360 px, sem rolagem horizontal.
- Cartões com `border-radius: 16px`, hover/foco com borda de acento; foco visível (`outline` 2 px acento).
- Classes utilitárias usadas pelas telas: `.screen`, `.header`, `.back`, `.title`, `.cards`, `.card`, `.chips`, `.chip`, `.chip.selected`,
  `.btn`, `.btn.primary`, `.btn.ghost`, `.hud`, `.hud-item`, `.question`, `.answer`, `.answer.flash-ok`, `.answer.shake`, `.keypad`,
  `.keypad button`, `.tf-buttons`, `.tf-true`, `.tf-false`, `.timer-bar`, `.timer-bar > span`, `.stats-grid`, `.stat`, `.stat .value`,
  `.stat .label`, `.table`, `.steps` (ol), `.hint`, `.stars`, `.banner`, `.mistakes`, `.empty`, `.group-title`, `.lesson-card`, `.row`, `.spacer`.
- Animações: `@keyframes shake` (300 ms) e flash verde (150 ms); `prefers-reduced-motion` desativa.
