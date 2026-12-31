import data from '../../../content/daily/listening.json';
import timesJson from '../../../content/daily/listening-times.json';
import { clipName } from '@/lib/speech/clips';
import { dueIds, isWeekend, readStore, write, type Store } from './store';

export { KEY, isAnswered, listeningDone, readStore, record, wrongIds, type Store } from './store';

/**
 * Daily listening (31/12/2026): lessons written for this site the way IELTS Listening sets its questions — a form or notes in
 * Part 1 and 4, a choice, matching or a map in Part 2 and 3 — and cut into short parts like the conversations. Read the sheet,
 * hear a part, answer its question, see where the answer was and what was there to mislead. Half a lesson (five questions) a
 * day; what was answered wrong comes back the next day.
 */

export interface Line {
  who: string;
  text: string;
}
export type Question =
  | { kind: 'gap'; before: string; after: string; accept: string[] }
  | { kind: 'choice'; ask: string; options: string[]; right: number }
  /** two of five */
  | { kind: 'two'; ask: string; options: string[]; right: number[] }
  /** an item to match with an option of the sheet, or with a letter on the map */
  | { kind: 'pick'; item: string; right: number };

export type MapId = 'field' | 'island';
type Row = { head: string } | { text: string } | { q: number };
/** What five questions stand on, as on the question paper. */
export interface Paper {
  kind: 'notes' | 'form' | 'choice' | 'match' | 'map';
  /** a heading on the sheet, or an answered or given line, or a question by its place in the half */
  rows: Row[];
  title?: string;
  /** notes and forms: how much may be written */
  limit?: string;
  /** matching: the options, and whether one may be used more than once */
  options?: string[];
  reuse?: boolean;
  map?: MapId;
}
export const TRAPS = {
  change: { name: 'Đổi ý giữa chừng', tip: 'Nghe đến câu chốt rồi mới chọn.' },
  all: { name: 'Nhắc hết các lựa chọn', tip: 'Nghe thấy từ trong đề chưa chắc là đáp án.' },
  past: { name: 'Chuyện trước đây, giờ khác rồi', tip: 'Để ý "used to", "last year", "now".' },
  other: { name: 'Nói về người khác, việc khác', tip: 'Xem lại đề hỏi về ai, về cái gì.' },
  not: { name: 'Nhắc tới để phủ nhận', tip: 'Để ý "not", "don\'t", "it isn\'t".' },
  number: { name: 'Nhiều con số gần nhau', tip: 'Ghi lại từng số kèm ý nghĩa của nó.' },
  words: { name: 'Trùng từ nhưng khác ý', tip: 'So ý cả câu, đừng so một từ.' },
  spell: { name: 'Đánh vần', tip: '"Double" là hai chữ liền nhau.' },
} as const;
export type TrapKind = keyof typeof TRAPS;

interface RawSegment {
  lines: Line[];
  q: Question;
  /** the words of the recording that give the answer */
  keys: string[];
  why: string;
  /** the same thing on the sheet and in the recording */
  pairs?: [string, string][];
  trap: { kind: TrapKind; words: string[] };
  words: [string, string][];
}
export interface Lesson {
  id: string;
  part: 1 | 2 | 3 | 4;
  title: string;
  intro: string;
  /** "You will hear …" */
  introEn: string;
  cast: Record<string, string>;
}
export interface Segment extends RawSegment {
  /** `${lesson}|${n}`: what the answers are kept under */
  id: string;
  lesson: Lesson;
  /** its question number on the paper; two for a question with two answers */
  numbers: number[];
  url: string;
  /** when each line starts, in seconds */
  starts: number[];
  length: number;
}
export interface Session {
  id: string;
  lesson: Lesson;
  half: 1 | 2;
  paper: Paper;
  segments: Segment[];
}

const TIMES = timesJson as Record<string, { starts: number[]; length: number }>;
type RawLesson = Lesson & { halves: { paper: Paper; segments: RawSegment[] }[] };
export const SESSIONS: Session[] = (data as unknown as { lessons: RawLesson[] }).lessons.flatMap(({ halves, ...lesson }) => {
  // questions 1–10 are Part 1, 11–20 Part 2 and so on
  let number = (lesson.part - 1) * 10;
  let n = 0;
  return halves.map(
    ({ paper, segments }, h): Session => ({
      id: `${lesson.id}-${h + 1}`,
      lesson,
      half: h === 0 ? 1 : 2,
      paper,
      segments: segments.map((s): Segment => {
        const clip = clipName(lesson.id, s.lines.map((l) => `${l.who}: ${l.text}`).join('\n'));
        const numbers = s.q.kind === 'two' ? [++number, ++number] : [++number];
        return { ...s, id: `${lesson.id}|${n++}`, lesson, numbers, url: `/sounds/listening/${clip}.mp3`, ...(TIMES[clip] ?? { starts: [], length: 0 }) };
      }),
    }),
  );
});
export const LESSONS: Lesson[] = [...new Map(SESSIONS.map((s) => [s.lesson.id, s.lesson])).values()];
export const sessionById = (id: string | undefined) => SESSIONS.find((s) => s.id === id);
const SEGMENTS = new Map(SESSIONS.flatMap((s) => s.segments).map((s) => [s.id, s]));
const SESSION_OF = new Map(SESSIONS.flatMap((s) => s.segments.map((g) => [g.id, s] as const)));
export const segmentsOf = (ids: string[]) => ids.flatMap((id) => SEGMENTS.get(id) ?? []);
export const sessionOf = (g: Segment) => SESSION_OF.get(g.id)!;

export const PART_NAME: Record<Lesson['part'], string> = { 1: 'Hội thoại đời thường', 2: 'Một người giới thiệu', 3: 'Thảo luận học tập', 4: 'Bài giảng' };
export const LETTERS = 'ABCDEFGHI';
export const numbersOf = (list: { numbers: number[] }[]) => {
  const all = list.flatMap((g) => g.numbers);
  return all.length > 1 ? `${all[0]}–${all.at(-1)}` : `${all[0]}`;
};

/** The instruction above a question, in the words of the test. */
export function rubricOf(s: Session, q?: Question): string[] {
  const { paper } = s;
  if (paper.kind === 'notes' || paper.kind === 'form') return [`Complete the ${paper.kind} below.`, `Write ${paper.limit} for each answer.`];
  if (paper.kind === 'map') return ['Label the map below.', `Write the correct letter, A–${LETTERS[8]}, next to each question.`];
  if (paper.kind === 'match') return paper.reuse ? ['Choose the correct letter, A, B or C.', 'You may use any letter more than once.'] : ['Choose five answers from the box.', `Write the correct letter, A–${LETTERS[paper.options!.length - 1]}, next to each question.`];
  return [q?.kind === 'two' ? 'Choose TWO letters, A–E.' : 'Choose the correct letter, A, B or C.'];
}
/** What a session practises, for a list. */
export const KIND_NAME: Record<Paper['kind'], string> = { form: 'điền biểu mẫu', notes: 'điền ghi chú', choice: 'chọn đáp án', match: 'nối thông tin', map: 'tìm trên bản đồ' };

/* ---------- answers ---------- */

/** An answer as text: the word typed, or the letters chosen, e.g. "B" or "AE". */
export const rightAnswer = (q: Question): string => (q.kind === 'gap' ? q.accept[0]! : [q.right].flat().map((n) => LETTERS[n]).join(''));
/** The right answer to read: the word, the option, or the letter on the map. */
export function answerText(g: Segment): string {
  const { q } = g;
  if (q.kind === 'gap') return q.accept[0]!;
  if (q.kind === 'pick') {
    const option = sessionOf(g).paper.options?.[q.right];
    return `${LETTERS[q.right]}${option ? `. ${option}` : ''}`;
  }
  return [q.right].flat().map((n) => `${LETTERS[n]}. ${q.options[n]}`).join(' · ');
}
const plain = (x: string) =>
  x
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const bare = (x: string) => plain(x).replace(/^(the|an?) /, '');
export const isRight = (q: Question, given: string) => (q.kind === 'gap' ? q.accept.some((a) => bare(a) === bare(given)) : [...given].sort().join('') === rightAnswer(q));
/** Right, but with a word too many: the test would not take it. */
export const isOverLimit = (q: Question, given: string) => q.kind === 'gap' && isRight(q, given) && !q.accept.some((a) => plain(a) === plain(given));

const single = (x: string) => x.replace(/ies$/, 'y').replace(/s$/, '');
/** Heard, but not written right: one letter out in a short word, two in a longer one, or one and many mixed up. */
export function isNearly(q: Question, given: string): boolean {
  if (q.kind !== 'gap') return false;
  const g = bare(given);
  if (g.length < 3 || isRight(q, given)) return false;
  return q.accept.some((x) => {
    const a = bare(x);
    if (/\d/.test(a) || /\d/.test(g)) return false;
    if (single(a) === single(g)) return true;
    let row = Array.from({ length: g.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= g.length; j++) next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === g[j - 1] ? 0 : 1));
      row = next;
    }
    return row[g.length]! <= (a.length > 5 ? 2 : 1);
  });
}

/** The line being spoken at `time`. */
export function lineAt(s: Pick<Segment, 'starts'>, time: number): number {
  let n = -1;
  while (n + 1 < s.starts.length && s.starts[n + 1]! <= time + 0.05) n++;
  return n;
}

/* ---------- the parts of a day ---------- */

const AGAIN = 2;
const AGAIN_WEEKEND = 5;

/** Up to two parts still wrong, then the next half lesson; when all were heard, the one heard longest ago. The weekend only repeats. */
export function choose(s: Store, date: string): string[] {
  const wrong = dueIds(s, date);
  if (isWeekend(date)) return wrong.slice(0, AGAIN_WEEKEND);
  const again = wrong.slice(0, AGAIN);
  const fresh = SESSIONS.find((x) => x.segments.some((g) => !s.tries[g.id]));
  if (fresh) return [...again, ...fresh.segments.filter((g) => !s.tries[g.id]).map((g) => g.id)];
  const last = (x: Session) => x.segments.map((g) => s.tries[g.id]!.at).sort().at(-1)!;
  const oldest = [...SESSIONS].sort((a, b) => last(a).localeCompare(last(b)))[0]!;
  return [...new Set([...again, ...oldest.segments.map((g) => g.id)])];
}

/** The parts of a day; chosen once, when the day is opened. */
export function openDay(date: string): string[] {
  const s = readStore();
  const have = s.days[date];
  if (have) return have.items;
  const items = choose(s, date);
  if (items.length) write({ ...s, days: { ...s.days, [date]: { items, at: new Date().toISOString() } } });
  return items;
}
/** How a half lesson stands: parts heard, and right the last time. */
export function sessionState(s: Store, x: Session) {
  const tries = x.segments.flatMap((g) => s.tries[g.id] ?? []);
  return { heard: tries.length, right: tries.filter((t) => t.right).length, total: x.segments.length };
}

/** The traps that caught the learner most, the worst first: only those met often enough to say so. */
export function trapStats(s: Store): { kind: TrapKind; wrong: number; total: number }[] {
  const by = new Map<TrapKind, { wrong: number; total: number }>();
  for (const [id, t] of Object.entries(s.tries)) {
    const kind = SEGMENTS.get(id)?.trap.kind;
    if (!kind) continue;
    const x = by.get(kind) ?? { wrong: 0, total: 0 };
    by.set(kind, { wrong: x.wrong + (t.right ? 0 : 1), total: x.total + 1 });
  }
  return [...by]
    .map(([kind, x]) => ({ kind, ...x }))
    .filter((x) => x.wrong > 1 && x.total > 2)
    .sort((a, b) => b.wrong / b.total - a.wrong / a.total);
}
