-- Chinese word list, "Ôn từ vựng" column like the learner's sheet: what they typed for a word and whether it matched
-- (Check TRUE / FALSE). Any word of the list, started or not.
create table public.hsk_review_inputs (
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  word_id    text not null check (word_id ~ '^h[4-6]-[0-9]{4}$'),
  input      text not null check (char_length(input) <= 100),
  correct    boolean not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, word_id)
);

alter table public.hsk_review_inputs enable row level security;
create policy hsk_review_inputs_select on public.hsk_review_inputs for select to authenticated using (user_id = auth.uid());
create policy hsk_review_inputs_insert on public.hsk_review_inputs for insert to authenticated with check (user_id = auth.uid());
create policy hsk_review_inputs_update on public.hsk_review_inputs for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy hsk_review_inputs_delete on public.hsk_review_inputs for delete to authenticated using (user_id = auth.uid());
grant select, insert, update, delete on public.hsk_review_inputs to authenticated;
