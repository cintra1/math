# Research: Math Sprint

## D1 — Stack
- **Decision**: HTML + CSS + JavaScript ES Modules nativos, sem build; testes com `node --test` (Node ≥ 20).
- **Rationale**: Constituição IV (zero dependências). Módulos ES rodam igual no navegador e no Node, então a lógica pura é testada sem DOM.
- **Alternatives**: React/Vite (build e dependências desnecessárias para ~10 telas); TypeScript (exigiria build).

## D2 — Aleatoriedade determinística
- **Decision**: PRNG `mulberry32` com semente `uint32`; semente do Desafio Diário = FNV-1a de `"daily-YYYY-MM-DD"`.
- **Rationale**: Testes reproduzíveis e Desafio Diário idêntico para a mesma data (FR-013).
- **Alternatives**: `Math.random` (não reproduzível); `crypto` (sem semente).

## D3 — Representação de questões
- **Decision**: Geradores produzem uma **Equation** canônica `{kind, a, b?, result}`. Formatos (direto, oculto, V/F) são derivados dela em `questions.js`.
- **Rationale**: Um único gerador por operação serve a todos os modos; verificação da resposta é feita recalculando `evaluate(eq)` (Constituição III).

## D4 — Aceitação automática
- **Decision**: A cada tecla, a UI chama `checkAnswer(question, raw)`; se correto, envia `submit`. Enter envia mesmo se errado.
- **Rationale**: Padrão de jogos de velocidade (estilo "zetamac"); remove a latência do Enter.

## D5 — Ranking
- **Decision**: Top-10 local por chave `lb:<modo>:<op>:<dif>` (diário: `lb:daily:<data>`), em `localStorage` com prefixo `mathsprint:` e fallback em memória.
- **Rationale**: Sem backend (Constituição IV). Ranking online fica fora do escopo da v1.

## D6 — Explicações passo a passo
- **Decision**: Cada lição expõe `appliesTo(eq)` e `explain(eq)`. O `solver` do modo Treino escolhe a primeira lição aplicável em ordem de prioridade; fallback genérico.
- **Rationale**: Mesmo conteúdo serve à área Aprender e ao Treino, sem duplicação.

## D7 — Notação
- **Decision**: Texto Unicode: `−` (U+2212), `×`, `÷`, `√`, `∛`, sobrescritos (`2⁵`), subscritos (`log₂`). Milhares separados por espaço fino (U+202F) a partir de 10 000; decimal com vírgula.
- **Rationale**: Sem MathML/LaTeX; legível em qualquer fonte; separador por espaço evita ambiguidade ponto/vírgula.

## D8 — Paralelização da implementação
- **Decision**: Implementação dividida em ondas de agentes (Haiku) com fronteiras de arquivo disjuntas, guiadas pelos contratos em `contracts/`.
- **Rationale**: Constituição V.
