-- Chinese word list "Luyện gõ từ", like the English notebook: a typing level 0–4 per word (four dots), the run of
-- right answers, and when the word was last typed. Kept on the word's row of the list (hsk_review_inputs);
-- a word only practised by typing has an empty "Ôn từ vựng" cell.
alter table public.hsk_review_inputs
  alter column input set default '',
  alter column correct set default false,
  add column typing_level  smallint not null default 0 check (typing_level between 0 and 4),
  add column typing_streak int not null default 0 check (typing_streak >= 0),
  add column last_typed_at timestamptz;
