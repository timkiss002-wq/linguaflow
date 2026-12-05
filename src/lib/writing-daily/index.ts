import essaysJson from '../../../content/daily/essays.json';
import type { WriteItem } from '@/lib/practice/items';
import { practiceOf, practicePassed } from '@/lib/practice/results';
import { addDays, toDate } from '@/lib/roadmap/plan';

/**
 * Daily Writing as translation only (Việt → Anh), following the class templates (Lesson 22, 23, 27 for Task 2;
 * Lesson 02, 06, 10, 18 for Task 1). One essay is spread over two weekdays — day 1: Intro + Body 1 (Task 1: Intro +
 * Overview + Details 1), day 2: Body 2 + Conclusion (Task 1: Details 2) — and Task 1 / Task 2 essays alternate.
 *
 * Level: every week starts at the level earned the week before. ≥ 80 % right on the first try over at least 3 Writing
 * days → one level up; < 50 % → one level down. Levels go from band 5.5 sentences with every letter counted out to
 * band 6.5 sentences with no hint at all. Points (kept in this browser) reward every right sentence, a finished day,
 * a perfect day and a streak of Writing days.
 */

export interface EssayLine {
  /** role in the paragraph: Main idea 1, Ví dụ, Kết quả… */
  r: string;
  vi: string;
  en: string[];
}
export interface EssayPara {
  label: string;
  lines: EssayLine[];
}
export type Figure =
  | { kind: 'table'; title: string; cols: string[]; rows: (string | number)[][] }
  | { kind: 'steps'; title: string; items: string[] }
  | { kind: 'map'; title: string; before: string[]; after: string[] };
export interface Essay {
  id: string;
  task: 1 | 2;
  band: '5.5' | '6.5';
  type: string;
  topic: string;
  prompt: string;
  /** paragraphs before `split` are day 1, the rest day 2 */
  split: number;
  paras: EssayPara[];
  figure?: Figure;
}

export const ESSAYS = (essaysJson as { essays: Essay[] }).essays;
export const essayById = (id: string) => ESSAYS.find((e) => e.id === id);

export type HintStyle = 'full' | 'initials' | 'none';
export interface Level {
  n: number;
  band: Essay['band'];
  hint: HintStyle;
  name: string;
  /** points per sentence right on the first try */
  perSentence: number;
}
export const LEVELS: Level[] = [
  { n: 1, band: '5.5', hint: 'full', name: 'Band 5.5 · gợi ý chữ cái đầu + độ dài từ', perSentence: 10 },
  { n: 2, band: '5.5', hint: 'initials', name: 'Band 5.5 · chỉ gợi ý chữ cái đầu', perSentence: 12 },
  { n: 3, band: '6.5', hint: 'full', name: 'Band 6.5 · gợi ý chữ cái đầu + độ dài từ', perSentence: 15 },
  { n: 4, band: '6.5', hint: 'initials', name: 'Band 6.5 · chỉ gợi ý chữ cái đầu', perSentence: 18 },
  { n: 5, band: '6.5', hint: 'none', name: 'Band 6.5 · không gợi ý', perSentence: 20 },
];
export const levelOf = (n: number) => LEVELS[Math.min(LEVELS.length, Math.max(1, n)) - 1]!;
export const LEVEL_UP = 0.8;
export const LEVEL_DOWN = 0.5;
export const LEVEL_MIN_DAYS = 3;

/* ---------- hints ---------- */

/** "For example, they…" → full: "F__ e______, t___…" · initials: "F… e…, t…" · none: "". */
export function hintFor(sentence: string, style: HintStyle): string {
  if (style === 'none') return '';
  return sentence
    .split(/\s+/)
    .filter(Boolean)
    .map((w) =>
      w.replace(/^([^A-Za-z0-9]*)([A-Za-z0-9])(.*)$/, (_m, pre: string, first: string, rest: string) =>
        style === 'full' ? pre + first + rest.replace(/[A-Za-z0-9]/g, '_') : pre + first + (rest.replace(/[^A-Za-z0-9']*$/, '').length ? '…' : '') + (rest.match(/[^A-Za-z0-9']*$/)?.[0] ?? ''),
      ),
    )
    .join(' ');
}

/* ---------- the two days of an essay ---------- */

export const partParas = (e: Essay, part: 0 | 1) => (part === 0 ? e.paras.slice(0, e.split) : e.paras.slice(e.split));
export const partName = (task: 1 | 2, part: 0 | 1) => (task === 2 ? (part === 0 ? 'Intro + Body 1' : 'Body 2 + Conclusion') : part === 0 ? 'Intro + Overview + Details 1' : 'Details 2');
/** Essays of the path alternate: Task 2, Task 1, Task 2… */
export const taskOfEssay = (k: number): 1 | 2 => (k % 2 === 0 ? 2 : 1);

const lineKey = (e: Essay, p: number, i: number) => `e:${e.id}:${p}:${i}`;

export function essayItems(e: Essay, paras: EssayPara[], style: HintStyle): WriteItem[] {
  return paras.flatMap((para) => {
    const p = e.paras.indexOf(para);
    return para.lines.map((l, i) => ({
      key: lineKey(e, p, i),
      prompt: l.vi,
      en: l.en,
      letters: hintFor(l.en[0]!, style) || undefined,
      hint: style === 'full' ? undefined : `Chữ cái đầu: ${hintFor(l.en[0]!, 'full')}`,
      label: `${para.label} · ${l.r}`,
      task: `Dịch sang tiếng Anh · Task ${e.task}`,
      inflection: true,
    }));
  });
}

/** A sentence of any essay from its key, with every letter shown (weekend review). */
export function essayItemByKey(key: string): WriteItem | undefined {
  const [, id, p, i] = key.split(':');
  const e = id ? essayById(id) : undefined;
  const para = e?.paras[Number(p)];
  const line = para?.lines[Number(i)];
  if (!e || !para || !line) return undefined;
  return { ...essayItems(e, [para], 'full')[Number(i)]!, label: `Writing · ${e.topic} · ${para.label}` };
}

export const writingRunKey = (date: string) => `writing-daily:${date}`;
export const writingTaskId = (date: string) => `${date}:writing-daily`;

/* ---------- kept in this browser ---------- */

interface Store {
  /** Monday → level of that week (fixed once the week has started) */
  weeks: Record<string, number>;
  /** essay number of the path → the essay chosen for it, so both days use the same essay */
  essays: Record<number, string>;
  /** task / essay → points earned (once) */
  points: Record<string, number>;
}
const KEY = 'writing-daily:v1';
function read(): Store {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Store>;
    return { weeks: v.weeks ?? {}, essays: v.essays ?? {}, points: v.points ?? {} };
  } catch {
    return { weeks: {}, essays: {}, points: {} };
  }
}
function write(s: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode */
  }
}

/** Writing starts the week of 07/12/2026 at level 1. */
export const WRITING_START = '2026-12-07';
export const mondayOf = (date: string) => addDays(date, -((toDate(date).getDay() + 6) % 7));

/** First-try accuracy of the Writing days of a week (Monday–Friday). */
export function weekScore(monday: string) {
  let right = 0;
  let total = 0;
  let days = 0;
  for (let i = 0; i < 5; i++) {
    const r = practiceOf(writingTaskId(addDays(monday, i)));
    if (!r || !r.total) continue;
    right += r.best;
    total += r.total;
    days++;
  }
  return { right, total, days, rate: total ? right / total : 0 };
}

/** Next week's level from this week's: up at ≥ 80 % over ≥ 3 days, down below 50 %, otherwise the same. */
export function nextLevel(level: number, s: { rate: number; days: number }) {
  if (s.days >= LEVEL_MIN_DAYS && s.rate >= LEVEL_UP) return Math.min(LEVELS.length, level + 1);
  if (s.days > 0 && s.rate < LEVEL_DOWN) return Math.max(1, level - 1);
  return level;
}

/** The level of a week. Weeks up to the current one are fixed once asked, so a level never changes mid-week. */
export function levelForWeek(monday: string, today: string): number {
  const s = read();
  if (s.weeks[monday]) return s.weeks[monday]!;
  if (monday <= WRITING_START) return 1;
  const prev = addDays(monday, -7);
  const level = nextLevel(levelForWeek(prev, today), weekScore(prev));
  if (monday <= mondayOf(today)) {
    const st = read();
    st.weeks[monday] = level;
    write(st);
  }
  return level;
}
export const levelOn = (date: string, today: string) => levelOf(levelForWeek(mondayOf(date), today));

/** The essay of the k-th Writing pair of the path (Task 2 / Task 1 alternating), chosen at the level of its first day. */
export function essayFor(k: number, level: Level): Essay {
  const s = read();
  const fixed = s.essays[k] ? essayById(s.essays[k]!) : undefined;
  if (fixed) return fixed;
  const task = taskOfEssay(k);
  const pool = ESSAYS.filter((e) => e.band === level.band && e.task === task);
  const e = pool[Math.floor(k / 2) % pool.length]!;
  s.essays[k] = e.id;
  write(s);
  return e;
}

/* ---------- points ---------- */

export const RANKS = [
  { name: 'Tập sự', min: 0, icon: '🌱' },
  { name: 'Đồng', min: 300, icon: '🥉' },
  { name: 'Bạc', min: 800, icon: '🥈' },
  { name: 'Vàng', min: 1600, icon: '🥇' },
  { name: 'Bạch kim', min: 2800, icon: '💠' },
  { name: 'Kim cương', min: 4500, icon: '💎' },
];
export const totalPoints = () => Object.values(read().points).reduce((a, b) => a + b, 0);
export function rankOf(points: number) {
  const i = RANKS.reduce((best, r, j) => (points >= r.min ? j : best), 0);
  return { ...RANKS[i]!, next: RANKS[i + 1] };
}

/** Writing days in a row (weekends skipped) up to `date`. */
export function writingStreak(date: string) {
  let n = 0;
  let d = date;
  for (let guard = 0; guard < 400; guard++) {
    const wd = toDate(d).getDay();
    if (wd !== 0 && wd !== 6) {
      if (!practicePassed(writingTaskId(d))) break;
      n++;
    }
    d = addDays(d, -1);
  }
  return n;
}

export interface Award {
  sentences: number;
  done: number;
  perfect: number;
  streak: number;
  total: number;
}

/** Points for a finished exercise: each sentence right first time, +20 for the day, +30 if perfect, +5 per streak day (max 25). */
export function scoreAward(score: number, total: number, level: Level, streak: number): Award {
  const sentences = score * level.perSentence;
  const done = 20;
  const perfect = total > 0 && score === total ? 30 : 0;
  const bonus = Math.min(25, Math.max(0, streak - 1) * 5);
  return { sentences, done, perfect, streak: bonus, total: sentences + done + perfect + bonus };
}

/** Gives the points of an exercise once (its first finish); later finishes give nothing. */
export function award(id: string, a: Award): number {
  const s = read();
  if (id in s.points) return 0;
  s.points[id] = a.total;
  write(s);
  return a.total;
}
export const awarded = (id: string) => read().points[id];
