# Contract: Identidade fluida

## 1. Cor (tokens em `:root`; tema por `prefers-color-scheme` + `[data-theme]`, como na 003)

| Token | Escuro (padrão de marca) | Claro ("papel quente") |
|---|---|---|
| `--bg` | `#120d0a` | `#f4efe6` |
| `--bg-glow` (brilho difuso atrás do conteúdo) | `rgba(255, 106, 26, 0.22)` | `rgba(255, 106, 26, 0.16)` |
| `--surface` (cartões translúcidos) | `rgba(255, 244, 235, 0.05)` | `rgba(255, 255, 255, 0.62)` |
| `--surface-strong` | `rgba(255, 244, 235, 0.09)` | `rgba(255, 255, 255, 0.86)` |
| `--hairline` (borda 1 px) | `rgba(255, 236, 220, 0.12)` | `rgba(40, 24, 10, 0.10)` |
| `--ink` | `#fbf6f1` | `#17110c` |
| `--ink-2` | `rgba(251, 246, 241, 0.68)` | `rgba(23, 17, 12, 0.66)` |
| `--ink-3` | `rgba(251, 246, 241, 0.40)` | `rgba(23, 17, 12, 0.40)` |
| `--brand` (brasa) | `#ff6a1a` | `#f2560b` |
| `--brand-ink` (texto sobre brand) | `#1a0d05` | `#ffffff` |
| `--brand-soft` | `rgba(255, 106, 26, 0.16)` | `rgba(242, 86, 11, 0.12)` |
| `--good` | `#4ade9a` | `#138a52` |
| `--bad` | `#ff5a4e` | `#d42a1e` |
| `--gold` / `--silver` / `--bronze` | `#ffc94a` / `#d9d4cf` / `#e39a63` | `#b07800` / `#7d7770` / `#a4582a` |
| `--island` (sempre preta) | `#000000` | `#0b0806` |
| `--island-ink` | `#ffffff` | `#ffffff` |

Botão primário = pílula **branca** com texto `#17110c` no escuro; pílula **tinta** (`--ink`) com texto `--bg` no claro.
Botão de marca (CTA de jogo) = fundo `--brand`, texto `--brand-ink`.

**Fundo de marca**: `body` com `--bg` + 2 brilhos difusos (`radial-gradient` grandes e suaves de `--bg-glow`, um no topo-direita e um atrás do conteúdo principal) + **granulação**: pseudo-elemento fixo com SVG `feTurbulence` (baseFrequency 0.9, numOctaves 2) em data URI, `opacity: 0.07` (claro 0.05), `mix-blend-mode: overlay`, `pointer-events: none`. Os brilhos são a única exceção à regra "sem gradientes" e precisam ser sutis (não arco-íris, uma só cor).

## 2. Tipografia

```css
@font-face { font-family: "Geist"; src: url("../fonts/Geist-Variable.woff2") format("woff2"); font-weight: 100 900; font-display: swap; }
@font-face { font-family: "Geist Mono"; src: url("../fonts/GeistMono-Variable.woff2") format("woff2"); font-weight: 100 900; font-display: swap; }
--font: "Geist", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
--font-mono: "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace;
```

| Classe | Tamanho | Peso | Tracking | Uso |
|---|---|---|---|---|
| `.display` | `clamp(56px, 11vw, 112px)`, lh 0.95 | 300 | `-0.055em` | título da capa, número principal do resultado |
| `.h1` | `clamp(36px, 6vw, 56px)`, lh 1.0 | 300 | `-0.045em` | títulos de tela |
| `.h2` | `clamp(24px, 3.4vw, 32px)`, lh 1.1 | 400 | `-0.03em` | seções |
| `.h3` | 20px, lh 1.2 | 500 | `-0.02em` | título de cartão |
| body | 16px, lh 1.5 | 400 | `-0.01em` | |
| `.small` | 14px | 400 | 0 | |
| `.micro` | 12px | 500 | `0.02em` | rótulos (caixa normal) |

Números do jogo: `--font` com `font-variant-numeric: tabular-nums`, peso 300 na questão (`clamp(64px, 18vw, 128px)`, tracking `-0.05em`), 400 na resposta.

## 3. Forma

`--r-sm: 12px; --r: 18px; --r-lg: 24px; --r-xl: 32px; --pill: 999px`. Cartões: `--surface`, borda 1 px `--hairline`, raio `--r-lg`, `backdrop-filter: blur(20px) saturate(140%)` só em elementos fixos/pequenos. Sombra só em elementos flutuantes (Ilha, sheet, toast): `0 18px 50px rgba(0,0,0,.35)`.

## 4. Movimento (tokens)

```css
/* Molas medidas (overshoot leve e forte). Fallback: cubic-bezier equivalentes via @supports not (transition-timing-function: linear(0, 1)). */
--spring: linear(0, 0.006 1.4%, 0.025 2.8%, 0.101 6.1%, 0.539 18.9%, 0.721 25.3%, 0.849 31.5%, 0.937 38.1%, 0.968 41.8%, 0.991 45.7%, 1.006 50.1%, 1.015 55%, 1.017 63.9%, 1.001 85.9%, 1);
--spring-bouncy: linear(0, 0.009 1.05%, 0.035 2.1%, 0.141 4.4%, 0.723 12.9%, 0.938 16.7%, 1.017 18.6%, 1.077 20.5%, 1.121 22.4%, 1.149 24.3%, 1.159 25.7%, 1.163 27.1%, 1.161 28.5%, 1.154 29.9%, 1.129 32.8%, 1.051 39.6%, 1.017 43.1%, 0.991 47.05%, 0.977 51%, 0.974 53.8%, 0.975 57.1%, 0.997 69.8%, 1.003 76.9%, 1.004 83.8%, 1);
--ease-out: cubic-bezier(0.2, 0.9, 0.3, 1);
--spring-fallback: cubic-bezier(0.2, 1.2, 0.35, 1);
--d-fast: 160ms; --d: 320ms; --d-spring: 550ms; --d-bouncy: 600ms;
```
(Curvas `linear()` geradas por simulação de mola; são um formato matemático genérico, não um asset.)

**Pressionar**: `.press:active { transform: scale(0.96); transition: transform 80ms var(--ease-out) }`, soltar volta com `var(--d-spring) var(--spring-bouncy)`. Aplicar em botões, cartões clicáveis, teclas.

**Blur-in** (`src/ui/motion.js`):
```js
export function reveal(root, { selector = '[data-reveal]', stagger = 40, max = 6 } = {})
// para cada alvo (até max; os demais aparecem sem animação): adiciona classe .reveal com --i (índice);
// CSS: .reveal { animation: blur-in 600ms var(--spring) both; animation-delay: calc(var(--i) * 40ms) }
// @keyframes blur-in { from { opacity: 0; filter: blur(8px); transform: translateY(12px) } }
export function prefersReducedMotion()
export function springTo(el, keyframes, { duration = 550, bouncy = false } = {})  // wrapper de el.animate() com a curva certa; retorna Animation; com reduced motion faz só a última keyframe
export function odometer(el, from, to, { duration = 700, format = (n) => formatNumber(n) })
// anima o número exibido (requestAnimationFrame, easing --ease-out); reduced motion → valor final direto
export function burstDigits(anchorEl, { count = 28, colors = ['var(--brand)', 'var(--gold)', 'var(--ink)'] } = {})
// partículas: dígitos 0–9 em <canvas> posicionado sobre a tela, saem do anchor com velocidade aleatória e gravidade, 1200 ms, depois o canvas é removido. Desligado com reduced motion.
```
Transições de tela: View Transitions (como na 003) com nomes compartilhados `view-transition-name: island` (a Ilha/cartão diário/resultado) e `screen-title`. Old: fade+blur 160 ms; new: blur-in 450 ms `--spring`.

## 5. A Ilha (`src/ui/island.js`)

```js
export function createIsland({ compact = false } = {})
// → { el, setIdle({ left, right }), flash(text, { tone = 'good'|'bad'|'brand', hold = 700 }), expand(content, { hold = 1100, tone }), countdown(n), destroy() }
// el: <div class="island" role="status" aria-live="polite"> com .island-left, .island-center, .island-right
// Repouso: pílula 44 px de altura, largura conforme conteúdo (min 180 px), centrada no topo (sticky, margin-top env(safe-area-inset-top)+8px).
// flash: anima largura +40 px e escala 1.04 com --spring-bouncy; mostra texto central (ex.: '+30') subindo 8 px e sumindo; volta ao repouso.
// expand: altura 44→72 px e largura → min(92vw, 360px) com --spring; conteúdo (nodes) com blur-in; após hold volta.
// countdown(n): a Ilha fica grande no centro da área de jogo (classe .island--hero, 120 px de altura) mostrando n em display; após 1 retorna à posição de topo com --spring (FLIP: medir antes/depois e animar transform).
// tone: 'good' → brilho inferior verde (box-shadow 0 8px 30px color-mix(--good 45%)), 'bad' → vermelho + tremida (translateX ±6px, 280 ms), 'brand' → brasa.
// Animações por transform/opacity/filter; largura via `transition: width var(--d-spring) var(--spring)` é aceitável (elemento pequeno).
// Reduced motion: sem escala/tremida/largura animada; só troca de conteúdo com fade 120 ms.
```
Uso no jogo: `setIdle({ left: <tempo ou n/limite>, right: <pontos> })` a cada tick (sem re-render se o texto não mudou); acerto → `flash('+' + pontos, {tone:'good'})`; a cada 5 de sequência → `expand([icon('flame'), 'Combo ×1,5'], {tone:'brand'})`; erro → `flash('−5' ou '✕'(ícone xmark), {tone:'bad'})`; vidas aparecem à direita como pontos (●●○) na sobrevivência.

## 6. Grafismos dos modos (`src/ui/art.js`)

```js
export function modeArt(modeId, { width = 280, height = 340 } = {})  // → SVGElement decorativo (aria-hidden)
// Gerado por código, determinístico por modeId, usando dígitos e símbolos matemáticos em Geist 300 grande,
// recortados, sobrepostos e rotacionados, em tons de --brand/--ink-3, com um elemento-chave por modo:
// sprint: números em rastro horizontal (motion blur por opacidade decrescente); survival: três círculos (vidas);
// timeattack: arco de relógio com marcações; truefalse: "=" grande dividido em metades; hidden: "?" grande recortado em um quadrado;
// daily: grade 5×3 de dígitos do dia (seed da data). Sem raster, sem emojis.
export function operationGlyph(op) // → texto do símbolo grande: '+', '−', '×', '÷', 'x²', 'log', '∗'
export function appMark(size) // marca do app: "×" em display com 3 traços de velocidade à esquerda, em --brand
```

## 7. Componentes (classes)

- `.cover` (capa da home), `.cover-title` (`.display`), `.cover-lede`.
- `.pill-btn` (primário branco/tinta), `.pill-btn.brand`, `.pill-btn.ghost` (contorno `--hairline`, texto `--ink`), `.pill-btn.small`. Altura 48 (small 36), padding 0 22, `.press`.
- `.card` (surface, hairline, `--r-lg`), `.card.selectable[aria-pressed="true"]` (borda `--brand`, brilho `0 0 0 4px var(--brand-soft)`).
- `.carousel` (scroll-snap x mandatory, `scroll-padding` 20, cartões 78vw / máx 300 px, gap 14), com setas no desktop.
- `.pills` (operações): pílulas `.pill[aria-pressed]` selecionada = fundo `--ink` texto `--bg`.
- `.slider3` (dificuldade): trilho pílula com indicador absoluto que desliza (`transform` com `--spring`).
- `.island` (ver §5), `.island--hero`.
- `.question`, `.answer`, `.keypad`/`.key` (teclas `--surface` com hairline, raio 20, Geist 400 30 px, `.press`), `.btn-ok` (`.pill-btn.brand` largo).
- `.tf` botões: dois cartões grandes, `--good`/`--bad` como cor de borda e texto, preenchimento ao pressionar.
- `.podium` (3 colunas, alturas 100/76/60%, cores gold/silver/bronze em detalhes), `.rank-list` (linhas finas, hairline).
- `.metric` (número `.display`/`.h1` + `.micro`), `.bar` (pílula; preenchimento entra com `--spring` de scaleX 0→1).
- `.steps` (numeração em pílulas `--brand-soft`), `.callout` (dica: cartão `--surface` com ícone lightbulb em `--brand`).
- `.sheet` e `.toast`: preto como a Ilha (coerência), texto branco, raio `--r-xl`/pill.
- `.list`/`.cell` só em Configurações, restilizados com tokens desta feature.
- Navegação: sem navbar estilo iOS. Topo = botão voltar circular `.back-btn` (40 px, `--surface`, ícone chevron-left) + título `.h1` abaixo com blur-in. No jogo, o topo é a Ilha (com botão sair circular à esquerda).
