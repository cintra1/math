# Feature 005: Fibo, o mascote (e o novo nome do app)

**Status**: Implemented

## Contexto
A identidade da 004 ficou boa, mas o app precisava de mais apelo. O dono pediu um mascote em 3D que também
dê nome ao app, com uma referência que junte animais e matemática.

## Decisão
- **Nome:** Fibo. Os coelhos de Fibonacci (o problema de 1202 que deu origem à sequência 1, 1, 2, 3, 5, 8…),
  e coelho combina com velocidade, a proposta do jogo.
- **Mascote:** um coelho de massinha 3D na cor da marca (`#f0550a`), barriga creme com a espiral áurea,
  olhos brilhantes e orelhas longas. Modelado em three.js (`design/fibo/scene.html`) e servido como imagens.
  O site continua sem dependências e sem build (princípio IV).

## Requisitos
- FR-001: o app se chama Fibo no título, no manifest, na capa, nas configurações e no texto de compartilhar.
  O prefixo do localStorage (`mathsprint:`) não muda, para preservar recordes.
- FR-002: o ícone do app (192, 512, maskable, apple-touch e favicon) é o rosto do Fibo sobre o fundo escuro da marca.
- FR-003: a capa mostra o Fibo acenando ao lado do título (acima dele no celular).
- FR-004: o resultado mostra o Fibo sentado na borda do cartão, com pose pelo desempenho:
  comemora no recorde, fica feliz com 80% ou mais de acerto e triste quando erra mais do que acerta (`poseForResult`).
- FR-005: o Fibo entra com mola e flutua devagar; com animações reduzidas, fica parado.
- FR-006: as imagens (`img/fibo/*.webp`) estão no PRECACHE e funcionam offline.

## Tarefas
- [x] T001 Cena 3D e renders (4 poses + ícone)
- [x] T002 Ícones do PWA e favicon
- [x] T003 `src/ui/mascot.js` (`mascot`, `poseForResult`) + testes
- [x] T004 Capa e resultado com o Fibo
- [x] T005 Renomear para Fibo (manifest, título, compartilhar, testes, README)
- [x] T006 PRECACHE, teste do service worker e deploy copiando `img/`
