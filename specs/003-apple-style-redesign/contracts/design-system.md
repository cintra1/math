# Contract: Design System (estilo Apple)

## 1. Tokens (`:root` em `css/style.css`)

Tema escuro via `@media (prefers-color-scheme: dark)` aplicado a `:root:not([data-theme="light"])`,
e forçado com `:root[data-theme="dark"]`. `color-scheme: light dark`.

| Token | Claro | Escuro |
|---|---|---|
| `--bg` (fundo agrupado) | `#f2f2f7` | `#000000` |
| `--bg-elevated` (grupos, células, cartões) | `#ffffff` | `#1c1c1e` |
| `--bg-elevated-2` (teclas, campos) | `#e5e5ea` | `#2c2c2e` |
| `--label` | `#1d1d1f` | `#f5f5f7` |
| `--label-2` (secundário) | `rgba(60,60,67,0.62)` | `rgba(235,235,245,0.62)` |
| `--label-3` (terciário) | `rgba(60,60,67,0.32)` | `rgba(235,235,245,0.32)` |
| `--separator` | `rgba(60,60,67,0.18)` | `rgba(84,84,88,0.6)` |
| `--fill` (preenchimento cinza de controles) | `rgba(120,120,128,0.12)` | `rgba(120,120,128,0.24)` |
| `--material` (barra translúcida) | `rgba(249,249,249,0.78)` | `rgba(22,22,24,0.72)` |
| `--accent` (systemBlue) | `#007aff` | `#0a84ff` |
| `--green` | `#34c759` | `#30d158` |
| `--red` | `#ff3b30` | `#ff453a` |
| `--orange` | `#ff9500` | `#ff9f0a` |
| `--yellow` | `#ffcc00` | `#ffd60a` |
| `--teal` | `#30b0c7` | `#40c8e0` |
| `--indigo` | `#5856d6` | `#5e5ce6` |
| `--pink` | `#ff2d55` | `#ff375f` |
| `--gray` | `#8e8e93` | `#8e8e93` |

Outros:
```css
--font: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
--font-rounded: ui-rounded, "SF Pro Rounded", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
--radius-sm: 8px; --radius: 12px; --radius-lg: 16px; --radius-xl: 22px;
--ease: cubic-bezier(0.2, 0.8, 0.2, 1);       /* entrada suave */
--ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1); /* "pop" */
--dur-fast: 120ms; --dur: 220ms; --dur-slow: 320ms;
--shadow-sheet: 0 10px 40px rgba(0,0,0,0.18);  /* único uso de sombra: sheets/toast */
--content: 680px;  /* largura máxima */
```

Proibido: gradientes decorativos, `text-transform: uppercase`, `letter-spacing` positivo em rótulos, sombras coloridas, emojis na UI.

## 2. Tipografia (escala iOS)

| Classe | Tamanho/altura | Peso | Uso |
|---|---|---|---|
| `.t-large` | 34/41 | 700, `letter-spacing: -0.02em` | Large Title |
| `.t-title1` | 28/34 | 700 | números de resultado |
| `.t-title2` | 22/28 | 700 | títulos de seção grandes |
| `.t-title3` | 20/25 | 600 | |
| `.t-headline` | 17/22 | 600 | título de célula |
| body (padrão) | 17/22 | 400 | |
| `.t-callout` | 16/21 | 400 | |
| `.t-subhead` | 15/20 | 400 | subtítulo de célula |
| `.t-footnote` | 13/18 | 400 | cabeçalho/rodapé de grupo, legendas |
| `.t-caption` | 12/16 | 400 | rótulos do HUD |

Rótulos de grupo: `.t-footnote` em `--label-2`, caixa normal (ex.: "Modo", não "MODO").
Numerais de jogo (`.question`, `.answer`, valores do HUD, números grandes de resultado): `--font-rounded`, `font-variant-numeric: tabular-nums`.
`.question`: `font-size: clamp(56px, 15vw, 96px); font-weight: 600; letter-spacing: -0.03em`.

## 3. Ícones (`src/ui/icons.js`)

```js
export function icon(name, { size = 22, label = null } = {})  // → SVGElement
// viewBox 0 0 24 24, fill none, stroke currentColor, stroke-width 2 (1.75 para size ≥ 28), linecap/linejoin round.
// label → role="img" + aria-label; senão aria-hidden="true".
export function iconTile(name, color)  // → <span class="tile" style="--tile: var(--<color>)"> com icon(name, {size:18}) branco
export const ICON_NAMES  // lista de todos os nomes
```
Ícones obrigatórios (desenho próprio, traço simples): `bolt` (sprint), `heart`, `heart-fill`, `timer`, `checkmark-circle` (V/F), `questionmark-square` (número oculto), `calendar` (diário), `lightbulb` (treino/dica), `book` (aprender), `trophy` (ranking/recorde), `chart-bar` (estatísticas), `gear` (configurações), `plus`, `minus`, `multiply`, `divide`, `power` (x²: um "x" com "2" pequeno desenhados com paths), `function` (log: "f(x)" estilizado ou curva logarítmica), `shuffle` (misto), `chevron-right`, `chevron-left`, `check`, `xmark`, `star`, `star-fill`, `flame` (sequência), `share`, `delete-left` (backspace), `arrow-clockwise` (repetir), `house`, `speaker`, `keyboard`, `trash`, `circle-half` (aparência).

Cores dos tiles:
- Operações: add `accent`, sub `teal`, mul `orange`, div `green`, pow `indigo`, log `pink`, mixed `gray`.
- Modos: sprint `orange`/bolt, survival `red`/heart-fill, timeattack `accent`/timer, truefalse `green`/checkmark-circle, hidden `indigo`/questionmark-square, daily `red`/calendar, practice `yellow`/lightbulb.
- Home: Jogar `orange`/bolt, Aprender `accent`/book, Treino `yellow`/lightbulb, Ranking `indigo`/trophy, Estatísticas `teal`/chart-bar, Configurações `gray`/gear.

Exportar também `MODE_ICON = { sprint: ['bolt','orange'], … }`, `OPERATION_ICON = { add: ['plus','accent'], … }`.

## 4. Estrutura de tela e navegação

```js
// dom.js
export function header(title, { back = '#/', backLabel = 'Voltar', large = true, trailing = null } = {})
// → DocumentFragment com:
//   <nav class="navbar"> [<a class="nav-back" href=back>{chevron-left}{backLabel}</a>] <span class="nav-title">title</span> [trailing] </nav>
//   e, se large: <h1 class="t-large large-title">title</h1>
// back === null → sem botão (home). Sem large → nav-title sempre visível.
```
- `.navbar`: `position: sticky; top: 0; z-index: 20; height: 44px (+ safe-area-inset-top)`, fundo `--material` com `backdrop-filter: saturate(180%) blur(20px)`; borda inferior `--separator` só quando a tela rolou (classe `.scrolled`).
- `.nav-title`: centralizado, `.t-headline`; opacidade 0 enquanto o large title está visível, 1 quando ele sai (app.js usa `IntersectionObserver` no `.large-title` e alterna `.navbar.scrolled`).
- `.nav-back`: cor `--accent`, chevron + texto (o texto do botão é o nome da tela anterior; padrão "Voltar"; telas passam o rótulo, ex.: "Início", "Aprender").
- Conteúdo: `main#app` com `max-width: var(--content)`, padding lateral 16 px (20 px ≥ 600 px).

Transições (`app.js`): ao trocar de rota, se `document.startViewTransition` existir e não houver `prefers-reduced-motion`, renderizar dentro de `startViewTransition`. CSS: `::view-transition-old(root)` fade-out 180 ms; `::view-transition-new(root)` fade + translateY(8px)→0, 280 ms `--ease`. `view-transition-name: large-title` no `.large-title`.

Tema: `app.js` aplica `document.documentElement.dataset.theme = settings.appearance` ('light'|'dark'), removendo o atributo em 'auto'; atualiza `<meta name="theme-color">` para `#f2f2f7`/`#000000`.

## 5. Componentes (classes)

**Listas agrupadas (estilo Ajustes)**
```html
<section class="group">
  <h2 class="group-header">Modo</h2>                         <!-- opcional, t-footnote, label-2 -->
  <div class="list">                                          <!-- bg-elevated, radius 12, overflow hidden -->
    <a|button class="cell [selected]" href|type=button>
      <span class="tile">…</span>                             <!-- opcional (iconTile) 29×29 radius 7 -->
      <span class="cell-text"><span class="cell-title">Sprint</span><span class="cell-subtitle">60 s…</span></span>
      <span class="cell-detail">1.240</span>                  <!-- opcional, label-2 -->
      <span class="cell-accessory">{chevron-right | check}</span>
    </a|button>
  </div>
  <p class="group-footer">…</p>                               <!-- opcional -->
</section>
```
Célula: min-height 44 px (52 px com subtítulo), padding 11/16, separador inset (começa após o tile) via `::after` exceto na última; `:active` fundo `--fill`; `.selected` mostra check em `--accent`.

**Hero** (destaque do Desafio Diário na home): `.hero` — bloco `bg-elevated`, radius 22, padding 20, título `.t-title2`, subtítulo `label-2`, linha de métricas e botão `.btn.large` "Jogar o desafio". Sem gradiente; pode ter um ícone grande `calendar` em `--red`.

**Botões**
- `.btn` (preenchido): fundo `--accent`, texto branco, `.t-headline`, altura 50 px, radius 14, largura total por padrão em telas ≤ 600 px.
- `.btn.secondary`: fundo `color-mix(in srgb, var(--accent) 15%, transparent)`, texto `--accent`.
- `.btn.plain`: sem fundo, texto `--accent`.
- `.btn.destructive`: texto `--red` (plain) ou fundo `--red` com `.filled`.
- `.btn.small`: altura 34, padding 0 14, `.t-subhead` semibold, radius 999.
- `:active` → `transform: scale(0.97); opacity: .85` (`--dur-fast`). `:disabled` opacidade .4.
- `.btn-row`: flex, gap 10, wrap.

**Controle segmentado**: `.segmented` (fundo `--fill`, radius 9, padding 2, grid de colunas iguais) com `button[aria-pressed="true"]` = fundo `--bg-elevated`, sombra mínima `0 1px 3px rgba(0,0,0,.12)`, `.t-subhead` semibold; transição de fundo `--dur`.

**Switch**: `<label class="switch-cell cell">texto <input type="checkbox" role="switch" class="switch"></label>` — trilho 51×31, verde `--green` ligado, polegar branco 27 px com sombra leve, transição `--dur` `--ease`.

**HUD**: `.hud` — linha flex sem borda/fundo; `.hud-item` com `.hud-value` (`--font-rounded`, 22/600, tabular) e `.hud-label` (`.t-caption`, `label-2`, caixa normal). Vidas: ícones `heart-fill` em `--red` (perdidas em `--label-3`). Combo: ícone `flame` em `--orange` + "×1,5".
`.timer-bar`: altura 4, radius 2, fundo `--fill`, preenchimento `--accent` (fica `--orange` < 30%, `--red` < 15%), transição de `transform: scaleX()`.

**Questão e resposta**: `.question` (ver tipografia, centralizado, cor `--label`); `.answer`: `--font-rounded` 40/600, altura 64, centrado, sem caixa — apenas sublinhado de 2 px `--separator` que vira `--accent` com o cursor; placeholder `label-3`. `.answer.ok` → cor `--green` + `@keyframes pop` (scale 1→1.06→1, 160 ms `--ease-spring`). `.answer.bad` → cor `--red` + `@keyframes shake` (translateX ±8px, 3 ciclos, 240 ms).

**Teclado (discador)**: `.keypad` grid 3 colunas, gap 12 px (16 ≥ 400 px), largura máx. 320 px centrada; tecla `.key` circular (aspect-ratio 1, máx 78 px) fundo `--bg-elevated-2`, número `--font-rounded` 32/400; `:active` fundo `--label-3` e scale .96; teclas de função (`−`, `,`, apagar) com fundo transparente e ícone; `OK` = `.btn` abaixo, largura total da grade.

**V/F**: `.tf-buttons` duas colunas; `.tf-true` fundo `--green`, `.tf-false` fundo `--red`, texto branco, altura 64, radius 16, ícones `check`/`xmark`, dica de tecla em `.t-caption` opaca.

**Resultados/Estatísticas**: `.metrics` grid 2 colunas de `.metric` (bg-elevated, radius 16, padding 16): `.metric-value` (`--font-rounded` 34/700 tabular), `.metric-label` (`.t-footnote` `label-2`). Destaque principal `.metric.primary` ocupa 2 colunas, valor 56 px.
Barras de precisão: `.meter` altura 6 radius 3 fundo `--fill`, preenchimento cor sólida (verde ≥ 80%, laranja ≥ 50%, vermelho abaixo).

**Passos/Explicação**: `.steps` lista numerada com contadores em círculos 22 px (`--fill`, número `.t-footnote` semibold); `.callout` (dica) fundo `color-mix(in srgb, var(--yellow) 16%, var(--bg-elevated))`, ícone `lightbulb`.

**Estrelas**: `stars(n)` helper em `icons.js` → 3 ícones `star-fill` (`--yellow`) / `star` (`--label-3`), size 16.

**Diálogo**: `confirmDialog` → `.sheet-backdrop` (fundo `rgba(0,0,0,.35)`, fade) + `.sheet`: ≤ 600 px ancorado embaixo, radius 16 no topo, entra com `translateY(100%)→0` 320 ms `--ease`; > 600 px alerta central 300 px, `scale(1.08)→1` + fade 200 ms. Botões empilhados (`.btn` / `.btn.plain`), destrutivo em `--red`.

**Toast**: pílula `--material` com blur, `.t-subhead` semibold, radius 999, centralizado acima da safe area, entra com fade + translateY(12px).

**Foco**: `:focus-visible { outline: 3px solid color-mix(in srgb, var(--accent) 60%, transparent); outline-offset: 2px; }`.

**Movimento reduzido**: `@media (prefers-reduced-motion: reduce)` zera animações/transições (exceto mudanças de cor) e desativa view transitions.

## 6. Catálogo

`design/components.html` (não publicado no site) importa `css/style.css` e `src/ui/icons.js` e mostra todos os componentes e ícones em claro e escuro lado a lado — serve de referência para os agentes D2.
