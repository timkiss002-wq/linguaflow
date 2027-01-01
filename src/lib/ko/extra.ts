import testsJson from '../../../content/ko/tests.json';
import { localDay } from '@/lib/hsk/plan';
import { lessonByN } from './course';

/** TOPIK I practice papers: one after every ten sessions, 8 listening and 12 reading questions, made of words taught by then. */
export interface TestItem {
  part: 'listen' | 'read';
  kind: string;
  /** a dialogue ("가: …"), a notice, or the sentences to put in order, line by line */
  text: string[];
  /** the first one is right */
  options: string[];
  why: string;
}
export interface KoTest {
  n: number;
  items: TestItem[];
}
export const TESTS = (testsJson as unknown as { tests: KoTest[] }).tests;
export const testByN = (n: number) => TESTS.find((t) => t.n === n);
/** A paper opens when its ten sessions are done. */
export const SESSIONS_PER_TEST = 10;
export const TASKS: Record<string, string> = {
  답: 'Nghe câu hỏi, chọn câu trả lời đúng',
  말: 'Nghe, chọn câu nói tiếp theo',
  장소: 'Nghe, hai người đang ở đâu?',
  화제: 'Đoạn này nói về cái gì?',
  내용: 'Chọn câu đúng với nội dung',
  중심: 'Chọn ý chính',
  빈칸: 'Chọn từ điền vào chỗ trống',
  안내: 'Chọn câu KHÔNG đúng với thông báo',
  순서: 'Sắp xếp các câu theo đúng thứ tự',
};
/** TOPIK I: level 1 from 80 of 200 points, level 2 from 140. */
export const levelFor = (score: number, total: number) => (score / total >= 0.7 ? 2 : score / total >= 0.4 ? 1 : 0);

/** Test results and missed grammar questions, in the browser under KO_KEY and copied to the account (lib/sync/merge.ts). */
export const KO_KEY = 'ko:v1';
export interface KoExtra {
  tests: Record<string, { score: number; total: number; at: string }>;
  /** grammar questions ("12:g0-3") answered wrong: open until right at the first try in a review */
  fixes: Record<string, { open: boolean; at: string }>;
}
export const EMPTY_EXTRA: KoExtra = { tests: {}, fixes: {} };
export function parseExtra(raw: string | null): KoExtra {
  try {
    const p = raw ? (JSON.parse(raw) as Partial<KoExtra> | null) : null;
    return p && typeof p === 'object' ? { tests: p.tests ?? {}, fixes: p.fixes ?? {} } : EMPTY_EXTRA;
  } catch {
    return EMPTY_EXTRA;
  }
}
export const openFixes = (x: KoExtra, day: string) =>
  Object.entries(x.fixes)
    .filter(([k, f]) => f.open && localDay(new Date(f.at)) < day && lessonByN(Number(k.split(':')[0])))
    .sort((a, b) => a[1].at.localeCompare(b[1].at))
    .map(([k]) => k);
/** A miss opens the question, a first-try answer closes it. */
export function withFixes(x: KoExtra, asked: string[], misses: Record<string, number>, at: string): KoExtra {
  const fixes = { ...x.fixes };
  for (const k of asked) if (misses[k]) fixes[k] = { open: true, at };
  else if (fixes[k]?.open) fixes[k] = { open: false, at };
  return { ...x, fixes };
}
/** The best result of a paper is kept. */
export function withTest(x: KoExtra, n: number, score: number, total: number, at: string): KoExtra {
  const old = x.tests[n];
  return { ...x, tests: { ...x.tests, [n]: old && old.score > score ? { ...old, at } : { score, total, at } } };
}
