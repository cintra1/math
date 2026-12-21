# Tasks: Site de Produção

**Input**: spec.md, plan.md, contracts/production.md

## Phase 1: Foundational (orquestrador)
- [x] T001 `src/ui/toast.js` + estilos `.toast`

## Phase 2: Implementação (onda paralela)

### C1 — Navegação, configurações e feedback [US1, US4]
- [x] T010 [US1] `src/ui/app.js`: rota em `location.hash`, `navigate`, `replaceRoute`, `setLeaveGuard`, evento `routechange`, remover interceptação de cliques
- [x] T011 [US1] `src/ui/screens/game.js`: guarda de saída durante a partida (‹, Esc e voltar do navegador)
- [x] T012 [P] [US4] `src/core/settings.js` + `tests/settings.test.js`
- [x] T013 [P] [US4] `src/ui/feedback.js`
- [x] T014 [US4] `src/ui/screens/settings.js` (rota `#/settings`) + link na home
- [x] T015 [US4] Integrar feedback e `shouldShowKeypad` em `game.js`, `practice.js`, `train.js`

### C2 — PWA e HTML [US2]
- [x] T020 [P] [US2] `icons/` (SVG + PNGs 180/192/512/maskable)
- [x] T021 [P] [US2] `manifest.webmanifest`
- [x] T022 [US2] `sw.js` + `src/ui/pwa.js`
- [x] T023 [US2] `index.html`: metas, manifest, ícones, script do PWA
- [x] T024 [US2] `tests/sw.test.js`

### C3 — Compartilhar e deploy [US3, US5]
- [x] T030 [P] [US5] `src/core/share.js` + `tests/share.test.js`
- [x] T031 [US5] Botão "Compartilhar" em `src/ui/screens/result.js`
- [x] T032 [P] [US3] `.github/workflows/deploy.yml`
- [x] T033 [US3] README: URL do site, como ativar o Pages, desenvolvimento local

## Phase 3: Verificação (orquestrador)
- [x] T040 Smoke Playwright: voltar do navegador, recarregar em rota profunda, guarda de saída, configurações, compartilhar, offline em 127.0.0.1
- [x] T041 `npm test` verde; simular build do `_site` do workflow e servir localmente
