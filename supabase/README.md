# Fibo na nuvem (Supabase)

Ranking global e progresso salvos na nuvem. Sem configuração o app funciona igual, só neste aparelho.

## Ativar (uns 3 minutos)

1. Crie um projeto grátis em supabase.com.
2. **Authentication > Sign In / Providers**: ative **Allow anonymous sign-ins**.
3. **SQL Editor**: cole o conteúdo de `schema.sql` e execute.
4. **Project Settings > API**: copie a *Project URL* e a chave *anon public*.
5. Preencha `src/core/cloud-config.js` com os dois valores e faça o push. O deploy publica sozinho.

A chave `anon` é pública por desenho. Quem protege os dados é o RLS do `schema.sql`:
cada jogador só lê e altera o que é seu, e o ranking é de leitura pública.
**Nunca** coloque a chave `service_role` no repositório.

## Como funciona

- Cada aparelho entra com uma conta anônima (sem cadastro). O localStorage continua sendo o cache rápido e offline.
- `players`: nome, configurações, estrelas, estatísticas e recordes pessoais (um JSON por jogador).
- `scores`: o melhor resultado de cada jogador em cada placar. `submit_score` mantém só o melhor e devolve a posição global.
- Sem internet, os envios ficam numa fila e sobem quando a conexão volta.
- Na primeira abertura com a nuvem ligada, o que já existia no aparelho é enviado.
- "Apagar todos os dados" nas configurações também apaga os dados da nuvem.
- Limite conhecido: a conta anônima vive neste navegador. Limpar os dados do site perde o acesso ao progresso na nuvem (login por e-mail para trocar de aparelho é o próximo passo).
