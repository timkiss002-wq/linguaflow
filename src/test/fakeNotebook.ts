import type { VocabWord } from '@/features/vocabulary/api';

type Row = Record<string, unknown>;

/**
 * The three tables behind the notebook, in memory, with just the calls the app makes: deleting a word deletes its
 * history (on delete cascade), history rows need their word (foreign key), a word is unique per language.
 */
export function fakeNotebook(words: VocabWord[], history: { vocabulary_reviews?: Row[]; practice_attempts?: Row[] } = {}) {
  const tables: Record<string, Row[]> = {
    vocabulary: words.map((w) => ({ ...w })),
    vocabulary_reviews: (history.vocabulary_reviews ?? []).map((r) => ({ ...r })),
    practice_attempts: (history.practice_attempts ?? []).map((r) => ({ ...r })),
  };
  const log: { op: string; table: string; n: number }[] = [];
  let nextId = 10_000;
  const state = { tables, log, failDeleteAt: 0 };
  const key = (r: Row) => `${String(r.language)}:${String(r.term).trim().toLowerCase()}`;
  const refused = { message: 'Failed to fetch' };

  const client = {
    from(table: string) {
      const rows = () => tables[table]!;
      let picked: Row[] = [];
      const read = {
        in: (col: string, ids: string[]) => ((picked = picked.filter((r) => ids.includes(r[col] as string))), read),
        order: () => read,
        range: async (a: number, b: number) => ({ data: picked.slice(a, b + 1).map((r) => ({ ...r })), error: null }),
      };
      return {
        select: () => ((picked = rows()), read),
        delete: () => ({
          in: async (_col: string, ids: string[]) => {
            log.push({ op: 'delete', table, n: ids.length });
            if (state.failDeleteAt && log.filter((l) => l.op === 'delete').length === state.failDeleteAt) return { error: refused };
            tables.vocabulary = tables.vocabulary!.filter((r) => !ids.includes(r.id as string));
            for (const t of ['vocabulary_reviews', 'practice_attempts']) tables[t] = tables[t]!.filter((r) => !ids.includes(r.vocabulary_id as string));
            return { error: null };
          },
        }),
        upsert: (list: Row[]) => ({
          select: async () => {
            const have = new Set(rows().map(key));
            const fresh = list.filter((r) => !have.has(key(r))).map((r) => ({ ...r, id: r.id ?? `new-${nextId++}`, term_normalized: String(r.term).trim().toLowerCase() }));
            rows().push(...fresh);
            log.push({ op: 'upsert', table, n: list.length });
            return { data: fresh.map((r) => ({ id: r.id })), error: null };
          },
        }),
        insert: async (list: Row[]) => {
          log.push({ op: 'insert', table, n: list.length });
          const ids = new Set(tables.vocabulary!.map((r) => r.id));
          if (list.some((r) => !ids.has(r.vocabulary_id))) return { error: { message: 'violates foreign key constraint' } };
          if (list.some((r) => 'id' in r)) return { error: { message: 'cannot insert a non-DEFAULT value into column "id"' } };
          rows().push(...list.map((r) => ({ id: nextId++, ...r })));
          return { error: null };
        },
      };
    },
  };
  return Object.assign(state, { client });
}

let n = 0;
/** A notebook word as the database returns it, never studied unless said otherwise. */
export const notebookWord = (term: string, extra: Partial<VocabWord> = {}) =>
  ({
    id: `id-${++n}`,
    user_id: 'u1',
    term,
    term_normalized: term.toLowerCase(),
    language: 'en',
    meaning_vi: `nghĩa của ${term}`,
    reading: null,
    topic: 'Law',
    part_of_speech: 'noun',
    context_sentence: null,
    examples: [],
    notes: null,
    status: 'new',
    repetitions: 0,
    interval_days: 0,
    ease_factor: 2.5,
    lapses: 0,
    due_at: '2026-12-24T01:00:00.000Z',
    last_reviewed_at: null,
    last_typed_at: null,
    typing_level: 0,
    typing_streak: 0,
    review_input: '',
    review_correct: false,
    created_at: '2026-12-24T01:00:00.000Z',
    updated_at: '2026-12-24T01:00:00.000Z',
    lesson: null,
    ...extra,
  }) as VocabWord;

export const LEARNT = { status: 'reviewing', repetitions: 2, interval_days: 3, last_reviewed_at: '2026-12-24T03:00:00.000Z' } as const;
