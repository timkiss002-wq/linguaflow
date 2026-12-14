-- "Sổ từ writing": the learner's own Writing phrases, each with the full sentence it comes from.
-- phrase_en  = the collocation to learn (e.g. "substantial government funding"), phrase_vi = its meaning
-- sentence_vi / sentence_en = a whole sentence using it (the English one must contain phrase_en; it is blanked out in step 3)
-- level 0–4 = how many full rounds (listen → meaning → gap-fill) were right the first time; drives what comes back first.
create table public.writing_sentences (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  phrase_en         text not null check (char_length(phrase_en) between 1 and 200),
  phrase_vi         text not null default '' check (char_length(phrase_vi) <= 300),
  sentence_vi       text not null check (char_length(sentence_vi) between 1 and 600),
  sentence_en       text not null check (char_length(sentence_en) between 1 and 600),
  topic             text check (char_length(topic) <= 60),
  level             smallint not null default 0 check (level between 0 and 4),
  wrong_count       int not null default 0 check (wrong_count >= 0),
  last_practiced_at timestamptz,
  created_at        timestamptz not null default now()
);
create unique index writing_sentences_phrase_idx on public.writing_sentences (user_id, phrase_en);
create index writing_sentences_user_idx on public.writing_sentences (user_id, created_at desc);

alter table public.writing_sentences enable row level security;
create policy writing_sentences_select on public.writing_sentences for select to authenticated using (user_id = auth.uid());
create policy writing_sentences_insert on public.writing_sentences for insert to authenticated with check (user_id = auth.uid());
create policy writing_sentences_update on public.writing_sentences for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy writing_sentences_delete on public.writing_sentences for delete to authenticated using (user_id = auth.uid());
grant select, insert, update, delete on public.writing_sentences to authenticated;
