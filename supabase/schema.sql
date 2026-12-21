-- Fibo na nuvem (Supabase). Cole tudo no SQL Editor e execute uma vez.
-- Antes: Authentication > Sign In / Providers > ative "Allow anonymous sign-ins".

-- Progresso de cada jogador (configurações, estrelas, estatísticas, recordes pessoais).
create table if not exists public.players (
  id         uuid primary key references auth.users (id) on delete cascade,
  name       text not null default '' check (char_length(name) <= 16),
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Ranking global: uma linha por jogador em cada placar (guarda só o melhor resultado).
create table if not exists public.scores (
  player_id  uuid not null references auth.users (id) on delete cascade default auth.uid(),
  board      text not null check (char_length(board) between 1 and 64),
  rank_by    text not null check (rank_by in ('score', 'time')),
  name       text not null check (char_length(name) between 1 and 16),
  value      numeric not null check (value >= 0 and value < 100000000),
  correct    int not null default 0 check (correct >= 0 and correct < 100000),
  updated_at timestamptz not null default now(),
  primary key (player_id, board)
);
create index if not exists scores_board_value_idx on public.scores (board, value);

alter table public.players enable row level security;
alter table public.scores  enable row level security;

drop policy if exists "players: dono lê"      on public.players;
drop policy if exists "players: dono grava"   on public.players;
drop policy if exists "players: dono altera"  on public.players;
drop policy if exists "players: dono apaga"   on public.players;
create policy "players: dono lê"     on public.players for select to authenticated using (id = auth.uid());
create policy "players: dono grava"  on public.players for insert to authenticated with check (id = auth.uid());
create policy "players: dono altera" on public.players for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "players: dono apaga"  on public.players for delete to authenticated using (id = auth.uid());

drop policy if exists "scores: todos leem"    on public.scores;
drop policy if exists "scores: dono grava"    on public.scores;
drop policy if exists "scores: dono altera"   on public.scores;
drop policy if exists "scores: dono apaga"    on public.scores;
create policy "scores: todos leem"   on public.scores for select to anon, authenticated using (true);
create policy "scores: dono grava"   on public.scores for insert to authenticated with check (player_id = auth.uid());
create policy "scores: dono altera"  on public.scores for update to authenticated using (player_id = auth.uid()) with check (player_id = auth.uid());
create policy "scores: dono apaga"   on public.scores for delete to authenticated using (player_id = auth.uid());

-- Envia um resultado: mantém só o melhor de cada jogador e devolve a posição (1 = primeiro lugar).
create or replace function public.submit_score(
  p_board text, p_rank_by text, p_name text, p_value numeric, p_correct int
) returns int
language plpgsql
security invoker
as $$
declare
  mine numeric;
begin
  insert into public.scores as s (player_id, board, rank_by, name, value, correct, updated_at)
  values (auth.uid(), p_board, p_rank_by, left(trim(p_name), 16), p_value, p_correct, now())
  on conflict (player_id, board) do update
    set name = excluded.name,
        value = case when (s.rank_by = 'time' and excluded.value < s.value)
                       or (s.rank_by <> 'time' and excluded.value > s.value) then excluded.value else s.value end,
        correct = case when (s.rank_by = 'time' and excluded.value < s.value)
                         or (s.rank_by <> 'time' and excluded.value > s.value) then excluded.correct else s.correct end,
        updated_at = now();

  select value into mine from public.scores where player_id = auth.uid() and board = p_board;

  return 1 + (
    select count(*) from public.scores
    where board = p_board
      and ((p_rank_by = 'time' and value < mine) or (p_rank_by <> 'time' and value > mine))
  );
end;
$$;

grant execute on function public.submit_score(text, text, text, numeric, int) to authenticated;
