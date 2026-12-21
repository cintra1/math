# Feature Specification: Math Sprint — Site de Produção

**Feature Branch**: `002-production-site`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "pode continuar a fazer o site real" — transformar o jogo (feature 001) em um site publicado, instalável e completo.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Navegação de verdade (Priority: P1)

O jogador usa o botão voltar do navegador/celular para voltar à tela anterior, recarrega a página
sem perder a tela atual e pode compartilhar/abrir um link direto para uma tela (ex.: `#/game?mode=daily`,
`#/lesson/mul-11`).

**Why this priority**: Em um site real, voltar e recarregar são gestos básicos; sem isso o app parece quebrado.

**Independent Test**: Abrir Aprender → lição → voltar do navegador → volta para a lista; recarregar na lição → continua na lição.

**Acceptance Scenarios**:
1. **Given** estou em `#/lesson/mul-11`, **When** recarrego, **Then** a mesma lição é exibida.
2. **Given** naveguei Início → Jogar, **When** aperto voltar do navegador, **Then** volto ao Início.
3. **Given** estou numa partida em andamento, **When** aperto voltar do navegador, **Then** aparece o diálogo "Sair da partida?"; cancelar mantém a partida.
4. **Given** mudo filtros no Ranking, **Then** o endereço reflete os filtros sem criar entradas extras no histórico.

---

### User Story 2 - Instalar e jogar offline (Priority: P1)

O site é um PWA: pode ser instalado na tela inicial (ícone e nome próprios, abre em tela cheia) e
funciona sem internet depois da primeira visita. Quando uma versão nova é publicada, aparece um aviso
"Nova versão disponível" com botão "Atualizar".

**Why this priority**: Treino rápido acontece no celular, muitas vezes sem conexão.

**Independent Test**: Visitar o site, desligar a rede, recarregar → o jogo abre e funciona.

**Acceptance Scenarios**:
1. **Given** visitei o site uma vez, **When** fico offline e recarrego, **Then** todas as telas funcionam.
2. **Given** o navegador suporta instalação, **Then** o site é instalável (manifest válido, ícones 192/512, service worker).
3. **Given** foi publicada nova versão, **When** abro o site, **Then** vejo o aviso e ao clicar "Atualizar" a página recarrega na versão nova.

---

### User Story 3 - Publicação automática (Priority: P1)

A cada push na branch padrão, os testes rodam e, se passarem, o site é publicado no GitHub Pages.
Pull requests rodam os testes.

**Why this priority**: Sem deploy não existe "site real".

**Independent Test**: Push → workflow verde → site acessível na URL do Pages.

**Acceptance Scenarios**:
1. **Given** um push com testes falhando, **Then** nada é publicado.
2. **Given** um push com testes passando, **Then** o site publicado contém somente os arquivos do site (sem specs, testes, .claude, .specify).
3. **Given** um deploy, **Then** o service worker publicado tem versão única (cache novo).

---

### User Story 4 - Configurações: som, vibração e teclado (Priority: P2)

Tela **Configurações** (acessível pela home): efeitos sonoros (acerto, erro, fim de partida) ligados/desligados,
vibração no erro (celulares) ligada/desligada, e teclado na tela: Automático (só em telas de toque),
Sempre ou Nunca. Preferências persistem.

**Why this priority**: Feedback sensorial acelera o ritmo; no desktop o teclado na tela ocupa espaço à toa.

**Independent Test**: Desligar som → jogar → sem sons; escolher teclado "Nunca" → partida sem teclado na tela.

**Acceptance Scenarios**:
1. **Given** som ligado, **When** acerto, **Then** toca um bipe curto (< 120 ms).
2. **Given** teclado "Automático" num desktop sem toque, **Then** o teclado na tela não aparece no jogo, na prática e no treino.
3. **Given** recarrego a página, **Then** as preferências continuam.

---

### User Story 5 - Compartilhar resultado (Priority: P3)

Na tela de resultado, botão "Compartilhar" gera um texto curto com modo, operação, dificuldade,
pontuação ou tempo, acertos e o link do site. Usa o compartilhamento nativo quando existir; senão copia
para a área de transferência e mostra "Copiado!".

**Why this priority**: Desafiar amigos gera motivação e divulgação.

**Independent Test**: Terminar uma partida → Compartilhar → texto copiado contém a pontuação.

**Acceptance Scenarios**:
1. **Given** Sprint de Multiplicação Médio com 540 pontos e 18 acertos, **Then** o texto é: `Math Sprint ⚡ Sprint · Multiplicação · Médio — 540 pontos (18 acertos). Consegue bater? <url>`
2. **Given** Desafio Diário, **Then** o texto inclui a data e o tempo total.

### Edge Cases
- Service worker indisponível (http, navegador antigo, iframe): o site funciona normalmente sem offline.
- Web Audio bloqueado até a primeira interação: sons só começam após um gesto do usuário; nunca geram erro.
- `navigator.vibrate` inexistente (iOS): opção de vibração fica oculta.
- Clipboard negado: mostra o texto num campo selecionável para cópia manual.
- Rota desconhecida no endereço: substitui por `#/` sem criar histórico.

## Requirements *(mandatory)*

### Functional Requirements
- **FR-001**: A rota atual DEVE estar em `location.hash`; voltar/avançar do navegador DEVEM navegar entre telas.
- **FR-002**: Sair de uma partida em andamento por qualquer caminho (voltar do navegador, ‹, Esc) DEVE pedir confirmação.
- **FR-003**: O site DEVE ter manifest com nome, ícones 192 e 512 (PNG) e maskable, `display: standalone`, cores do tema.
- **FR-004**: Um service worker DEVE pré-carregar todos os arquivos do site e servir offline.
- **FR-005**: Nova versão DEVE ser anunciada com opção de atualizar.
- **FR-006**: Workflow de CI DEVE rodar `npm test` em push e PR, e publicar no GitHub Pages somente a partir da branch padrão com testes verdes.
- **FR-007**: Configurações (som, vibração, teclado) DEVEM persistir e ser respeitadas no jogo, prática e treino.
- **FR-008**: Resultado DEVE oferecer compartilhamento com texto padronizado.
- **FR-009**: O HTML DEVE ter description, theme-color, Open Graph básico, apple-touch-icon e favicon.

### Key Entities
- **Settings**: `{ sound: boolean, vibration: boolean, keypad: 'auto'|'always'|'never' }`.

## Success Criteria *(mandatory)*
- **SC-001**: Após a primeira visita, 100% das telas abrem offline.
- **SC-002**: Lighthouse PWA: instalável; sem erros de console.
- **SC-003**: Deploy completo (push → site no ar) em menos de 5 minutos.
- **SC-004**: Voltar do navegador funciona em todas as telas.

## Assumptions
- Hospedagem: GitHub Pages do repositório público `cintra1/math` (o dono precisa ativar Pages com fonte "GitHub Actions" uma vez).
- Ranking continua local; ranking online exigiria backend e fica fora do escopo.
- Sons gerados por Web Audio (sem arquivos de áudio).
