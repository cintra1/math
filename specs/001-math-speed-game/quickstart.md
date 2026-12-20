# Quickstart: Math Sprint

## Rodar

```bash
python3 -m http.server 8000     # ou qualquer servidor estático
# abrir http://localhost:8000
```

(ES Modules não carregam via `file://`; use um servidor.)

## Testar

```bash
npm test        # node --test tests/
```

## Validação manual (cenários da spec)

1. **US1** — Início → Jogar → Sprint / Multiplicação / Médio → Começar. Digite respostas: acertos avançam sem Enter. Após 60 s, tela de resultado.
2. **US2** — No resultado, salve o nome; abra Ranking com o mesmo filtro e veja a entrada. Recarregue: continua lá.
3. **US3** — Sobrevivência: erre 3 vezes → fim. Contra-Relógio: 20 questões → tempo total com penalidades. V/F: use ← / →. Número Oculto: `? × 7 = 63`. Desafio Diário duas vezes → mesmas questões.
4. **US4** — Aprender → "Multiplicar por 11" → Praticar; use "Dica"; termine e veja estrelas na lista.
5. **US5** — Treino → Multiplicação → erre uma questão → veja passos.
6. **US6** — Estatísticas mostra precisão por operação e sugere lição.
