-- MoSim Leaderboard schema
-- Run this in Supabase SQL Editor

create extension if not exists pgcrypto;

create table if not exists public.leaderboard_entries (
  id uuid primary key default gen_random_uuid(),
  mode text not null,
  team text not null,
  score integer not null check (score >= 0),
  image_url text,
  caption text,
  notes text,
  tag text,
  submitted_by text not null,
  discord_username text,
  discord_user_id text,
  discord_avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.site_logs (
  id uuid primary key default gen_random_uuid(),
  actor text not null,
  action text not null,
  detail text,
  mode text,
  created_at timestamptz not null default now()
);

create index if not exists leaderboard_entries_score_created_idx
  on public.leaderboard_entries (score desc, created_at desc);

create index if not exists site_logs_created_idx
  on public.site_logs (created_at desc);

alter table public.leaderboard_entries enable row level security;
alter table public.site_logs enable row level security;

-- Public read access
drop policy if exists "leaderboard_entries_select_all" on public.leaderboard_entries;
create policy "leaderboard_entries_select_all"
  on public.leaderboard_entries
  for select
  to anon, authenticated
  using (true);

drop policy if exists "site_logs_select_all" on public.site_logs;
create policy "site_logs_select_all"
  on public.site_logs
  for select
  to anon, authenticated
  using (true);

-- Public insert access (for browser submissions)
drop policy if exists "leaderboard_entries_insert_all" on public.leaderboard_entries;
create policy "leaderboard_entries_insert_all"
  on public.leaderboard_entries
  for insert
  to anon, authenticated
  with check (true);

drop policy if exists "site_logs_insert_all" on public.site_logs;
create policy "site_logs_insert_all"
  on public.site_logs
  for insert
  to anon, authenticated
  with check (true);

-- Storage bucket (optional for image upload)
insert into storage.buckets (id, name, public)
select 'score-images', 'score-images', true
where not exists (
  select 1 from storage.buckets where id = 'score-images'
);

drop policy if exists "score_images_public_read" on storage.objects;
create policy "score_images_public_read"
  on storage.objects
  for select
  to public
  using (bucket_id = 'score-images');

drop policy if exists "score_images_insert" on storage.objects;
create policy "score_images_insert"
  on storage.objects
  for insert
  to anon, authenticated
  with check (bucket_id = 'score-images');
