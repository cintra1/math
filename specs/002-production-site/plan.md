# Implementation Plan: Site de Produção

**Branch**: `002-production-site` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

## Summary

Restaurar roteamento por `location.hash` com histórico e guarda de saída; tornar o site um PWA
(manifest, ícones, service worker com pré-cache versionado e aviso de atualização); adicionar
Configurações (som via Web Audio, vibração, teclado na tela); compartilhar resultado; publicar no
GitHub Pages via GitHub Actions com testes como portão.

## Technical Context

**Language/Version**: JavaScript ES2022 (ES Modules), sem build — igual à 001
**Primary Dependencies**: nenhuma em runtime. CI: `actions/checkout@v4`, `actions/setup-node@v4`, `actions/configure-pages@v5`, `actions/upload-pages-artifact@v3`, `actions/deploy-pages@v4`
**Storage**: `localStorage` (+ Cache Storage do service worker)
**Testing**: `npm test` (node --test) + smoke Playwright
**Target Platform**: GitHub Pages (HTTPS), navegadores modernos
**Constraints**: offline após 1ª visita; site publicado só com arquivos do site

## Constitution Check

| Princípio | Status |
|---|---|
| I. Velocidade | ✅ sons/vibração não bloqueiam; teclado oculto no desktop |
| II. Aprender Fazendo | ✅ sem mudança |
| III. Lógica pura | ✅ `settings.js`, `share.js` puros e testados; teste garante que o pré-cache do SW lista todos os arquivos |
| IV. Zero deps / zero build | ✅ CI apenas copia arquivos e injeta a versão do SW |
| V. Contratos | ✅ `contracts/production.md` |

## Project Structure (novos/alterados)

```text
index.html                     # metas, manifest, ícones, <script src="src/ui/pwa.js" type="module">
manifest.webmanifest
sw.js                          # service worker (raiz, escopo do site)
icons/ icon.svg icon-192.png icon-512.png icon-maskable-512.png apple-touch-icon.png
src/core/settings.js           # NOVO, puro
src/core/share.js              # NOVO, puro
src/ui/toast.js                # NOVO (feito)
src/ui/feedback.js             # NOVO: sons e vibração
src/ui/pwa.js                  # NOVO: registro do SW e aviso de atualização
src/ui/screens/settings.js     # NOVO: tela Configurações (#/settings)
src/ui/app.js                  # roteamento por hash + guarda de saída + ctx.settings/ctx.feedback
src/ui/screens/{game,practice,train,home,result}.js   # integrações
.github/workflows/deploy.yml
tests/settings.test.js tests/share.test.js tests/sw.test.js
```

## Agentes (onda única, paralela, arquivos disjuntos)

- **C1** — roteamento, configurações, feedback: `src/ui/app.js`, `src/ui/dom.js`, `src/core/settings.js`, `src/ui/feedback.js`, `src/ui/screens/settings.js`, `game.js`, `practice.js`, `train.js`, `home.js`, `tests/settings.test.js`
- **C2** — PWA e HTML: `index.html`, `manifest.webmanifest`, `sw.js`, `icons/*`, `src/ui/pwa.js`, `tests/sw.test.js`
- **C3** — compartilhar e deploy: `src/core/share.js`, `tests/share.test.js`, `src/ui/screens/result.js`, `.github/workflows/deploy.yml`, `README.md`

CSS: cada agente só ACRESCENTA ao fim de `css/style.css` um bloco `/* === C1|C2|C3 === */`.
