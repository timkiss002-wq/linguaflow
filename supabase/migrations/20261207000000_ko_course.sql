-- Korean beginner course 1 (content/ko/course1.json): lesson words join the spaced review in ko_cards
-- (ids like ko-l03-12), and each lesson has three parts whose results are kept here.
alter table public.ko_cards drop constraint if exists ko_cards_word_id_check;
alter table public.ko_cards add constraint ko_cards_word_id_check check (word_id ~ '^ko-[a-z0-9-]+$');

create table public.ko_lesson_parts (
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  lesson     int not null check (lesson between 1 and 200),
  part       text not null check (part in ('words', 'grammar', 'talk')),
  score      int not null default 0 check (score >= 0),
  total      int not null default 0 check (total >= 0),
  done_at    timestamptz not null default now(),
  primary key (user_id, lesson, part)
);

alter table public.ko_lesson_parts enable row level security;
create policy ko_lesson_parts_select on public.ko_lesson_parts for select to authenticated using (user_id = auth.uid());
create policy ko_lesson_parts_insert on public.ko_lesson_parts for insert to authenticated with check (user_id = auth.uid());
create policy ko_lesson_parts_update on public.ko_lesson_parts for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy ko_lesson_parts_delete on public.ko_lesson_parts for delete to authenticated using (user_id = auth.uid());
grant select, insert, update, delete on public.ko_lesson_parts to authenticated;
