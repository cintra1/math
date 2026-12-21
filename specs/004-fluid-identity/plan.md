# Implementation Plan: Identidade fluida

**Branch**: `004-fluid-identity` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

## Summary
Substituir a camada visual da 003 (clone do iOS) por uma identidade própria: cor de marca brasa,
granulação e brilho, Geist embarcada, tipografia display leve, a **Ilha** como HUD que se transforma,
sistema de molas `linear()` e entradas blur-in, home-capa com carrossel de modos com grafismos
gerados, pódio no ranking, odômetro e partículas de recorde. Lógica intacta.

## Technical Context
Igual às anteriores (ES Modules, zero build, offline). Novo asset: `fonts/Geist-Variable.woff2`,
`fonts/GeistMono-Variable.woff2` (OFL, `fonts/OFL.txt`) — pré-cacheados no SW e copiados no deploy.

## Constitution Check
| Princípio | Status |
|---|---|
| I. Velocidade | ✅ animações nunca bloqueiam entrada; Ilha anima por transform/opacity |
| II. Aprender Fazendo | ✅ |
| III. Lógica pura | ✅ sem mudanças em core/learn |
| IV. Zero deps | ✅ fonte é arquivo local; sem libs |
| V. Contratos | ✅ `contracts/identity.md` |

## Agentes
- **E1 (fundação)**: `css/style.css` (reescrita sobre os tokens da 004, mantendo classes usadas pelas telas atuais funcionando de forma aceitável), `src/ui/motion.js`, `src/ui/island.js`, `src/ui/art.js`, `src/ui/dom.js` (novo `header` com `.back-btn` + `.h1`; sheet preta), `src/ui/toast.js` (preto), `src/ui/keypad.js` (novas teclas), `src/ui/app.js` (view transitions com nomes; `reveal()` após render), ícones do app (`icons/*`, favicon), `index.html` (preload da fonte), `manifest.webmanifest` (cores), `sw.js` + `.github/workflows/deploy.yml` (incluir `fonts/`), `tests/sw.test.js`, catálogo `design/identity.html`.
- **E2a**: `home.js`, `setup.js`, `game.js` (Ilha), `result.js` (morph, odômetro, partículas), `ranking.js` (pódio).
- **E2b**: `learn.js`, `lesson.js`, `practice.js`, `train.js`, `stats.js`, `settings.js`.
- **Verificação**: orquestrador (capturas claro/escuro, 390/1440, comparação com a 003, testes, deploy).
