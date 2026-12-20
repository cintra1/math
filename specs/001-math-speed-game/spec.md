# Feature Specification: Math Sprint — Jogo de Raciocínio Matemático Rápido

**Feature Branch**: `001-math-speed-game`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "faca um jogo de matematica para treinar raciocínio logico rapido. vao ter varios modos de jogo e focados em desenvolver pensamento rapido para varios tipos de operação, como log, mult, raiz, e os basicos de soma sub. fora os modos para bater recorde com ranking faca modos educativos para treinar as tecnicas de resolução."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Partida rápida contra o relógio (Priority: P1)

O jogador escolhe uma operação (soma, subtração, multiplicação, divisão, potências/raízes,
logaritmos ou misto) e uma dificuldade (fácil, médio, difícil) e joga o modo **Sprint**:
60 segundos para responder o máximo de questões. Digita a resposta no teclado (físico ou na
tela); ao acertar, a próxima questão aparece imediatamente. Ao fim, vê pontuação, acertos,
erros, tempo médio por questão e a resposta correta das questões erradas.

**Why this priority**: É o núcleo do produto — treino de velocidade. Sozinho já entrega valor.

**Independent Test**: Abrir o jogo, escolher "Multiplicação / Médio / Sprint", jogar 60 s e ver a tela de resultado com pontuação coerente com os acertos.

**Acceptance Scenarios**:

1. **Given** a tela inicial, **When** o jogador inicia Sprint de Soma Fácil, **Then** um cronômetro de 60 s começa e a primeira questão é exibida.
2. **Given** uma questão `7 × 8`, **When** o jogador digita `56`, **Then** a resposta é aceita sem pressionar Enter, a pontuação aumenta e nova questão aparece.
3. **Given** uma questão, **When** o jogador digita uma resposta errada e pressiona Enter, **Then** o erro é sinalizado, a sequência (combo) zera e a mesma questão continua (ou é pulada, conforme modo).
4. **Given** o tempo chega a 0, **Then** a partida termina e a tela de resultado é exibida.

---

### User Story 2 - Ranking e recordes (Priority: P1)

Ao fim de qualquer modo competitivo, se a pontuação estiver entre as 10 melhores daquela
combinação (modo + operação + dificuldade), o jogador digita seu nome (lembrado entre
partidas) e entra no ranking. Uma tela de **Ranking** permite filtrar por modo, operação e
dificuldade. Novo recorde pessoal é destacado.

**Why this priority**: "Bater recorde com ranking" foi pedido explicitamente; é o motor de motivação.

**Independent Test**: Jogar duas partidas com pontuações diferentes e verificar que o ranking ordena corretamente e persiste após recarregar a página.

**Acceptance Scenarios**:

1. **Given** um ranking vazio, **When** termino uma partida com pontuação > 0, **Then** sou convidado a registrar meu nome e apareço na posição 1.
2. **Given** um ranking com 10 entradas, **When** minha pontuação é menor que a 10ª, **Then** não sou convidado a registrar.
3. **Given** que registrei pontuações, **When** recarrego a página, **Then** o ranking continua lá.
4. **Given** o modo Contra-Relógio (menor tempo vence), **Then** o ranking ordena por tempo crescente.

---

### User Story 3 - Modos de jogo variados (Priority: P2)

Além do Sprint, o jogador pode escolher:

- **Sobrevivência**: 3 vidas; cada questão tem tempo limite que diminui a cada 5 acertos; errar ou estourar o tempo perde uma vida. Pontuação = acertos ponderados.
- **Contra-Relógio**: resolver 20 questões o mais rápido possível; cada erro adiciona 5 s de penalidade. Ranking por menor tempo.
- **Verdadeiro ou Falso**: 60 s; uma igualdade é exibida (ex.: `17 × 6 = 112`) e o jogador decide V/F (teclas ←/→ ou F/J ou botões). Treina estimativa e verificação rápida. Erro custa pontos.
- **Número Oculto**: 60 s; questões com operando faltando (ex.: `? × 7 = 63`, `log₂ ? = 5`). Treina raciocínio inverso.
- **Desafio Diário**: 15 questões mistas, iguais para todos no mesmo dia (semente pela data), ranking por pontuação/tempo do dia.

**Why this priority**: Variedade mantém engajamento e treina formas diferentes de raciocínio, mas depende do núcleo (US1/US2).

**Independent Test**: Jogar cada modo e verificar regras de término e pontuação específicas.

**Acceptance Scenarios**:

1. **Given** Sobrevivência, **When** erro 3 vezes, **Then** a partida termina.
2. **Given** Contra-Relógio, **When** respondo a 20ª questão, **Then** a partida termina e o tempo final inclui penalidades.
3. **Given** Verdadeiro ou Falso, **When** a igualdade exibida é falsa e escolho "Falso", **Then** ganho pontos.
4. **Given** Desafio Diário em 2026-12-20, **When** jogo duas vezes, **Then** as questões são idênticas.

---

### User Story 4 - Aprender técnicas de cálculo mental (Priority: P2)

Uma área **Aprender** lista técnicas agrupadas por operação. Cada lição tem: explicação curta,
2–3 exemplos resolvidos passo a passo e uma **prática guiada** de 10 questões geradas
especificamente para a técnica, com botão "Dica" que mostra a decomposição passo a passo
da questão atual. Ao concluir, a lição recebe 1–3 estrelas conforme precisão; o progresso é salvo.

Técnicas mínimas:
- Soma: esquerda para direita; arredondar e compensar.
- Subtração: complemento para 100/1000; arredondar o subtraendo.
- Multiplicação: ×11 (dois dígitos); ×5 (×10 ÷ 2); quadrado de números terminados em 5; dobrar e dividir pela metade; perto de 100 (base 100); distributiva/decomposição.
- Divisão: ÷5 (×2 ÷ 10); critérios de divisibilidade.
- Potências e raízes: quadrados perfeitos e raiz quadrada exata pela terminação; estimativa de raiz não exata; raiz cúbica de cubos perfeitos.
- Logaritmos: logaritmo como expoente; propriedades (produto, quociente, potência); estimar log₁₀ contando dígitos.

**Why this priority**: Pedido explícito ("modos educativos para treinar as técnicas de resolução"); transforma o jogo em ferramenta de aprendizagem.

**Independent Test**: Abrir a lição "×11", ler exemplos, fazer a prática pedindo dica numa questão e concluir com estrelas registradas.

**Acceptance Scenarios**:

1. **Given** a lição "Quadrado de números terminados em 5", **When** abro a prática, **Then** todas as questões são do tipo `n5²`.
2. **Given** uma questão da prática, **When** clico em "Dica", **Then** vejo os passos aplicados a essa questão específica.
3. **Given** que terminei com 9/10 acertos, **Then** a lição mostra 3 estrelas na lista.

---

### User Story 5 - Treino livre com solução explicada (Priority: P3)

Modo **Treino** sem cronômetro e sem ranking: o jogador escolhe operação e dificuldade;
após cada resposta (certa ou errada) vê a solução passo a passo usando a técnica mais
adequada. Pode encerrar quando quiser e vê um resumo.

**Why this priority**: Complementa o aprendizado, porém reutiliza peças já existentes.

**Independent Test**: Jogar 5 questões de Treino, errar uma, e verificar que a solução explicada aparece.

**Acceptance Scenarios**:

1. **Given** Treino de Multiplicação, **When** erro `25 × 24`, **Then** vejo a resposta 600 e passos (ex.: dobrar e dividir pela metade).

---

### User Story 6 - Estatísticas de desempenho (Priority: P3)

Uma tela **Estatísticas** mostra, por operação: total respondido, precisão (%) e tempo médio,
destacando a operação mais fraca e sugerindo a lição correspondente.

**Why this priority**: Direciona o treino, mas não é essencial para jogar.

**Independent Test**: Jogar partidas de duas operações e ver precisão e tempo médio coerentes.

**Acceptance Scenarios**:

1. **Given** que errei muito em logaritmos, **Then** a tela sugere uma lição de logaritmos.

---

### Edge Cases

- Resposta com sinal negativo (subtração no difícil pode gerar negativos): a entrada aceita `-`.
- Divisão: sempre exata (resultado inteiro).
- Raízes e logaritmos nos modos competitivos: sempre resultado inteiro exato.
- Lição de estimativa de raiz: resposta com 1 casa decimal e tolerância ±0,1; aceitar vírgula ou ponto.
- Zeros à esquerda ou espaços na entrada são ignorados.
- Mudar de aba/minimizar durante partida: o cronômetro continua (é baseado em tempo real); Esc pausa somente no modo Treino e Aprender.
- `localStorage` indisponível (modo privado): o jogo funciona, mas avisa que recordes não serão salvos.
- Questões repetidas consecutivas devem ser evitadas.
- Nome do jogador vazio: usar "Jogador"; limitar a 16 caracteres.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE oferecer as operações: soma, subtração, multiplicação, divisão, potências/raízes, logaritmos e misto.
- **FR-002**: O sistema DEVE oferecer 3 dificuldades por operação com faixas numéricas definidas no plano.
- **FR-003**: O sistema DEVE oferecer os modos competitivos Sprint, Sobrevivência, Contra-Relógio, Verdadeiro ou Falso, Número Oculto e Desafio Diário.
- **FR-004**: Nos modos de resposta numérica, uma resposta correta DEVE ser aceita automaticamente ao ser digitada; Enter confirma respostas erradas.
- **FR-005**: O sistema DEVE oferecer teclado numérico na tela (com `-`, `,`, apagar, confirmar) além do teclado físico.
- **FR-006**: A pontuação DEVE recompensar dificuldade e sequência de acertos (combo), conforme o plano.
- **FR-007**: O sistema DEVE manter ranking top-10 local por (modo, operação, dificuldade) com nome, valor e data.
- **FR-008**: O sistema DEVE manter recorde pessoal por combinação e destacar quando batido.
- **FR-009**: O sistema DEVE oferecer área Aprender com as técnicas listadas na US4, cada uma com explicação, exemplos e prática guiada com dica passo a passo.
- **FR-010**: O sistema DEVE registrar estrelas (0–3) por lição.
- **FR-011**: O sistema DEVE oferecer modo Treino sem tempo com solução passo a passo após cada resposta.
- **FR-012**: O sistema DEVE registrar estatísticas por operação (respondidas, acertos, tempo total).
- **FR-013**: O Desafio Diário DEVE gerar as mesmas questões para a mesma data.
- **FR-014**: Toda questão gerada DEVE ter exatamente uma resposta correta verificável.
- **FR-015**: Ao fim de cada partida, o sistema DEVE listar as questões erradas com a resposta correta.

### Key Entities

- **Question**: enunciado, operação, formato (direto, oculto, V/F), resposta correta, tolerância, passos de solução opcionais.
- **GameMode**: regras de duração, término, pontuação e ordenação do ranking.
- **Session/Result**: modo, operação, dificuldade, pontuação, acertos, erros, tempo, questões erradas.
- **LeaderboardEntry**: nome, valor (pontos ou ms), data, acertos.
- **Lesson**: id, operação, título, explicação, exemplos, gerador de prática.
- **Progress**: estrelas por lição, estatísticas por operação, nome do jogador.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um novo jogador inicia sua primeira partida em menos de 10 segundos após abrir o jogo (≤ 3 cliques).
- **SC-002**: A próxima questão aparece em menos de 50 ms após um acerto.
- **SC-003**: 100% das questões geradas em testes automatizados (≥ 1000 por gerador/dificuldade) têm resposta correta verificada.
- **SC-004**: Ranking e progresso persistem após recarregar a página em 100% dos casos com armazenamento disponível.
- **SC-005**: Todas as 18 técnicas da US4 têm explicação, ≥ 2 exemplos e prática guiada com dica.
- **SC-006**: A interface é utilizável em tela de 360 px sem rolagem horizontal.

## Assumptions

- Ranking é local ao dispositivo (sem servidor); um ranking online está fora do escopo da v1.
- Público: estudantes e adultos que querem agilidade mental; interface em pt-BR.
- Respostas numéricas são inteiras, exceto na lição de estimativa de raiz (1 casa decimal).
- Logaritmos usam bases 2, 3, 5 e 10 com resultados inteiros nos modos competitivos.
- Sem contas de usuário; o nome é apenas um rótulo para o ranking.
