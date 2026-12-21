// Projeto Supabase do Fibo. A chave "anon" é pública por desenho (quem protege os dados é o RLS
// de supabase/schema.sql), por isso pode ficar no código. Vazio = tudo continua só neste aparelho.
export const CLOUD = Object.freeze({
  url: '',     // https://SEU-PROJETO.supabase.co
  anonKey: '', // Project Settings > API > anon public
});
