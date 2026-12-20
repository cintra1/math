<!--
Sync Impact Report
- Version change: template → 1.0.0
- Added principles: I. Velocidade em Primeiro Lugar, II. Aprender Fazendo, III. Lógica Pura e Testável,
  IV. Zero Dependências / Zero Build, V. Contratos Explícitos entre Módulos
- Added sections: Restrições Técnicas, Fluxo de Desenvolvimento
- Templates: plan-template.md ✅ (Constitution Check usa os gates abaixo), spec-template.md ✅, tasks-template.md ✅
- Follow-up TODOs: nenhum
-->

# Math Sprint Constitution

## Core Principles

### I. Velocidade em Primeiro Lugar
O jogo existe para treinar raciocínio rápido. Toda interação durante uma partida DEVE ser
instantânea: nova questão exibida em < 50 ms após a resposta, entrada por teclado físico e
teclado numérico na tela, sem cliques extras nem animações bloqueantes. Respostas corretas
DEVEM ser aceitas automaticamente assim que digitadas (sem exigir Enter) nos modos de velocidade.

### II. Aprender Fazendo
Todo modo competitivo DEVE ter uma contraparte educativa. Cada técnica de cálculo mental
ensinada DEVE ter: explicação curta, exemplos resolvidos passo a passo e prática guiada
com dicas geradas para a questão atual. Feedback de erro sempre mostra a resposta correta.

### III. Lógica Pura e Testável (NÃO NEGOCIÁVEL)
Geração de questões, pontuação, ranking e lições são módulos JavaScript puros (sem DOM),
determinísticos dado um gerador aleatório com semente, e cobertos por testes `node --test`.
A UI apenas orquestra estes módulos. Nenhuma questão pode ter resposta ambígua ou incorreta:
testes DEVEM verificar a resposta de cada gerador recalculando-a.

### IV. Zero Dependências / Zero Build
Aplicação web estática: HTML + CSS + JavaScript ES Modules nativos. Nenhuma dependência de
runtime, nenhum bundler, nenhum backend. Funciona abrindo via qualquer servidor estático e
offline. Dados persistem em `localStorage`.

### V. Contratos Explícitos entre Módulos
Os módulos seguem os contratos em `specs/001-math-speed-game/contracts/`. Um módulo só pode
depender da interface pública documentada de outro. Isso permite implementação em paralelo
por agentes diferentes sem conflitos.

## Restrições Técnicas

- Navegadores modernos (últimas 2 versões de Chrome, Firefox, Safari, Edge) e mobile.
- Interface em português do Brasil; identificadores de código em inglês.
- Layout responsivo a partir de 360 px de largura; alvos de toque ≥ 44 px.
- Acessibilidade: contraste AA, foco visível, `aria-live` para feedback.

## Fluxo de Desenvolvimento

- Spec-Driven: spec → plan → tasks → implement (GitHub Spec Kit).
- `node --test` DEVE passar antes de cada commit.
- Toda mudança de contrato atualiza o arquivo de contrato correspondente primeiro.

## Governance

Esta constituição prevalece sobre outras práticas. Emendas exigem atualização deste arquivo,
incremento de versão semântica e revisão dos templates dependentes. Revisões de código DEVEM
verificar conformidade com os princípios I–V.

**Version**: 1.0.0 | **Ratified**: 2026-12-20 | **Last Amended**: 2026-12-20
