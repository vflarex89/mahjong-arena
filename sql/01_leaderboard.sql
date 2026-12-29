create table if not exists public.leaderboard (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  nickname text not null check (char_length(trim(nickname)) between 2 and 24),
  level integer not null check (level between 1 and 1000),
  score integer not null check (score >= 0),
  time_seconds integer not null check (time_seconds >= 0),
  hints_used integer not null default 0 check (hints_used >= 0),
  shuffles_used integer not null default 0 check (shuffles_used >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_leaderboard_level_score
  on public.leaderboard (level, score desc, time_seconds asc);

create index if not exists idx_leaderboard_user_level
  on public.leaderboard (user_id, level);

alter table public.leaderboard enable row level security;

create policy "leaderboard_public_read"
  on public.leaderboard
  for select
  using (true);

create policy "leaderboard_insert_own"
  on public.leaderboard
  for insert
  to authenticated
  with check (auth.uid() = user_id);