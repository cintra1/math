# Implementation Plan: Redesign estilo Apple

**Branch**: `003-apple-style-redesign` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

## Summary

Reescrever `css/style.css` sobre um design system de tokens (cores do sistema Apple claro/escuro,
escala tipográfica iOS, raios contínuos, curvas de movimento), criar um conjunto de ícones SVG
(`src/ui/icons.js`), novo cabeçalho com barra de navegação translúcida + Large Title, transições de
tela com View Transitions API, e refazer a marcação das telas com componentes nativos (listas
agrupadas, células, controles segmentados, switches, teclado estilo discador, sheets).
Sem mudanças na lógica (`src/core`, `src/learn`).

## Technical Context

Igual às features 001/002: HTML/CSS/JS ES Modules, zero dependências, zero build, offline.
Somente fontes do sistema. Sem imagens raster novas (ícones = SVG inline).

## Constitution Check

| Princípio | Status |
|---|---|
| I. Velocidade | ✅ animações via `transform`/`opacity`, ≤ 180 ms no jogo, nunca bloqueiam entrada |
| II. Aprender Fazendo | ✅ conteúdo intacto |
| III. Lógica pura | ✅ nada muda em `src/core`/`src/learn` (exceto `settings.js`: nova chave `appearance`, com teste) |
| IV. Zero deps | ✅ |
| V. Contratos | ✅ `contracts/design-system.md` |

## Agentes

- **Onda D1 (fundação, sozinho)** — `css/style.css` (reescrita completa), `src/ui/icons.js`, `src/ui/dom.js` (`header`, `confirmDialog` sheet), `src/ui/toast.js` (pílula), `src/ui/keypad.js` (discador), `src/ui/app.js` (transições + tema + recolher título), `src/core/settings.js` (+`appearance`) e `tests/settings.test.js`, página de referência `design/components.html` (catálogo de componentes, não publicada).
- **Onda D2 (paralela, após D1)**:
  - **D2a** — telas competitivas: `home.js`, `setup.js`, `game.js`, `result.js`, `ranking.js`
  - **D2b** — telas educativas e ajustes: `learn.js`, `lesson.js`, `practice.js`, `train.js`, `stats.js`, `settings.js`
- **Verificação (orquestrador)** — capturas antes/depois em claro/escuro, 390/1280 px; varredura de emojis/gradientes/uppercase; testes.

## Project Structure

```text
css/style.css              # reescrito
src/ui/icons.js            # NOVO
src/ui/dom.js  toast.js  keypad.js  app.js
src/ui/screens/*.js        # marcação nova
src/core/settings.js       # + appearance
design/components.html     # catálogo visual (dev)
```
