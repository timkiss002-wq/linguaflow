import { POINTS, type GrammarPoint } from './grammar';
import { BATCH } from './plan';
import type { HskBook, HskLevel, Lesson } from './words';

/**
 * The road to HSK6: two lessons (20 words) a day, with a review round before them and one grammar point after them — four parts
 * of 15 minutes, one hour a day. Days are numbered, not dated: a day is done when its words are learnt, so the road follows the
 * learner.
 */
export const PART_MINUTES = 15;
export const DAILY_LESSONS = 2;
export const DAILY_NEW = BATCH * DAILY_LESSONS;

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
  /** the level of its first lesson */
  level: HskLevel;
  lessons: Lesson[];
  point: GrammarPoint;
  parts: RoadPart[];
}

export function roadOf(book: HskBook): RoadDay[] {
  const days: RoadDay[] = [];
  for (let i = 0; i < book.lessons.length; i += DAILY_LESSONS) {
    const lessons = book.lessons.slice(i, i + DAILY_LESSONS);
    const n = days.length + 1;
    const point = POINTS[(n - 1) % POINTS.length]!;
    days.push({
      n,
      level: lessons[0]!.level,
      lessons,
      point,
      parts: [
        { id: 'review', title: 'Ôn từ đến hạn', detail: `1 lượt ${BATCH} từ: chọn nghĩa → đọc hiểu → dịch sang từ`, to: '/zh/on-tap', words: [] },
        ...lessons.map((l, k) => ({
          id: k ? ('new2' as const) : ('new1' as const),
          title: `Bài ${l.n}: ${l.topic}`,
          detail: l.words.map((w) => w.hz).join('、'),
          to: '/zh/on-tap',
          words: l.words.map((w) => w.id),
        })),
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
