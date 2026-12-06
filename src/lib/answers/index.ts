import answersJson from '../../../content/daily/answers.json';
import type { SpeakLine } from '@/lib/speaking';

/**
 * The daily Speaking answers to translate: everyday IELTS answers (Part 1 and Part 3, about band 5.5–6), three
 * sentences each. Every day takes the next new answers of the bank plus one answer that had a mistake before.
 */
export interface DailyAnswer {
  id: string;
  q: string;
  qVi: string;
  lines: SpeakLine[];
}
export const ANSWERS = (answersJson as { answers: DailyAnswer[] }).answers;
export const answerById = (id: string) => ANSWERS.find((a) => a.id === id);
export const PER_DAY = 4;
/** at most this many answers of a day come back from earlier mistakes */
export const REVIEW_PER_DAY = 1;

interface Store {
  /** answers already given, in order */
  used: string[];
  /** answers with a mistake last time → the day of that mistake */
  wrong: Record<string, string>;
  /** the answers of each day, fixed the first time the day is opened */
  sets: Record<string, string[]>;
}
const KEY = 'answers:v1';
function read(): Store {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Store>;
    return { used: s.used ?? [], wrong: s.wrong ?? {}, sets: s.sets ?? {} };
  } catch {
    return { used: [], wrong: {}, sets: {} };
  }
}
function write(s: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode */
  }
}

/** Pure choice of a day's answers, so it can be tested. */
export function choose(s: Store, date: string, bank: string[] = ANSWERS.map((a) => a.id), per = PER_DAY): string[] {
  const review = Object.entries(s.wrong)
    .filter(([, d]) => d < date)
    .sort((a, b) => a[1].localeCompare(b[1]))
    .slice(0, REVIEW_PER_DAY)
    .map(([id]) => id);
  const out = [...review];
  for (const id of bank) {
    if (out.length >= per) break;
    if (!s.used.includes(id) && !out.includes(id)) out.push(id);
  }
  // the whole bank done: start again from the answers given longest ago
  for (const id of s.used) {
    if (out.length >= per) break;
    if (!out.includes(id)) out.push(id);
  }
  return out;
}

export function setFor(date: string): DailyAnswer[] {
  const s = read();
  if (!s.sets[date]) {
    const ids = choose(s, date);
    s.sets[date] = ids;
    // given again → move to the end of the order
    s.used = [...s.used.filter((id) => !ids.includes(id)), ...ids];
    write(s);
  }
  return s.sets[date]!.map(answerById).filter((a): a is DailyAnswer => !!a);
}

export function recordAnswer(id: string, wrongLines: number, date: string) {
  const s = read();
  if (wrongLines > 0) s.wrong[id] = date;
  else delete s.wrong[id];
  write(s);
}
