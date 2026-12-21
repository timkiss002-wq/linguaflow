-- TOPIK I course: a fourth part of each session ("review"), and sessions stored as lesson 101–160
-- so they stay apart from the earlier 30-lesson course (lessons 1–30).
alter table public.ko_lesson_parts drop constraint if exists ko_lesson_parts_part_check;
alter table public.ko_lesson_parts add constraint ko_lesson_parts_part_check check (part in ('words', 'grammar', 'talk', 'review'));
