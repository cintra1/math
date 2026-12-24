# Fibo na nuvem (Firebase)

Ranking global e progresso salvos na nuvem. Sem configuração o app funciona igual, só neste aparelho.
O plano grátis (Spark) não pede cartão.

## Ativar (uns 5 minutos)

1. Em console.firebase.google.com, **crie um projeto** (o Google Analytics pode ficar desligado).
2. **Authentication > Começar > Método de login**: ative **Anônimo**.
3. **Firestore Database > Criar banco de dados**: banco `(default)`, modo de produção, região
   `southamerica-east1` (São Paulo). A região não pode ser trocada depois.
4. **Firestore Database > Regras**: substitua tudo pelo conteúdo de `firestore.rules` e clique em **Publicar**.
5. **Configurações do projeto > Seus apps > ícone `</>` (Web)**: registre o app e copie `apiKey` e `projectId`.
6. Preencha `src/core/cloud-config.js` com os dois valores e faça o push. O deploy publica sozinho.

A `apiKey` é pública por desenho. Quem protege os dados são as regras. **Nunca** coloque no repositório
a chave de uma conta de serviço (o arquivo JSON de "Contas de serviço").

## Como funciona

- Cada aparelho entra com uma conta anônima (sem cadastro). O localStorage continua sendo o cache rápido e offline.
- `players/{uid}`: nome, configurações, estrelas, estatísticas e recordes pessoais.
- `boards/{placar}/entries/{uid}`: o melhor resultado de cada jogador em cada placar (no id do placar, `:` vira `_`).
- Sem internet, os envios ficam numa fila e sobem quando a conexão volta.
- Na primeira abertura com a nuvem ligada, o que já existia no aparelho é enviado.
- "Apagar todos os dados" nas configurações também apaga o progresso e o ranking na nuvem.
- Limite conhecido: a conta anônima vive neste navegador. Limpar os dados do site perde o acesso ao progresso
  na nuvem (login por e-mail para trocar de aparelho é o próximo passo).
- Os resultados são calculados no aparelho: as regras barram formatos inválidos, mas não um placar forjado.
