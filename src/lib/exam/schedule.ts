/**
 * The exam sprint before the centre's Speaking + Writing test on 19/12/2026 (plain data, no imports, so the path can
 * use it). 06/12 → 18/12, every day including the weekend:
 * - Writing: one new essay translated in full a day (06 → 15/12, 6 Task 1 + 4 Task 2); 16 and 18/12 redo the
 *   sentences still wrong; timed mock (Task 1 20 min + Task 2 40 min, no hints) on 13/12 and 17/12.
 * - Speaking: 5 topics, 2 days each (day 1: Part 1 + Part 2, day 2: Part 3); 16 → 18/12 whole-topic review.
 * - Phrases for Writing & Speaking: one group a day + the phrases still wrong.
 */
export const EXAM_START = '2026-12-06';
export const EXAM_END = '2026-12-18';
export const EXAM_DAY = '2026-12-19';
export const inExam = (date: string) => date >= EXAM_START && date <= EXAM_END;

const days = (from: string, n: number) =>
  [...Array(n).keys()].map((i) => {
    const d = new Date(`${from}T12:00:00`);
    d.setDate(d.getDate() + i);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
export const EXAM_DAYS = days(EXAM_START, 13);

/** essay of the day (06 → 15/12), Task 1 and Task 2 mixed */
export const ESSAY_ORDER = ['x-t1-bar', 'x-t2-opinion', 'x-t1-line', 'x-t2-discuss', 'x-t1-pie', 'x-t2-advdis', 'x-t1-table', 'x-t2-problem', 'x-t1-process', 'x-t1-map'];
export const essayOn = (date: string) => ESSAY_ORDER[EXAM_DAYS.indexOf(date)];
export const WRITING_REDO_DAYS = ['2026-12-16', '2026-12-18'];
/** mock test: one Task 1 + one Task 2 already learned */
export const MOCKS: Record<string, [string, string]> = {
  '2026-12-13': ['x-t1-bar', 'x-t2-discuss'],
  '2026-12-17': ['x-t1-process', 'x-t2-problem'],
};

export const SPEAKING_TOPICS = ['person-volunteer', 'education-business', 'city-danang', 'object-computer', 'event-food-festival'];
export type SpeakingDay = { learn: { topic: string; part: 'p12' | 'p3' } } | { review: string[] };
export function speakingOn(date: string): SpeakingDay | undefined {
  const i = EXAM_DAYS.indexOf(date);
  if (i < 0) return undefined;
  if (i < 10) return { learn: { topic: SPEAKING_TOPICS[Math.floor(i / 2)]!, part: i % 2 === 0 ? 'p12' : 'p3' } };
  if (i === 10) return { review: SPEAKING_TOPICS.slice(0, 2) };
  if (i === 11) return { review: SPEAKING_TOPICS.slice(2, 4) };
  return { review: SPEAKING_TOPICS };
}

export const PHRASE_ORDER = ['trend', 'opinion', 'compare', 'speak-open', 'multiple', 'counter', 'emo-pos', 'process-map', 'support', 'emo-neg', 'overview', 'speak-predict', 'conclude'];
export const phraseGroupOn = (date: string) => PHRASE_ORDER[EXAM_DAYS.indexOf(date)];
