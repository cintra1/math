# Fibo 🐇

Jogo web para treinar **raciocínio matemático rápido**: soma, subtração, multiplicação, divisão,
potências/raízes e logaritmos — com modos para bater recorde (ranking) e modos educativos que
ensinam técnicas de cálculo mental.

Feito com spec-driven development ([GitHub Spec Kit](https://github.com/github/spec-kit)):
veja `specs/001-math-speed-game/` (spec, plano, contratos e tarefas) e `.specify/memory/constitution.md`.

## Como rodar

```bash
python3 -m http.server 8000   # qualquer servidor estático serve
# abra http://localhost:8000
```

Sem dependências e sem build: HTML + CSS + JavaScript (ES Modules). Funciona offline;
recordes e progresso ficam no `localStorage` do navegador e são copiados para a nuvem quando há internet
(ranking global, ver `firebase/README.md`).

## Testes

```bash
npm test   # node --test (Node ≥ 20)
```

## Modos competitivos (com ranking top-10 global e local)

| Modo | Regra |
|---|---|
| ⚡ Sprint | 60 s, o máximo de acertos; resposta certa é aceita sem Enter |
| ❤️ Sobrevivência | 3 vidas; o tempo por questão encolhe a cada 5 acertos |
| ⏱️ Contra-Relógio | 20 questões no menor tempo; erro = +5 s |
| ⚖️ Verdadeiro ou Falso | 60 s julgando igualdades (← / →) |
| 🕵️ Número Oculto | 60 s descobrindo o operando que falta (`? × 7 = 63`, `log₂ ? = 5`) |
| 📅 Desafio Diário | 15 questões mistas, iguais para todos no mesmo dia |

Cada modo funciona com qualquer operação (ou Misto) em 3 dificuldades. A pontuação considera
dificuldade, operação e combo de acertos seguidos (até 2×).

## Modos educativos

- **Aprender** — 18 técnicas, cada uma com explicação, exemplos resolvidos e prática guiada
  de 10 questões com dica passo a passo e estrelas:
  somar da esquerda para a direita · arredondar e compensar · complemento para 100/1000 ·
  arredondar o subtraendo · ×11 · ×5 · quadrado de números terminados em 5 · dobrar e dividir ao meio ·
  perto de 100 · distributiva · ÷5 · critérios de divisibilidade · raiz quadrada exata ·
  estimativa de raiz · raiz cúbica · log como expoente · propriedades do log · log₁₀ contando dígitos.
- **Treino** — sem relógio; após cada resposta mostra a solução pela técnica mais adequada.
- **Estatísticas** — precisão e tempo médio por operação, com sugestão de lição para o ponto fraco.

## Site

Publicado em **https://cintra1.github.io/math/** (quando o GitHub Pages estiver ativado, veja *Publicação*).

## Publicação

- Em *Settings → Pages → Source*, escolha **GitHub Actions**.
- Cada push na branch padrão roda os testes (`npm test`) e, se passarem, publica o site.
- Pull requests rodam só os testes. O service worker recebe uma versão nova (hash do commit) a cada deploy.

## Instalar no celular

O Fibo é um PWA: abra o site no navegador do celular e escolha **Adicionar à tela inicial**.
Depois de visitado uma vez, ele funciona **offline**.

## Desenvolvimento

```bash
python3 -m http.server 8000
# abra http://localhost:8000
```

- Use `http://localhost:8000` no desenvolvimento: o service worker fica desativado em `localhost`, então você sempre vê o código atual.
- Para testar o modo offline, use `http://127.0.0.1:8000` (o service worker é ativado nesse endereço).

## Configurações

Na tela **⚙️ Configurações** (link na home):

- **Efeitos sonoros**: bipes de acerto, erro e fim de partida.
- **Vibração ao errar**: aparece só em celulares que suportam vibração.
- **Teclado na tela**: *Automático* (só em telas de toque), *Sempre* ou *Nunca*.
- **Apagar todos os dados**: remove ranking, recordes, progresso e preferências deste navegador.
