-- Korean site (/ko): spaced review of Hangul letters and first words (src/lib/ko/hangul.ts).
-- Same columns as hsk_cards so the same scheduler is used.
create table public.ko_cards (
  user_id          uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  word_id          text not null check (word_id ~ '^ko-[a-z]+$'),
  status           text not null default 'learning' check (status in ('new', 'learning', 'reviewing', 'mastered')),
  interval_days    numeric(8, 2) not null default 0 check (interval_days >= 0),
  ease_factor      numeric(4, 2) not null default 2.5 check (ease_factor between 1.3 and 5),
  repetitions      int not null default 0 check (repetitions >= 0),
  lapses           int not null default 0 check (lapses >= 0),
  due_at           timestamptz not null default now(),
  learned_on       date not null,
  source           text not null default 'learn' check (source in ('learn', 'seed')),
  last_reviewed_at timestamptz,
  created_at       timestamptz not null default now(),
  primary key (user_id, word_id)
);
create index ko_cards_due_idx on public.ko_cards (user_id, due_at);

alter table public.ko_cards enable row level security;
create policy ko_cards_select on public.ko_cards for select to authenticated using (user_id = auth.uid());
create policy ko_cards_insert on public.ko_cards for insert to authenticated with check (user_id = auth.uid());
create policy ko_cards_update on public.ko_cards for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy ko_cards_delete on public.ko_cards for delete to authenticated using (user_id = auth.uid());
grant select, insert, update, delete on public.ko_cards to authenticated;
