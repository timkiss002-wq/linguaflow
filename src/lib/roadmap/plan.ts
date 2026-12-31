import shortJson from '../../../content/ielts-advanced/units.json';
import fixJson from '../../../content/grammar-fix.json';
import activeJson from '../../../content/roadmap/active-vocab.json';
import exampleViJson from '../../../content/roadmap/example-vi.json';
import vocabJson from '../../../content/roadmap/vocab.json';
import writingJson from '../../../content/roadmap/writing-weeks.json';
import svoJson from '../../../content/svo.json';
import { EXAM_DAY, inExam } from '@/lib/exam/schedule';
import type { Pos } from '@/lib/vocab/pos';

/**
 * The personal IELTS path from the placement test (14/11/2026, about band 5.0) to the target date 15/04/2027 (7.0).
 * Linear: foundation (grammar + vocabulary) → practice (small exercises by question type) → mock tests.
 * Everything here is pure: the same dates always give the same days and the same words, so progress can be keyed on them.
 */

export const START = '2026-11-14';
export const TARGET = '2027-04-15';
export const TARGET_BAND = 7;

export type Phase = 0 | 1 | 2 | 3;

export const PHASES: { id: Phase; name: string; short: string; from: string; to: string; goal: string }[] = [
  { id: 0, name: 'Khởi động', short: 'Khởi động', from: '2026-11-14', to: '2026-11-15', goal: 'Kiểm tra trình độ, làm quen lộ trình và sổ từ.' },
  { id: 1, name: 'Giai đoạn 1 · Nền tảng', short: 'Nền tảng', from: '2026-11-16', to: '2027-01-10', goal: '16 chủ điểm ngữ pháp theo đúng thứ tự lỗi gốc → lỗi phức tạp, 15 từ mới mỗi ngày (từ 30/12), điểm ngữ pháp sai được lặp lại. Mục tiêu: viết câu đúng, hết lỗi số nhiều, chia động từ, trật tự từ.' },
  { id: 2, name: 'Giai đoạn 2 · Luyện tập', short: 'Luyện tập', from: '2027-01-11', to: '2027-03-07', goal: 'Mỗi ngày ôn thẻ từ và một bài ngữ pháp ngắn; thêm câu đục lỗ (T3), dạng từ (T4), Reading (T6), Ôn Writing (T7).' },
  { id: 3, name: 'Giai đoạn 3 · Thi thử', short: 'Thi thử', from: '2027-03-08', to: '2027-04-15', goal: 'Giữ nhịp mỗi ngày: ôn thẻ từ, bài ngữ pháp ngắn, thêm một việc Reading, Writing hoặc dạng từ.' },
];

/** Baseline from the placement test, for the comparison after each retest. */
export const BASELINE = { date: '2026-11-14', grammar: [7, 15], vocab: [9, 12], reading: [4, 7], band: { overall: 5.0, reading: '5.0–5.5', writing: '4.5–5.0' } } as const;

export type TaskKind =
  | 'placement'
  | 'setup'
  | 'grammar-learn'
  | 'grammar-drill'
  | 'grammar-own'
  | 'grammar-review'
  | 'grammar-fix'
  | 'grammar-svo'
  | 'vocab-new'
  | 'vocab-active'
  | 'vocab-translate'
  | 'vocab-review'
  | 'wordform-week'
  | 'writing-week'
  | 'reading-p3'
  | 'reading-short'
  | 'grammar-mcq'
  | 'reading-tfng'
  | 'translate-dialogue'
  | 'translate-story'
  | 'grammar-weak'
  | 'linking'
  | 'questions'
  | 'argue'
  | 'week-mistakes'
  | 'gapfill'
  | 'grammar-ways'
  | 'listening'
  | 'writing-step'
  | 'reading-skill'
  | 'reading-part'
  | 'writing-frame'
  | 'writing-guided'
  | 'writing-exam'
  | 'writing-paragraph'
  | 'writing-mistakes'
  | 'mock-reading'
  | 'mock-paper'
  | 'mock-review'
  | 'week-review'
  | 'retest'
  | 'rest';

export interface Task {
  /** `${date}:${kind}` — stable, used as the progress key */
  id: string;
  kind: TaskKind;
  title: string;
  detail: string;
  minutes: number;
  href?: string;
  /** grammar topic id (grammar-* tasks) */
  topic?: string;
  /** index range [from, to) into NEW_WORDS (vocab-new) */
  words?: [number, number];
  /** vocab-active: topic id and index range [from, to) into that topic's words */
  active?: { topic: string; from: number; to: number; prompt: string };
  /** grammar-fix: the error-correction items of the day, as (topic, index into that topic's list) */
  fix?: { topic: string; idx: number }[];
  /** gapfill: a review-only day (weekend) or a study day with new sentences */
  gap?: { review: boolean };
  /** grammar-svo: today's set (labelling) and the set reused for ordering + writing */
  svo?: { set: number; prev: number };
  /** done only through the exercise itself (≥ 50 % first try, or the wrong sentences redone), not by ticking */
  gated?: boolean;
}

export interface Day {
  date: string;
  week: number;
  phase: Phase;
  /** 0 = Sunday … 6 = Saturday */
  weekday: number;
  light?: boolean;
  note?: string;
  tasks: Task[];
}

export interface Week {
  n: number;
  phase: Phase;
  start: string;
  title: string;
  focus: string;
  grammar?: [string, string];
  skill?: { id: string; name: string };
  frames?: string[];
  /** Phase 3: what to do on Monday (reading test) and Saturday (paper test) */
  mock?: { mon: { title: string; href?: string }; sat: string; essay: string; task1?: string };
  /** days (yyyy-mm-dd) that are light because of a holiday */
  light?: string[];
}

export interface PlanWord {
  t: string;
  m: string;
  p?: Pos;
  topic: string;
  ex?: string;
  known: boolean;
  src: string;
}
export const ALL_WORDS = (vocabJson as { words: PlanWord[] }).words;
/** Words still to learn, in the order of the learner's sheet (weeks 1–10, the reading list), then the added topics. */
export const NEW_WORDS = ALL_WORDS.filter((w) => !w.known);

/**
 * Two kinds of vocabulary. Passive (NEW_WORDS, the "Vocab Ielts" weeks): only to recognise in Reading — English → Vietnamese,
 * a synonym, the word form from its ending. Active (ACTIVE_TOPICS, the "CĐ - …" tabs): collocations for Writing, 5 a day,
 * used straight away in 3–5 sentences on that day's Writing prompt.
 */
export interface ActiveWord {
  t: string;
  m: string;
  p?: Pos;
  ex: string;
}
export interface ActiveTopic {
  id: string;
  name: string;
  vi: string;
  /** week of the path that learns this topic; topics without one are extra, for self-study */
  week?: number;
  prompts: string[];
  words: ActiveWord[];
}
export const ACTIVE_TOPICS = (activeJson as { topics: ActiveTopic[] }).topics;
export const ACTIVE_PER_DAY = 5;
export const activeTopicOfWeek = (n: number) => ACTIVE_TOPICS.find((t) => t.week === n);

/**
 * Vietnamese versions of the example sentences ("Dịch ví dụ": translate them back into English using the word).
 * passive is keyed by the word, active by "topic:collocation". Words without a Vietnamese version are left out.
 */
const EXAMPLE_VI = exampleViJson as { passive: Record<string, string>; active: Record<string, string> };
export const passiveExampleVi = (w: PlanWord) => (w.ex ? EXAMPLE_VI.passive[w.t] : undefined);
export const activeExampleVi = (topic: string, w: ActiveWord) => EXAMPLE_VI.active[`${topic}:${w.t}`];

/** Error-correction items per grammar topic (content/grammar-fix.json) and the S-V-O sets (content/svo.json). */
const FIX_COUNT = Object.fromEntries(Object.entries((fixJson as { topics: Record<string, unknown[]> }).topics).map(([k, v]) => [k, v.length]));
export const SVO_SETS = (svoJson as { sets: unknown[] }).sets.length;
/** The n-th S-V-O task of the path: the sets in order, then the harder half again and again. */
export const svoSetFor = (n: number) => (n < SVO_SETS ? n : SVO_SETS / 2 + ((n - SVO_SETS) % (SVO_SETS / 2)));

/**
 * The error-correction items of one day: `own` items of the day's topic (a window that moves along the list on each
 * of its days) and `mixed` items from topics learned before, picked by the day so they change every day.
 */
function pickFix(topic: string | undefined, k: number, earlier: string[], seed: number, own: number, mixed: number) {
  const out: { topic: string; idx: number }[] = [];
  const seen = new Set<string>();
  const push = (t: string, idx: number) => {
    const key = `${t}:${idx}`;
    if (seen.has(key)) return false;
    seen.add(key);
    out.push({ topic: t, idx });
    return true;
  };
  if (topic && FIX_COUNT[topic]) {
    const n = FIX_COUNT[topic]!;
    for (let j = 0; j < Math.min(own, n); j++) push(topic, (k * 4 + j) % n);
  }
  const pool = earlier.filter((t) => FIX_COUNT[t]);
  for (let j = 0, tries = 0; pool.length && j < mixed && tries < 50; tries++) {
    const t = pool[(seed * 5 + tries * 3) % pool.length]!;
    if (push(t, (seed * 3 + tries * 7) % FIX_COUNT[t]!)) j++;
  }
  return out;
}

const SKILL = {
  distractor: { id: 'distractor', name: 'Bẫy trắc nghiệm (MCQ distractors)' },
  falseNg: { id: 'false-ng', name: 'FALSE hay NOT GIVEN' },
  paraphrase: { id: 'paraphrase', name: 'Nhận ra paraphrase' },
  gap: { id: 'gap', name: 'Điền từ: đoán loại từ cần điền' },
  writer: { id: 'writer-view', name: 'Quan điểm tác giả (Y/N/NG)' },
  pairing: { id: 'pairing', name: 'Ghép cặp keyword' },
} as const;

/** One essay prompt per Task 2 type: the guided prompt and its free-writing twin for exam mode. */
const ESSAY: Record<string, { guided: string; exam: string }[]> = {
  agree: [{ guided: 'g-tech', exam: 'en-w-ielts-tech' }, { guided: 'g-health', exam: 'en-w-ielts-health' }, { guided: 'g-volunteer', exam: 'en-w-ielts-volunteer' }],
  discuss: [{ guided: 'g-transport', exam: 'en-w-ielts-traffic' }, { guided: 'g-museums', exam: 'en-w-ielts-museums' }, { guided: 'g-languages', exam: 'en-w-ielts-languages' }],
  advantages: [{ guided: 'g-wfh', exam: 'en-w-ielts-work' }, { guided: 'g-tourism', exam: 'en-w-ielts-tourism' }, { guided: 'g-shopping', exam: 'en-w-ielts-shopping' }],
  problem: [{ guided: 'g-traffic', exam: 'en-w-ielts-traffic' }, { guided: 'g-social', exam: 'en-w-ielts-social' }, { guided: 'g-housing', exam: 'en-w-ielts-housing' }],
  twopart: [{ guided: 'g-alone', exam: 'en-w-ielts-alone' }, { guided: 'g-reading', exam: 'en-w-ielts-reading' }, { guided: 'g-freelance', exam: 'en-w-ielts-freelance' }],
};
/**
 * The essay of each Phase 2 week (guided on Wednesday, its free twin on Friday), picked so the topic is one already
 * learned: technology (week 3), education (1), career (5), urban (11), life & family (12, 14).
 */
const ESSAY_OF_WEEK: Record<number, string> = { 9: 'g-tech', 10: 'g-languages', 11: 'g-wfh', 12: 'g-traffic', 14: 'g-alone' };
const essayOf = (week: number, frame: string) => ESSAY[frame]!.find((e) => e.guided === ESSAY_OF_WEEK[week]) ?? ESSAY[frame]![0]!;
/** Weeks with a "Writing tuần" (word forms + model paragraph + own paragraph): content/roadmap/writing-weeks.txt. */
const WRITING_WEEK_NUMBERS = new Set((writingJson as { weeks: { week: number; title: string }[] }).weeks.map((w) => w.week));
const writingTitle = (n: number) => (writingJson as { weeks: { week: number; title: string }[] }).weeks.find((w) => w.week === n)?.title ?? '';

const TASK1: Record<string, string[]> = {
  line: ['g1-transport', 'g1-drinks'],
  bar: ['g1-exercise', 'g1-leisure'],
  pie: ['g1-energy', 'g1-spending'],
  table: ['g1-rent', 'g1-tourism'],
  process: ['g1-glass', 'g1-tea'],
  map: ['g1-village'],
};
const FRAME_NAME: Record<string, string> = {
  agree: 'Agree / Disagree',
  discuss: 'Discuss both views',
  advantages: 'Advantages / Disadvantages',
  problem: 'Problems & Solutions',
  twopart: 'Two-part question',
  line: 'Line graph',
  bar: 'Bar chart',
  pie: 'Pie charts',
  table: 'Table',
  process: 'Process',
  map: 'Maps',
};

export const WEEKS: Week[] = [
  { n: 0, phase: 0, start: '2026-11-14', title: 'Khởi động', focus: 'Kiểm tra trình độ và chuẩn bị sổ từ.' },
  // Phase 1 — the order follows the placement test: the root mistakes first (plurals, agreement), then tenses, then complex sentences.
  { n: 1, phase: 1, start: '2026-11-16', title: 'Danh từ & hòa hợp chủ ngữ', focus: 'Hai lỗi xuất hiện nhiều nhất trong bài viết của bạn: thiếu -s số nhiều, chia sai động từ theo chủ ngữ.', grammar: ['nouns-articles', 'agreement'] },
  { n: 2, phase: 1, start: '2026-11-23', title: 'Hiện tại đơn & quá khứ đơn', focus: 'Củng cố hai thì nền tảng — dùng nhiều nhất trong Task 1 và Task 2.', grammar: ['present-simple', 'past-simple'] },
  { n: 3, phase: 1, start: '2026-11-30', title: 'Hiện tại hoàn thành & tương lai', focus: 'since/for, xu hướng đến hiện tại, dự đoán (will, be expected to).', grammar: ['present-perfect', 'future'] },
  { n: 4, phase: 1, start: '2026-12-07', title: 'Bị động & động từ + to V / V-ing', focus: 'Sửa lỗi "student was learned", "choose live", "suggest take".', grammar: ['passive', 'verb-patterns'] },
  { n: 5, phase: 1, start: '2026-12-14', title: 'Trật tự từ & so sánh', focus: 'Sửa lỗi "should more invest", "make decision better".', grammar: ['word-order', 'comparison'] },
  { n: 6, phase: 1, start: '2026-12-21', title: 'Although / Despite & từ nối', focus: 'Mệnh đề hay cụm danh từ — câu G9 trong bài kiểm tra.', grammar: ['contrast-cause', 'linking'] },
  { n: 7, phase: 1, start: '2026-12-28', title: 'Mệnh đề quan hệ & điều kiện 1–2', focus: 'Hai loại câu phức dễ ghi điểm nhất trong Writing 6.5.', grammar: ['relative', 'conditionals'] },
  { n: 8, phase: 1, start: '2027-01-04', title: 'Điều kiện loại 3 & động từ khuyết thiếu', focus: 'Hoàn thành nền ngữ pháp. Chủ nhật 10/01: kiểm tra lại trình độ.', grammar: ['conditionals-3', 'modals'] },
  // Phase 2 — one Reading skill and one Writing question type a week.
  { n: 9, phase: 2, start: '2027-01-11', title: 'MCQ & Agree / Disagree', focus: 'Ưu tiên số 1: bẫy trắc nghiệm (bạn sai 3/3 câu MCQ trong bài kiểm tra).', skill: SKILL.distractor, frames: ['agree'] },
  { n: 10, phase: 2, start: '2027-01-18', title: 'FALSE vs NOT GIVEN & Discuss', focus: 'Giữ điểm mạnh T/F/NG, tập phân biệt FALSE và NOT GIVEN khó.', skill: SKILL.falseNg, frames: ['discuss'] },
  { n: 11, phase: 2, start: '2027-01-25', title: 'Paraphrase & Advantages', focus: 'Nhận ra cách viết lại ý trong bài đọc; luận điểm lợi – hại.', skill: SKILL.paraphrase, frames: ['advantages'] },
  { n: 12, phase: 2, start: '2027-02-01', title: 'Điền từ & Problem – Solution', focus: 'Đoán loại từ cần điền; nguyên nhân – giải pháp. Từ thứ Năm 04/02 nhẹ dần vì Tết.', skill: SKILL.gap, frames: ['problem'], light: ['2027-02-04', '2027-02-05', '2027-02-06', '2027-02-07'] },
  { n: 13, phase: 2, start: '2027-02-08', title: 'Nghỉ Tết', focus: 'Chỉ ôn thẻ từ và 1 bài Reading ngắn mỗi ngày (khoảng 20 phút).', light: ['2027-02-08', '2027-02-09', '2027-02-10', '2027-02-11', '2027-02-12', '2027-02-13', '2027-02-14'] },
  { n: 14, phase: 2, start: '2027-02-15', title: 'Quan điểm tác giả & Two-part', focus: 'Y/N/NG và câu hỏi hai phần.', skill: SKILL.writer, frames: ['twopart'] },
  { n: 15, phase: 2, start: '2027-02-22', title: 'Ghép keyword & Task 1: line, bar', focus: 'Ôn kỹ năng ghép cặp; bắt đầu Task 1 với ngữ pháp miêu tả xu hướng.', skill: SKILL.pairing, frames: ['line', 'bar'] },
  { n: 16, phase: 2, start: '2027-03-01', title: 'Task 1: pie, table, process, map', focus: 'Làm Reading theo từng passage của đề đầy đủ. Chủ nhật 07/03: kiểm tra lại trình độ.', skill: SKILL.distractor, frames: ['pie', 'table', 'process', 'map'] },
  // Phase 3 — mock tests. Practice tests 1–2 are in the app; Cambridge 17–19 from the learner's own books, on paper.
  { n: 17, phase: 3, start: '2027-03-08', title: 'Thi thử 1', focus: 'Làm quen áp lực thời gian: Reading 60 phút, Writing 60 phút.', mock: { mon: { title: 'Practice test 1 (trong app)', href: '/ielts/reading-1' }, sat: 'Cambridge 17 · Test 1', essay: 'en-w-ielts-env', task1: 'g1-drinks' } },
  { n: 18, phase: 3, start: '2027-03-15', title: 'Thi thử 2', focus: 'So sánh với tuần trước: dạng câu nào vẫn sai?', mock: { mon: { title: 'Practice test 2 (trong app)', href: '/ielts/reading-2' }, sat: 'Cambridge 17 · Test 2', essay: 'en-w-ielts-edu', task1: 'g1-leisure' } },
  { n: 19, phase: 3, start: '2027-03-22', title: 'Thi thử 3', focus: 'Đề Cambridge trên giấy, chấm bằng đáp án cuối sách.', mock: { mon: { title: 'Cambridge 17 · Test 3 (Reading)' }, sat: 'Cambridge 18 · Test 1', essay: 'en-w-ielts-social', task1: 'g1-spending' } },
  { n: 20, phase: 3, start: '2027-03-29', title: 'Thi thử 4', focus: 'Tập trung vào dạng câu sai nhiều nhất trong sổ lỗi.', mock: { mon: { title: 'Cambridge 18 · Test 2 (Reading)' }, sat: 'Cambridge 18 · Test 3', essay: 'en-w-ielts-housing', task1: 'g1-tourism' } },
  { n: 21, phase: 3, start: '2027-04-05', title: 'Thi thử 5', focus: 'Đề cuối cùng như thi thật, cả Reading và Writing trong một buổi.', mock: { mon: { title: 'Cambridge 19 · Test 1 (Reading)' }, sat: 'Cambridge 19 · Test 2', essay: 'en-w-ielts-freelance', task1: 'g1-tea' } },
  { n: 22, phase: 3, start: '2027-04-12', title: 'Về đích', focus: 'Giảm tải, giữ phong độ. Không học thêm điều mới.', mock: { mon: { title: 'Cambridge 19 · Test 3 (Reading)' }, sat: '', essay: 'en-w-ielts-shopping' } },
];

/** Phase 2 and 3: one foundation topic is revisited on Thursdays, in the order they were learned. */
const REVIEW_ORDER = WEEKS.filter((w) => w.grammar).flatMap((w) => w.grammar!);
const GRAMMAR_ORDER = REVIEW_ORDER;

const DAY_MS = 86_400_000;
export const toDate = (key: string) => new Date(`${key}T00:00:00`);
export const dateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (key: string, n: number) => dateKey(new Date(toDate(key).getTime() + n * DAY_MS + 12 * 3_600_000));
export const daysBetween = (a: string, b: string) => Math.round((toDate(b).getTime() - toDate(a).getTime()) / DAY_MS);
export const todayKey = () => dateKey(new Date());

const grammarHref = (topic: string) => `/grammar/${topic}`;
/** Daily multiple choice and TFNG start here; [grammar questions, word-form questions, TFNG passages] per phase (same as lib/daily). */
const DAILY_FROM = '2026-11-19';
const DAILY_AMOUNT: Record<1 | 2 | 3, [number, number, number]> = { 1: [10, 5, 1], 2: [15, 8, 2], 3: [20, 10, 3] };
const vocabPerDay = (phase: Phase) => (phase === 1 ? 15 : phase === 2 ? 12 : 0);

/**
 * From 05/12/2026 the path is cut down. Monday–Friday: grammar (the topic lessons of phase 1 + the daily multiple
 * choice), 30 new words, word form (daily multiple choice + the weekly set on Wednesday) and, from 07/12, Writing &
 * Speaking as 10 gap-fill sentences a day. Saturday and Sunday: no new lessons — review the week's mistakes, the
 * gap-fill sentences due, and make up what is owed. Unfinished tasks of the days before 05/12 are forgiven (not owed any more).
 */
export const FRESH_START = '2026-12-05';
export const NEW_WORDS_PER_DAY = 30;
/** Extra new words on one day, on top of NEW_WORDS_PER_DAY (the Reading band 8+ nouns added on 07/12/2026). */
export const EXTRA_WORDS = { date: '2026-12-07', n: 30 };
/** From this day Writing and Speaking are practised with the gap-fill sentences (pages/GapDayPage, lib/gapfill). */
export const GAP_FROM = '2026-12-07';
/** From this day grammar lessons are chapters passed by a test (lib/path), and earlier unfinished days are not owed. */
export const CHAPTERS_FROM = '2026-12-12';
/**
 * The lighter plan of 30/12/2026, made from what was really used: card review and a few new words every day, a short grammar
 * lesson (lib/grammar-ways) and at most one more task. What was left unfinished before this day is not owed any more.
 */
export const LIGHT_FROM = '2026-12-30';
/** Half a listening lesson a day (lib/listening), asked for on 30/12/2026. */
export const LISTEN_FROM = '2026-12-31';
export const LIGHT_WORDS_PER_DAY = 15;
/** gap-fill sentences of a day in the lighter plan */
export const LIGHT_GAPS = 5;
/** word families of the week's set practised in the lighter plan (the others stay as extra) */
export const LIGHT_FAMILIES = 4;

/** Short gap-fill sentences with the Advanced words (units 1–5), a few a day once those words start to be learned. */
const SHORT_ITEMS = shortJson.items;
export const SHORT_PER_DAY = 5;
export const shortReadingOf = (from: number, to: number) => SHORT_ITEMS.slice(from, to);

function build(): Day[] {
  const days: Day[] = [];
  let cursor = 0;
  let svoN = 0;
  let shortCursor = 0;
  const firstAdvanced = NEW_WORDS.findIndex((w) => w.topic.startsWith('Advanced U'));
  const total = daysBetween(START, TARGET);
  for (let i = 0; i <= total; i++) {
    const date = addDays(START, i);
    const week = [...WEEKS].reverse().find((w) => w.start <= date)!;
    const weekday = toDate(date).getDay();
    const light = week.light?.includes(date);
    const day: Day = { date, week: week.n, phase: week.phase, weekday, light, tasks: [] };
    const add = (kind: TaskKind, t: Omit<Task, 'id' | 'kind'>) => day.tasks.push({ id: `${date}:${kind}`, kind, ...t });

    const vocabNew = () => {
      const k = date >= LIGHT_FROM ? LIGHT_WORDS_PER_DAY : date >= FRESH_START ? NEW_WORDS_PER_DAY : vocabPerDay(week.phase);
      if (!k || cursor >= NEW_WORDS.length) return;
      const to = Math.min(NEW_WORDS.length, cursor + k);
      const topics = [...new Set(NEW_WORDS.slice(cursor, to).map((w) => w.topic))].join(', ');
      add('vocab-new', { title: `${to - cursor} từ thụ động · ${topics}`, detail: 'Chỉ cần nhận ra khi đọc: nhìn từ tiếng Anh nói được nghĩa trong 2–3 giây, ghi thêm 1–2 từ đồng nghĩa, nhìn đuôi từ biết là N / V / adj / adv. Thêm vào Sổ từ và ôn một lần là xong.', minutes: date >= LIGHT_FROM ? 5 : to - cursor > 20 ? 25 : 15, href: '/vocabulary', words: [cursor, to] });
      cursor = to;
      // 07/12/2026: 30 Reading band 8+ nouns added on top of the day's words (the next 30 in NEW_WORDS)
      if (date === EXTRA_WORDS.date) {
        const end = Math.min(NEW_WORDS.length, cursor + EXTRA_WORDS.n);
        day.tasks.push({
          id: `${date}:vocab-new-extra`,
          kind: 'vocab-new',
          title: `${end - cursor} từ thêm · ${NEW_WORDS[cursor]!.topic}`,
          detail: 'Danh từ học thuật hay gặp trong IELTS Reading, thêm vào Sổ từ hôm nay. Cách học như từ thụ động: nhận ra nghĩa trong 2–3 giây, thêm vào Sổ từ và ôn một lần.',
          minutes: 25,
          href: '/vocabulary',
          words: [cursor, end],
        });
        cursor = end;
      }
    };
    const vocabActive = () => {
      const topic = activeTopicOfWeek(week.n);
      if (!topic || weekday === 0) return;
      const n = days.filter((d) => d.week === week.n && d.tasks.some((t) => t.kind === 'vocab-active')).length;
      const from = n * ACTIVE_PER_DAY;
      if (from >= topic.words.length) return;
      const to = Math.min(topic.words.length, from + ACTIVE_PER_DAY);
      add('vocab-active', {
        title: `${to - from} cụm từ chủ động · ${topic.name}`,
        detail: 'Học 5 cụm Writing theo chủ đề tuần (nghĩa + ví dụ), rồi dịch 3 câu tiếng Việt đơn giản cho mỗi cụm sang tiếng Anh, dùng đúng cụm đó. Máy chấm đúng / sai ngay, có gợi ý. Cần đúng ngay lần đầu ≥ 50%; chưa đạt thì chỉ làm lại những câu sai.',
        minutes: 15,
        href: `/viet-cau/${date}`,
        active: { topic: topic.id, from, to, prompt: topic.prompts[n % topic.prompts.length]! },
        gated: true,
      });
    };
    const vocabTranslate = () => {
      const passive = day.tasks.find((t) => t.kind === 'vocab-new');
      const active = day.tasks.find((t) => t.kind === 'vocab-active');
      const nP = passive ? NEW_WORDS.slice(passive.words![0], passive.words![1]).filter((w) => passiveExampleVi(w)).length : 0;
      const topic = active?.active ? ACTIVE_TOPICS.find((x) => x.id === active.active!.topic) : undefined;
      const nA = topic ? topic.words.slice(active!.active!.from, active!.active!.to).filter((w) => activeExampleVi(topic.id, w)).length : 0;
      if (!nP && !nA) return;
      add('vocab-translate', {
        title: `Dịch ví dụ Việt → Anh · ${nP + nA} câu`,
        detail: 'Mỗi từ, cụm từ vừa học có một câu ví dụ bằng tiếng Việt. Dịch sang tiếng Anh và phải dùng đúng từ đó (gợi ý có sẵn). Cụm chủ động: cần đúng ngay lần đầu ≥ 50%, chưa đạt thì chỉ làm lại câu chủ động bị sai. Từ thụ động: chỉ cần dịch đúng (sai thì làm lại câu đó, bao nhiêu lần cũng được).',
        minutes: 15,
        href: `/dich-vi-du/${date}`,
        gated: true,
      });
    };
    const grammarFix = (items: { topic: string; idx: number }[], topic?: string) => {
      if (!items.length) return;
      add('grammar-fix', {
        title: `Sửa lỗi sai · ${items.length} câu`,
        detail: 'Mỗi câu có một lỗi ngữ pháp người Việt hay mắc. Viết lại cả câu cho đúng rồi đọc giải thích. Cần đúng ngay lần đầu ≥ 50%; chưa đạt thì chỉ làm lại những câu sai.',
        minutes: 15,
        href: `/sua-loi/${date}`,
        topic,
        fix: items,
        gated: true,
      });
    };
    const grammarSvo = () => {
      const set = svoSetFor(svoN);
      const prev = svoN === 0 ? set : svoSetFor(svoN - 1);
      svoN++;
      add('grammar-svo', {
        title: 'Câu chuẩn S-V-O · phân tích, xếp câu, viết câu',
        detail: 'Gán nhãn S / V / O / C / A cho 6 câu, xếp lại 3 câu bị xáo trộn, rồi tự viết 3 câu từ tiếng Việt đúng trật tự S-V-O. Cần đúng ngay lần đầu ≥ 50%; chưa đạt thì chỉ làm lại những câu sai.',
        minutes: 20,
        href: `/cau-svo/${date}`,
        svo: { set, prev },
        gated: true,
      });
    };
    const wordformWeek = () => {
      if (!WRITING_WEEK_NUMBERS.has(week.n)) return;
      add('wordform-week', {
        title: `Word form tuần · ${writingTitle(week.n)}`,
        detail: 'Học 8 họ từ chọn lọc cho bài Writing của tuần (danh từ, động từ, tính từ, trạng từ), rồi điền đúng dạng từ vào 16 câu cùng chủ đề. Cần đúng ngay lần đầu ≥ 50%; chưa đạt thì chỉ làm lại những câu sai.',
        minutes: 20,
        href: `/word-form/${date}`,
        gated: true,
      });
    };
    const writingWeek = () => {
      if (!WRITING_WEEK_NUMBERS.has(week.n)) return;
      add('writing-week', {
        title: `Writing tuần · ${writingTitle(week.n)}`,
        detail: 'Dịch đoạn văn mẫu từng câu (chỉ dùng cụm từ, word form và từ bổ sung đã học), rồi tự viết một đoạn 120–150 từ cho đề thứ hai. Cần đúng ngay lần đầu ≥ 50%; chưa đạt thì chỉ làm lại những câu sai.',
        minutes: 35,
        href: `/writing-tuan/${date}`,
        gated: true,
      });
    };
    const review = (minutes = 10) => add('vocab-review', { title: 'Ôn thẻ từ đến hạn', detail: 'Ôn các từ đã học theo lịch lặp lại ngắt quãng. Làm hết số thẻ đến hạn hôm nay.', minutes, href: '/review' });
    const p3 = (detail = '4–5 câu Passage 3: ghép từng keyword với cụm đồng nghĩa trong bài rồi mới chọn đáp án.') => add('reading-p3', { title: 'Reading · Passage 3 ngắn', detail, minutes: 15, href: '/ielts/reading?format=p3' });
    const gapfill = (review: boolean) => {
      if (date < GAP_FROM || date >= TARGET) return;
      add('gapfill', {
        title: review ? 'Ôn câu đục lỗ đến hạn' : 'Writing & Speaking · câu đục lỗ · 10 câu',
        detail: review
          ? 'Cuối tuần không có câu mới: ôn lại các câu Writing & Speaking đến hạn (câu sai trong tuần quay lại trước). Không có câu nào đến hạn thì việc này tự xong.'
          : 'Dịch Việt → Anh bằng cách điền vào khung câu: collocation, chia động từ, word form, từ ngữ pháp. Không gợi ý. Cấu trúc ngữ pháp mở lần lượt (câu phức → mệnh đề quan hệ → câu điều kiện → …), câu cũ quay lại theo lịch lặp lại ngắt quãng. Cần đúng ngay lần đầu ≥ 50% số ô; chưa đạt thì chỉ làm lại câu sai.',
        minutes: review ? 15 : 35,
        href: `/cau-duc-lo/${date}`,
        gap: { review },
        gated: true,
      });
    };
    /** From 30/12/2026: about 35 minutes, 45 on the days with a second task. */
    const lightDay = () => {
      if (date >= TARGET) {
        add('rest', { title: 'Ngày về đích', detail: 'Hôm nay không có bài.', minutes: 0 });
        return;
      }
      const weekend = weekday === 0 || weekday === 6;
      add('vocab-review', { title: 'Ôn thẻ từ đến hạn', detail: 'Ôn các từ đến hạn trong Sổ từ. Hết thẻ đến hạn thì việc này tự xong.', minutes: 20, href: '/review' });
      if (!weekend) vocabNew();
      add('grammar-ways', {
        title: weekend ? 'Ngữ pháp · lặp lại điểm còn sai' : 'Ngữ pháp mỗi ngày',
        detail: weekend
          ? 'Chỉ có bài khi còn điểm ngữ pháp làm sai. Không còn điểm nào thì việc này tự xong.'
          : 'Điểm còn sai được lặp lại trước, rồi mới đến điểm mới. Mỗi ngày một cách học: thẻ câu, bắt lỗi, hội thoại.',
        minutes: weekend || [2, 3, 5].includes(weekday) ? 5 : 8,
        href: `/ngu-phap/${date}`,
      });
      if (date >= LISTEN_FROM)
        add('listening', {
          title: weekend ? 'Luyện nghe · nghe lại đoạn sai' : 'Luyện nghe IELTS',
          detail: weekend
            ? 'Chỉ có bài khi còn đoạn nghe trả lời sai. Không còn đoạn nào thì việc này tự xong.'
            : 'Nửa bài có 5 câu hỏi theo kiểu đề IELTS: nghe từng đoạn ngắn, trả lời, rồi xem lời thoại và chỗ gài bẫy.',
          minutes: weekend ? 5 : 15,
          href: `/luyen-nghe/${date}`,
        });
      if (weekday === 2)
        add('gapfill', {
          title: `Câu đục lỗ Writing & Speaking · ${LIGHT_GAPS} câu`,
          detail: 'Dịch Việt → Anh bằng cách điền vào khung câu. Bí thì bấm “Gợi ý chữ đầu”.',
          minutes: 15,
          href: `/cau-duc-lo/${date}`,
          gap: { review: false },
          gated: true,
        });
      if (weekday === 3 && WRITING_WEEK_NUMBERS.has(week.n))
        add('wordform-week', {
          title: `Dạng từ · ${writingTitle(week.n)}`,
          detail: `Xem ${LIGHT_FAMILIES} họ từ, rồi điền đúng dạng từ vào câu. Câu sai làm lại đến khi đúng.`,
          minutes: 15,
          href: `/word-form/${date}`,
          gated: true,
        });
      if (weekday === 5) add('reading-part', { title: 'Reading · một bài', detail: 'Chọn một passage chưa làm, xem giải thích các câu sai rồi đánh dấu đã xong.', minutes: 20, href: '/ielts/reading?format=part&status=todo' });
      if (weekday === 6) add('writing-step', { title: 'Ôn Writing · một bước', detail: 'Làm tiếp một bước ở trang Ôn Writing (15–55 phút tùy bước), rồi đánh dấu đã xong.', minutes: 30, href: '/on-writing' });
    };
    /** The daily work kept from 05/12/2026; from 07/12 Writing and Speaking are the gap-fill sentences. */
    const simpleDay = () => {
      if (date === EXAM_DAY) {
        day.note = 'Ngày kiểm tra ở trung tâm';
        add('rest', { title: 'Kiểm tra Speaking + Writing ở trung tâm', detail: 'Hôm nay không có bài. Ngủ đủ, đọc lướt lại công thức các cấu trúc ngữ pháp đã học. Chúc bạn làm bài tốt!', minutes: 0 });
        return;
      }
      if (light) {
        day.note = 'Ngày nhẹ (Tết)';
        add('rest', { title: 'Nghỉ Tết', detail: 'Hôm nay không có bài. Nghỉ ngơi là một phần của lộ trình.', minutes: 0 });
        return;
      }
      if (date >= LIGHT_FROM) {
        lightDay();
        return;
      }
      // Saturday and Sunday: no new lessons, only the review of the week's mistakes (and what is owed, shown first).
      if ((weekday === 0 || weekday === 6) && !inExam(date)) {
        add('week-mistakes', {
          title: weekday === 6 ? 'Xem lại lỗi sai trong tuần' : 'Xem lại lỗi sai · lần 2',
          detail: 'Cuối tuần không học bài mới. Làm lại những câu dịch sai trong tuần, xem điểm ngữ pháp hay sai, rồi làm bù các việc còn thiếu ở trang Hôm nay.',
          minutes: 30,
          href: `/on-tap-tuan/${date}`,
        });
        gapfill(true);
        return;
      }
      // Grammar topic lessons (phase 1): topic A Mon–Tue, topic B Thu–Fri — theory + recognition, then 8 translations.
      // From 12/12 the grammar lessons follow the chapters of lib/path, not the calendar.
      if (week.phase === 1 && date < CHAPTERS_FROM) {
        const [a, b] = week.grammar!;
        const topic = weekday <= 3 ? a : b;
        const step = ((weekday - 1) % 3) + 1;
        if (step === 1) add('grammar-learn', { title: 'Ngữ pháp · lý thuyết + nhận diện', detail: 'Xem hình minh hoạ, công thức, lỗi hay gặp; làm 6 câu nhận diện. Cần đúng ngay lần đầu ít nhất 3/6 (≥ 50%); chưa đạt thì chỉ làm lại câu sai.', minutes: 20, href: grammarHref(topic), topic, gated: true });
        if (step === 2) add('grammar-drill', { title: 'Ngữ pháp · dịch 8 câu Việt → Anh', detail: 'Cần đúng ngay lần đầu ít nhất 4/8 câu (≥ 50%); chưa đạt thì chỉ làm lại câu sai.', minutes: 20, href: grammarHref(topic), topic, gated: true });
      }
      // the sentences start the day after the first Advanced words were given
      if (cursor > firstAdvanced && shortCursor < SHORT_ITEMS.length) {
        const to = Math.min(SHORT_ITEMS.length, shortCursor + SHORT_PER_DAY);
        add('reading-short', { title: `Bài đọc hằng ngày · điền từ ${to - shortCursor} câu`, detail: 'Câu ngắn dùng từ Advanced Unit 1–5. Chọn từ trong khung để điền.', minutes: 5, href: `/bai-doc/${date}`, words: [shortCursor, to], gated: true });
        shortCursor = to;
      }
      vocabNew();
      // Weekly word-form set: Wednesday (the weekday without a grammar lesson).
      if (weekday === 3) wordformWeek();
      const n = DAILY_AMOUNT[week.phase as 1 | 2 | 3];
      add('grammar-mcq', {
        title: `Trắc nghiệm ngữ pháp + word form · ${n[0] + n[1]} câu`,
        detail: `${n[0]} câu ngữ pháp (chủ điểm mới nhất + ôn chủ điểm cũ + câu từng sai) và ${n[1]} câu chọn dạng từ. Cần đúng ngay lần đầu ≥ 50%; chưa đạt thì chỉ làm lại câu sai.`,
        minutes: week.phase === 1 ? 10 : week.phase === 2 ? 15 : 20,
        href: `/trac-nghiem/${date}`,
        gated: true,
      });
      // Before the gap-fill sentences (07/12) the daily sentences were the everyday-dialogue translation.
      // Left out while the exam-sprint gap-fill replaced it; back on the grammar track from 12/12.
      if (date < GAP_FROM || date >= CHAPTERS_FROM)
        add('translate-dialogue', {
          title: 'Dịch hội thoại đời thường · 20 câu',
          detail: '4 đoạn hội thoại ngắn nhiều chủ đề + 4 câu ôn đúng những lỗi bạn hay mắc. Cần đúng ngay lần đầu ≥ 50%; chưa đạt thì chỉ dịch lại câu sai.',
          minutes: 20,
          href: `/dich-hoi-thoai/${date}`,
          gated: true,
        });
      gapfill(false);
      if (!day.tasks.length) add('rest', { title: 'Ngày về đích', detail: 'Hôm nay không có bài.', minutes: 0 });
    };

    if (date >= FRESH_START && week.phase >= 1) {
      simpleDay();
      days.push(day);
      continue;
    }

    if (week.phase === 0) {
      if (i === 0) add('placement', { title: 'Bài kiểm tra trình độ', detail: 'Đã làm: ngữ pháp 7/15, từ vựng 9/12, đọc hiểu 4/7 — khoảng band 5.0.', minutes: 33, href: '/lo-trinh/kiem-tra' });
      else {
        add('setup', { title: 'Đọc lộ trình', detail: 'Xem 3 giai đoạn, cách mở khóa bài và việc mỗi ngày. Không khóa theo lịch: học xong ngày nào thì mở ngày kế tiếp, muốn học vượt cứ học tiếp.', minutes: 10, href: '/lo-trinh' });
        review(15);
      }
    } else if (light) {
      review(15);
      p3('Một bộ câu ngắn để giữ nhịp. Nghỉ ngơi là một phần của lộ trình.');
      day.note = 'Ngày nhẹ (Tết)';
    } else if (week.phase === 1) {
      const [a, b] = week.grammar!;
      const topic = weekday >= 1 && weekday <= 3 ? a : b;
      const step = weekday === 0 ? 0 : ((weekday - 1) % 3) + 1; // 1 learn · 2 drill · 3 own sentences
      if (step === 1) add('grammar-learn', { title: 'Ngữ pháp · lý thuyết + nhận diện', detail: 'Xem hình minh hoạ, công thức, lỗi hay gặp; làm 6 câu nhận diện. Cần đúng ngay lần đầu ít nhất 3/6 (≥ 50%); chưa đạt thì chỉ làm lại câu sai.', minutes: 20, href: grammarHref(topic), topic, gated: true });
      if (step === 2) add('grammar-drill', { title: 'Ngữ pháp · dịch 8 câu Việt → Anh', detail: 'Cần đúng ngay lần đầu ít nhất 4/8 câu (≥ 50%); chưa đạt thì chỉ làm lại câu sai.', minutes: 20, href: grammarHref(topic), topic, gated: true });
      if (step === 3) add('grammar-own', { title: 'Ngữ pháp · tự đặt 5 câu', detail: 'Viết 5 câu của riêng bạn dùng cấu trúc vừa học và từ vựng tuần này, ở "Viết tự do". Đọc lại, tự sửa từng câu theo phần "Lỗi hay gặp".', minutes: 15, href: '/writing', topic });
      const earlier = GRAMMAR_ORDER.slice(0, GRAMMAR_ORDER.indexOf(topic));
      if (step) {
        grammarFix(pickFix(topic, step - 1, earlier, i, earlier.length ? 6 : 8, 4), topic);
        grammarSvo();
      } else {
        grammarFix([...pickFix(a, 2 + week.n, [], i, 5, 0), ...pickFix(b, 2 + week.n, [], i, 5, 0)]);
      }
      if (weekday === 0) {
        if (week.n === 8) add('retest', { title: 'Kiểm tra lại trình độ', detail: 'Cùng dạng bài ngày 14/11. So sánh để thấy tiến bộ trước khi sang giai đoạn Luyện tập.', minutes: 40, href: '/lo-trinh/kiem-tra' });
        else add('week-review', { title: 'Ôn tập tuần', detail: 'Làm lại các câu dịch sai của 2 chủ điểm tuần này cho đến khi đúng hết.', minutes: 20, href: grammarHref(a), topic: a });
        writingWeek();
        review(15);
        if (week.n < 8) p3();
      } else {
        vocabNew();
        vocabActive();
        vocabTranslate();
        if (weekday === 6) wordformWeek();
        review();
        p3();
      }
    } else if (week.phase === 2) {
      const frame = week.frames?.[Math.min(week.frames.length - 1, weekday === 0 ? 0 : Math.floor((weekday - 1) / 2) % week.frames.length)];
      const isTask1 = frame ? Boolean(TASK1[frame]) : false;
      const prompt = frame ? (isTask1 ? TASK1[frame]![0]! : essayOf(week.n, frame).guided) : undefined;
      const exam = frame && !isTask1 ? essayOf(week.n, frame).exam : undefined;
      // the week stops early for Tết (week 12): word forms and the paragraph move to Wednesday
      const short = Boolean(week.light?.length);
      const skill = week.skill;
      const phase2Grammar = () => {
        grammarFix(pickFix(undefined, 0, week.n >= 15 ? [...GRAMMAR_ORDER, 'trends'] : GRAMMAR_ORDER, i, 0, 8));
        if (weekday % 2 === 1) grammarSvo();
      };
      switch (weekday) {
        case 1:
          if (skill) add('reading-skill', { title: `Kỹ năng Reading · ${skill.name}`, detail: 'Đọc cách làm, làm hết các câu luyện nhanh có giải thích tiếng Việt.', minutes: 25, href: `/ielts/reading?skill=${skill.id}` });
          vocabNew();
          vocabActive();
          vocabTranslate();
          phase2Grammar();
          review();
          break;
        case 2:
          if (frame) add('writing-frame', { title: `Writing · luyện khung ${FRAME_NAME[frame]}`, detail: 'Học thuộc khung bài: câu mở đầu, câu chủ đề từng đoạn, câu kết. Làm bài luyện khung đến khi đúng hết.', minutes: 25, href: `/writing/guided/frame/${frame}` });
          p3(skill ? `Áp dụng kỹ năng "${skill.name}" vào 4–5 câu Passage 3.` : undefined);
          vocabNew();
          vocabActive();
          vocabTranslate();
          phase2Grammar();
          review();
          break;
        case 3:
          if (prompt) add('writing-guided', { title: `Writing · viết theo khung (${FRAME_NAME[frame!]})`, detail: 'Dịch từng câu theo khung với gợi ý giảm dần, rồi so bài của bạn với bài mẫu band 5.5 / 6.5 / 7.5.', minutes: 35, href: `/writing/guided/${prompt}` });
          vocabNew();
          vocabActive();
          vocabTranslate();
          if (short) {
            wordformWeek();
            writingWeek();
          }
          phase2Grammar();
          review();
          break;
        case 4: {
          const topic = REVIEW_ORDER[(week.n - 9) * 2 % REVIEW_ORDER.length]!;
          add('grammar-review', { title: 'Ôn lại một chủ điểm ngữ pháp', detail: 'Dịch lại 8 câu, mục tiêu đúng hết ngay lần đầu.', minutes: 15, href: grammarHref(topic), topic });
          p3(skill ? `Áp dụng kỹ năng "${skill.name}".` : undefined);
          vocabNew();
          vocabActive();
          vocabTranslate();
          wordformWeek();
          phase2Grammar();
          review();
          break;
        }
        case 5:
          if (exam) add('writing-exam', { title: 'Writing Task 2 · viết đủ 40 phút', detail: 'Cùng đề với bài viết theo khung thứ Tư, lần này không gợi ý, hết giờ tự nộp. Sau đó so với bài mẫu và tự chấm theo 4 tiêu chí.', minutes: 45, href: `/writing/new/${exam}?exam=1` });
          else if (prompt) add('writing-guided', { title: `Writing Task 1 · ${FRAME_NAME[frame!]} thứ hai`, detail: 'Viết theo khung với đề thứ hai cùng dạng biểu đồ.', minutes: 30, href: `/writing/guided/${TASK1[frame!]![1] ?? TASK1[frame!]![0]}` });
          vocabNew();
          vocabActive();
          vocabTranslate();
          phase2Grammar();
          review();
          break;
        case 6:
          add('reading-part', { title: 'Reading · một passage của đề đầy đủ', detail: 'Chế độ luyện tập, khoảng 20 phút cho 13 câu. Xem giải thích từng câu sai.', minutes: 25, href: '/ielts/reading?format=part' });
          if (week.frames?.includes('map')) add('writing-guided', { title: 'Writing Task 1 · Maps', detail: 'Bản đồ trước – sau: was transformed into…, had been replaced by…, remained unchanged.', minutes: 30, href: `/writing/guided/${TASK1.map![0]}` });
          writingWeek();
          vocabNew();
          vocabActive();
          vocabTranslate();
          phase2Grammar();
          review();
          break;
        default:
          if (week.n === 16) add('retest', { title: 'Kiểm tra lại trình độ', detail: 'Lần 2. So với 14/11 và 10/01 trước khi vào giai đoạn Thi thử.', minutes: 40, href: '/lo-trinh/kiem-tra' });
          review(20);
          add('rest', { title: 'Nghỉ', detail: 'Chủ nhật chỉ ôn thẻ từ. Nghỉ ngơi giúp nhớ lâu hơn.', minutes: 0 });
      }
    } else {
      const m = week.mock!;
      const finalWeek = week.n === 22;
      switch (weekday) {
        case 1:
          add('mock-reading', { title: `Thi thử Reading · ${m.mon.title}`, detail: finalWeek ? 'Đề cuối cùng, làm thoải mái, không cần chữa kỹ.' : '3 passage, 40 câu, đúng 60 phút, không tra từ. Chuyển đáp án sang tờ trả lời trong thời gian làm bài.', minutes: 60, href: m.mon.href ?? '/ielts/reading?format=cam' });
          review();
          break;
        case 2:
          if (finalWeek) add('writing-exam', { title: 'Writing Task 2 · 40 phút', detail: 'Bài viết tập cuối. Đọc lại, so với bài mẫu cùng đề, không viết lại.', minutes: 45, href: `/writing/new/${m.essay}?exam=1` });
          else add('mock-review', { title: 'Chữa đề Reading', detail: 'Với từng câu sai: tìm câu chứa đáp án, ghép keyword, ghi cặp paraphrase vào Sổ paraphrase. Đếm câu sai theo dạng.', minutes: 40, href: '/ielts/reading?format=full' });
          review();
          if (!finalWeek) p3();
          break;
        case 3:
          if (finalWeek) {
            review(15);
            add('rest', { title: 'Ôn nhẹ', detail: 'Xem lại khung bài Task 1, Task 2 và Sổ paraphrase. Ngủ sớm.', minutes: 20, href: '/writing/guided' });
            break;
          }
          if (m.task1) add('writing-guided', { title: 'Thi thử Writing Task 1 · 20 phút', detail: 'Viết không nhìn khung, tự canh 20 phút, rồi so với bài mẫu.', minutes: 20, href: `/writing/guided/${m.task1}` });
          add('writing-exam', { title: 'Thi thử Writing Task 2 · 40 phút', detail: 'Chế độ thi: không gợi ý, hết giờ tự nộp. Đề thuộc chủ đề đã học ở giai đoạn 1–2.', minutes: 40, href: `/writing/new/${m.essay}?exam=1` });
          review();
          break;
        case 4:
          if (finalWeek) {
            add('rest', { title: `Ngày mục tiêu · band ${TARGET_BAND.toFixed(1)}`, detail: 'Hôm nay không học. Chúc bạn làm bài tốt!', minutes: 0 });
            break;
          }
          add('writing-mistakes', { title: 'Chữa Writing', detail: 'Mở bài hôm qua trong "Viết tự do", so từng đoạn với bài mẫu cùng đề, gạch chân lỗi ngữ pháp và những cụm đã học mà chưa dùng, rồi viết lại 3 câu yếu nhất.', minutes: 30, href: '/writing' });
          add('grammar-review', { title: 'Ôn chủ điểm ngữ pháp còn sai', detail: 'Chọn chủ điểm có lỗi lặp lại nhiều nhất trong bài viết, dịch lại 8 câu.', minutes: 15, href: '/grammar' });
          review();
          break;
        case 5:
          p3();
          add('reading-skill', { title: 'Ôn kỹ năng Reading yếu nhất', detail: 'Dựa vào số câu sai theo dạng ở bài chữa đề thứ Ba.', minutes: 20, href: '/ielts/reading?skill=distractor' });
          review();
          break;
        case 6:
          if (m.sat) add('mock-paper', { title: `Thi thử trên giấy · ${m.sat}`, detail: 'Reading 60 phút + Writing 60 phút liên tục như thi thật, chấm Reading bằng đáp án cuối sách. Ghi điểm vào đây.', minutes: 120, href: '/ielts/reading?format=cam' });
          review();
          break;
        default:
          review(15);
          add('rest', { title: 'Nghỉ', detail: 'Chủ nhật chỉ ôn thẻ từ.', minutes: 0 });
      }
    }
    // From 19/11: daily multiple choice (grammar + word form) and short True / False / Not Given, more each phase.
    if (week.phase >= 1 && !light && date >= DAILY_FROM) {
      const n = DAILY_AMOUNT[week.phase as 1 | 2 | 3];
      add('grammar-mcq', {
        title: `Trắc nghiệm ngữ pháp + word form · ${n[0] + n[1]} câu`,
        detail: `${n[0]} câu ngữ pháp (chủ điểm mới nhất + ôn chủ điểm cũ + câu từng sai) và ${n[1]} câu chọn dạng từ. Cần đúng ngay lần đầu ≥ 50%; chưa đạt thì chỉ làm lại câu sai.`,
        minutes: week.phase === 1 ? 10 : week.phase === 2 ? 15 : 20,
        href: `/trac-nghiem/${date}`,
        gated: true,
      });
      add('reading-tfng', {
        title: `True / False / Not Given · ${n[2]} bài mức Passage 2`,
        detail: 'Đọc bài ~150 từ mức Passage 2 (câu hỏi paraphrase, có bẫy), chọn TRUE / FALSE / NOT GIVEN cho từng câu; mỗi câu có giải thích vì sao là FALSE (bài nói ngược lại) hay NOT GIVEN (bài không nhắc tới). Cần đúng ngay lần đầu ≥ 50%.',
        minutes: 10 * n[2],
        href: `/tfng/${date}`,
        gated: true,
      });
    }
    // From 19/11: daily translation — 20 lines of everyday dialogue and one short story (Việt → Anh), harder every 2 weeks.
    if (!light && date >= DAILY_FROM && date < TARGET) {
      add('translate-dialogue', {
        title: 'Dịch hội thoại đời thường · 20 câu',
        detail: '4 đoạn hội thoại ngắn nhiều chủ đề + 4 câu ôn đúng những lỗi bạn hay mắc. Độ khó tăng dần mỗi 2 tuần. Cần đúng ngay lần đầu ≥ 50%; chưa đạt thì chỉ dịch lại câu sai.',
        minutes: 20,
        href: `/dich-hoi-thoai/${date}`,
        gated: true,
      });
      add('translate-story', {
        title: 'Dịch truyện ngắn · 5–6 câu',
        detail: 'Đọc cả mẩu truyện tiếng Việt, dịch từng câu sang tiếng Anh, cuối bài xem lại bản tiếng Anh hoàn chỉnh. Cần đúng ngay lần đầu ≥ 50%.',
        minutes: 12,
        href: `/dich-truyen/${date}`,
        gated: true,
      });
      add('linking', {
        title: 'Từ nối · 6 câu chọn + 4 câu viết',
        detail: 'Chọn từ nối đúng (however, moreover, despite, instead of, whereas…), nối hai câu bằng từ cho sẵn và sửa câu dùng sai. Câu sai quay lại các ngày sau. Mỗi bước cần đúng ngay lần đầu ≥ 50%.',
        minutes: 10,
        href: `/tu-noi/${date}`,
        gated: true,
      });
      add('questions', {
        title: 'Đặt câu hỏi · 13 câu (10 câu đời thường)',
        detail: '10 câu hỏi đời thường (gọi thanh toán, xin thêm giấy thi, ngân hàng, phỏng vấn, xe buýt…) + 3 câu theo ngữ pháp: đặt câu hỏi cho phần được tô màu (She works [at a bank] → Where does she work?) hoặc hỏi bằng tiếng Anh theo tình huống. Đi từ to be → do / does → các thì → câu hỏi gián tiếp. Cần đúng ngay lần đầu ≥ 50%; có nút "Luyện thêm 5 câu" nếu muốn làm nhiều hơn.',
        minutes: 15,
        href: `/dat-cau-hoi/${date}`,
        gated: true,
      });
      add('argue', {
        title: 'Lập luận & dẫn dắt · 1 đoạn + 4 câu hỏi',
        detail: 'Xếp câu thành đoạn thân bài (ý chính → giải thích → ví dụ → kết đoạn), rồi chọn câu chủ đề, ví dụ, cách nói giảm, nhận ra lập luận yếu và phản biện.',
        minutes: 10,
        href: `/lap-luan/${date}`,
        gated: true,
      });
      if (date > DAILY_FROM)
        add('grammar-weak', {
          title: 'Ôn lại ngữ pháp theo lỗi hay mắc',
          detail: `Chỉ có bài khi một điểm ngữ pháp bị sai từ 3 lần trở lên (tính chung bài dịch, trắc nghiệm, từ nối): nhắc nhanh quy tắc, ví dụ và 8 câu đúng điểm đó. Không có thì tự đánh dấu xong.`,
          minutes: 8,
          href: `/on-tap-loi/${date}`,
          gated: true,
        });
    }
    days.push(day);
  }
  return days;
}

export const DAYS: Day[] = build();
export const dayByDate = (date: string) => DAYS.find((d) => d.date === date);
export const weekByNumber = (n: number) => WEEKS.find((w) => w.n === n);
export const daysOfWeek = (n: number) => DAYS.filter((d) => d.week === n);
export const phaseOf = (p: Phase) => PHASES.find((x) => x.id === p)!;
export const wordsOf = (t: Task) => (t.words ? NEW_WORDS.slice(t.words[0], t.words[1]) : []);
export const activeWordsOf = (t: Task) => {
  if (!t.active) return [];
  return ACTIVE_TOPICS.find((x) => x.id === t.active!.topic)?.words.slice(t.active.from, t.active.to) ?? [];
};
export const activeTopicOf = (t: Task) => (t.active ? ACTIVE_TOPICS.find((x) => x.id === t.active!.topic) : undefined);

/** All days in the order of the grammar sequence: topic n+1 opens only when topic n is passed. */
export const GRAMMAR_SEQUENCE = REVIEW_ORDER;
export const previousTopic = (topic: string) => {
  const i = GRAMMAR_SEQUENCE.indexOf(topic);
  return i > 0 ? GRAMMAR_SEQUENCE[i - 1] : undefined;
};

export const WEEKDAY_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
export const formatDay = (date: string) => {
  const d = toDate(date);
  return `${WEEKDAY_VI[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`;
};
