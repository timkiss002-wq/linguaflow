-- Chinese site (/zh): spaced review of the learner's own HSK4–6 word list (content/zh/hsk*.json).
-- One row per word the learner has started; the word itself lives in the app bundle, only progress is stored here.

create table public.hsk_cards (
  user_id          uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  -- h4-0001 … h6-2513: level + position in the learner's sheet
  word_id          text not null check (word_id ~ '^h[4-6]-[0-9]{4}$'),
  status           text not null default 'learning' check (status in ('new', 'learning', 'reviewing', 'mastered')),
  interval_days    numeric(8, 2) not null default 0 check (interval_days >= 0),
  ease_factor      numeric(4, 2) not null default 2.5 check (ease_factor between 1.3 and 5),
  repetitions      int not null default 0 check (repetitions >= 0),
  -- times the word came back as "again" (for the hardest-words list)
  lapses           int not null default 0 check (lapses >= 0),
  due_at           timestamptz not null default now(),
  -- learner's local day the word was started; 'seed' = the first 200 HSK4 words already studied before the site existed
  learned_on       date not null,
  source           text not null default 'learn' check (source in ('learn', 'seed')),
  last_reviewed_at timestamptz,
  created_at       timestamptz not null default now(),
  primary key (user_id, word_id)
);
create index hsk_cards_due_idx on public.hsk_cards (user_id, due_at);

alter table public.hsk_cards enable row level security;
create policy hsk_cards_select on public.hsk_cards for select to authenticated using (user_id = auth.uid());
create policy hsk_cards_insert on public.hsk_cards for insert to authenticated with check (user_id = auth.uid());
create policy hsk_cards_update on public.hsk_cards for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy hsk_cards_delete on public.hsk_cards for delete to authenticated using (user_id = auth.uid());
grant select, insert, update, delete on public.hsk_cards to authenticated;

create table public.hsk_settings (
  user_id    uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  -- new words a day (default 20)
  daily_new  int not null default 20 check (daily_new between 5 and 100),
  -- "unlock 20 more": extra new words allowed on bonus_day only
  bonus_day  date,
  bonus      int not null default 0 check (bonus between 0 and 2000),
  updated_at timestamptz not null default now()
);

alter table public.hsk_settings enable row level security;
create policy hsk_settings_select on public.hsk_settings for select to authenticated using (user_id = auth.uid());
create policy hsk_settings_insert on public.hsk_settings for insert to authenticated with check (user_id = auth.uid());
create policy hsk_settings_update on public.hsk_settings for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update on public.hsk_settings to authenticated;

-- HSKK speaking practice without a microphone: the learner types notes for 7 minutes on a prompt
-- (content/zh/hskk.json). Only saved, never graded.
create table public.hskk_answers (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  prompt_id     text not null check (prompt_id ~ '^hskk-[4-6]-[0-9]{2}$'),
  content       text not null check (char_length(content) <= 5000),
  -- seconds actually used of the 7-minute typing time (finished early → less)
  write_seconds int not null check (write_seconds between 0 and 600),
  created_at    timestamptz not null default now()
);
create index hskk_answers_user_idx on public.hskk_answers (user_id, created_at desc);

alter table public.hskk_answers enable row level security;
create policy hskk_answers_select on public.hskk_answers for select to authenticated using (user_id = auth.uid());
create policy hskk_answers_insert on public.hskk_answers for insert to authenticated with check (user_id = auth.uid());
create policy hskk_answers_delete on public.hskk_answers for delete to authenticated using (user_id = auth.uid());
grant select, insert, delete on public.hskk_answers to authenticated;
