import { POINTS, type GrammarPoint } from './grammar';
import { BATCH } from './plan';
import { indexOf, levelOf, SEEDED, type HskBook } from './words';

/**
 * The road through HSK4: the words after the first {@link SEEDED} in the learner's sheet, 20 a day (two rounds of 10),
 * with a review round before them and one grammar point after them — four parts of 15 minutes, one hour a day.
 * Days are numbered, not dated: a day is done when its words are learnt, so the road follows the learner.
 */
export const PART_MINUTES = 15;
export const DAILY_NEW = BATCH * 2;

export type RoadPartId = 'review' | 'new1' | 'new2' | 'grammar';
export interface RoadPart {
  id: RoadPartId;
  title: string;
  detail: string;
  to: string;
  /** word ids that must be learnt for the part to count as done (none for review and grammar) */
  words: string[];
}
export interface RoadDay {
  n: number;
  /** HSK4 word positions, 1-based, both included */
  from: number;
  to: number;
  point: GrammarPoint;
  parts: RoadPart[];
}

const idOf = (pos: number) => `h4-${String(pos).padStart(4, '0')}`;

export function hsk4Road(book: HskBook): RoadDay[] {
  const total = book.count[4];
  const days: RoadDay[] = [];
  for (let from = SEEDED + 1, n = 1; from <= total; from += DAILY_NEW, n += 1) {
    const to = Math.min(total, from + DAILY_NEW - 1);
    const mid = Math.min(to, from + BATCH - 1);
    const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => idOf(a + i));
    const show = (ids: string[]) => ids.map((id) => book.byId.get(id)?.hz ?? '').join('、');
    const point = POINTS[(n - 1) % POINTS.length]!;
    const first = range(from, mid);
    const second = range(mid + 1, to);
    days.push({
      n,
      from,
      to,
      point,
      parts: [
        { id: 'review', title: 'Ôn từ đến hạn', detail: `1 lượt ${BATCH} từ: chọn nghĩa → điền chữ vào câu → dịch sang từ`, to: '/zh/on-tap', words: [] },
        { id: 'new1', title: `Từ mới ${from}–${mid}`, detail: show(first), to: '/zh/on-tap', words: first },
        ...(second.length ? [{ id: 'new2' as const, title: `Từ mới ${mid + 1}–${to}`, detail: show(second), to: '/zh/on-tap', words: second }] : []),
        { id: 'grammar', title: `Ngữ pháp: ${point.title}`, detail: point.pattern, to: '/zh/ngu-phap', words: [] },
      ],
    });
  }
  return days;
}

/** Whether every word of a part has been started. */
export const partDone = (p: RoadPart, started: Set<string>) => p.words.length > 0 && p.words.every((id) => started.has(id));
/** A day counts as done when all of its words are started. */
export const dayDone = (d: RoadDay, started: Set<string>) => d.parts.filter((p) => p.words.length).every((p) => partDone(p, started));
export const hsk4Started = (started: Set<string>) => [...started].filter((id) => levelOf(id) === 4 && indexOf(id) > SEEDED).length;
