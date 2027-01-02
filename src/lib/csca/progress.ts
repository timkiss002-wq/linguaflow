import type { HskCard } from '@/lib/hsk/plan';

/**
 * Progress of Luyện thi CSCA. It is a store of its own (browser + progress_sync): CSCA words never go into the `vocabulary`
 * table, so Sổ từ, Ôn tập and the daily goal of the HSK road do not see them.
 */
export const CSCA_KEY = 'csca:v1';
export type Subject = 'zh' | 'toan';
export interface CscaResult {
  score: number;
  total: number;
  at: string;
}
export interface CscaProgress {
  /** spaced review by word id, "zh:选项" */
  cards: Record<string, HskCard & { at: string }>;
  /** best result of a part "zh:3:w1" or of the test "zh:test" */
  parts: Record<string, CscaResult>;
  /** questions answered wrong, open until right at the first try */
  fixes: Record<string, { open: boolean; at: string }>;
}
const EMPTY: CscaProgress = { cards: {}, parts: {}, fixes: {} };

export function parseCsca(raw: string | null): CscaProgress {
  try {
    const p = raw ? (JSON.parse(raw) as Partial<CscaProgress>) : null;
    return p && typeof p === 'object' ? { cards: p.cards ?? {}, parts: p.parts ?? {}, fixes: p.fixes ?? {} } : EMPTY;
  } catch {
    return EMPTY;
  }
}

export const partKey = (s: Subject, stage: number, part: string) => `${s}:${stage}:${part}`;
export const testKey = (s: Subject) => `${s}:test`;
export const dueCsca = (p: CscaProgress, now = Date.now()) =>
  Object.values(p.cards)
    .filter((c) => Date.parse(c.due_at) <= now)
    .sort((a, b) => a.due_at.localeCompare(b.due_at));
export const openFixes = (p: CscaProgress) =>
  Object.entries(p.fixes)
    .filter(([, f]) => f.open)
    .sort((a, b) => a[1].at.localeCompare(b[1].at))
    .map(([id]) => id);

export const withCards = (p: CscaProgress, cards: HskCard[], at: string): CscaProgress => ({ ...p, cards: { ...p.cards, ...Object.fromEntries(cards.map((c) => [c.word_id, { ...c, at }])) } });
export function withPart(p: CscaProgress, key: string, r: CscaResult): CscaProgress {
  const old = p.parts[key];
  return { ...p, parts: { ...p.parts, [key]: old && old.score / old.total > r.score / r.total ? { ...old, at: r.at } : r } };
}
/** `first`: question id → right at the first try. A miss opens the question, a right answer closes it. */
export function withAnswers(p: CscaProgress, first: Record<string, boolean>, at: string): CscaProgress {
  const fixes = { ...p.fixes };
  for (const [id, ok] of Object.entries(first)) if (!ok || fixes[id]?.open) fixes[id] = { open: !ok, at };
  return { ...p, fixes };
}
