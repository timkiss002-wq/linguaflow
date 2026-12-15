-- Progress that the app keeps in the browser (chapters passed, roadmap ticks, grammar results…) is copied here,
-- one row per key, so it follows the learner to another device or browser. value = the same JSON the browser holds.
create table public.progress_sync (
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  key        text not null check (char_length(key) between 1 and 80),
  value      jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

alter table public.progress_sync enable row level security;
create policy progress_sync_select on public.progress_sync for select to authenticated using (user_id = auth.uid());
create policy progress_sync_insert on public.progress_sync for insert to authenticated with check (user_id = auth.uid());
create policy progress_sync_update on public.progress_sync for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy progress_sync_delete on public.progress_sync for delete to authenticated using (user_id = auth.uid());
grant select, insert, update, delete on public.progress_sync to authenticated;
