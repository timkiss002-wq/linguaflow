import { readProgress, readQuiz, PASS } from '@/lib/grammar/drills';
import { DAYS, FRESH_START, GRAMMAR_SEQUENCE, LIGHT_FROM, previousTopic, todayKey, wordsOf, type Day, type Task } from './plan';
import { PRACTICE_KEY, practicePassed } from '@/lib/practice/results';
import { sentencesOf } from './sentences';
import { dueIds, peekSet, readStore } from '@/lib/gapfill';
import { inExam } from '@/lib/exam/schedule';
import { lessonDone } from '@/lib/grammar-ways';
import { listeningDone } from '@/lib/listening/store';

/**
 * What is done on the path. Ticks and retest results are kept in this browser (like the grammar and Passage 3
 * progress they build on); grammar tasks are read from the drills themselves, words from the notebook.
 */

export interface PlacementResult {
  date: string;
  grammar: [number, number];
  vocab: [number, number];
  reading: [number, number];
  minutes: number;
  writing: string[];
}

interface Store {
  done: Record<string, string>;
  placements: PlacementResult[];
}

const KEY = 'roadmap:v1';
let store: Store | null = null;
let version = 0;
const listeners = new Set<() => void>();

function read(): Store {
  if (store) return store;
  try {
    store = { done: {}, placements: [], ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Store>) };
  } catch {
    store = { done: {}, placements: [] };
  }
  return store;
}
function write() {
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    /* private mode */
  }
  version++;
  listeners.forEach((l) => l());
}
export const subscribeRoadmap = (l: () => void) => {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key?.startsWith('roadmap:') || e.key?.startsWith('grammar:') || e.key?.startsWith('p3')) {
      store = null;
      version++;
      l();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener('storage', onStorage);
  };
};
export const roadmapVersion = () => version;
/** Grammar and Passage 3 progress live in their own stores; call this after leaving one of their pages. */
export const refreshRoadmap = () => {
  version++;
  listeners.forEach((l) => l());
};

export function setManualDone(taskId: string, done: boolean) {
  const s = read();
  if (done) s.done[taskId] = new Date().toISOString();
  else delete s.done[taskId];
  write();
}
export const placements = () => read().placements;
export function savePlacement(r: PlacementResult) {
  read().placements.push(r);
  write();
}

/** Notebook state of one word: in the notebook, and practised at least once (typed in "Ôn từ vựng" or reviewed). */
export interface WordState {
  inNotebook: boolean;
  practised: boolean;
}
export type NotebookLookup = (term: string) => WordState;

export interface Context {
  notebook?: NotebookLookup;
  /** cards of the notebook due now; undefined while loading */
  dueReviews?: number;
  /** Passage 3 sets finished, with their date */
  p3Days: Set<string>;
}

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
export const normaliseTerm = norm;

/** A grammar topic is passed when its quiz and its translation drill are each passed (≥ 50 % first try, or the wrong ones redone). */
export function topicState(topic: string) {
  const q = readQuiz()[topic];
  const d = readProgress()[topic];
  const quizOk = !!q && (Boolean(q.passed) || q.best / q.total >= PASS);
  const drillOk = !!d && (Boolean(d.passed) || d.best / d.total >= PASS);
  return { quiz: q, drill: d, quizOk, drillOk, passed: quizOk && drillOk };
}

/** Grammar topics whose lessons all fell before FRESH_START: forgiven, so they no longer hold the next topic back. */
const FORGIVEN_TOPICS = new Set(
  GRAMMAR_SEQUENCE.filter((topic) => !DAYS.some((d) => d.date >= FRESH_START && d.tasks.some((t) => t.topic === topic && (t.kind === 'grammar-learn' || t.kind === 'grammar-drill')))),
);
/** A topic that must be passed before the next one opens. */
const blocks = (topic: string | undefined): topic is string => Boolean(topic) && !FORGIVEN_TOPICS.has(topic!) && !topicState(topic!).passed;

export const isForgiven = (topic: string) => FORGIVEN_TOPICS.has(topic);

/** The first grammar topic of the sequence not passed yet — the only one that can be worked on. */
export function currentTopic(): string | undefined {
  return GRAMMAR_SEQUENCE.find((t) => !FORGIVEN_TOPICS.has(t) && !topicState(t).passed);
}

/**
 * The tasks of a day as shown and counted. Before LIGHT_FROM (the lighter plan) only what was done is kept:
 * everything left unfinished there was cleared, it is not owed any more. The words of a day stay, so that they can still
 * be added to the notebook.
 */
export const tasksOf = (day: Day, ctx: Context): Task[] => (day.date < LIGHT_FROM ? day.tasks.filter((t) => t.kind === 'vocab-new' || (t.kind !== 'rest' && isDone(t, ctx))) : day.tasks);

export function isDone(task: Task, ctx: Context): boolean {
  const s = read();
  switch (task.kind) {
    case 'placement':
      return true;
    case 'grammar-learn':
      return topicState(task.topic!).quizOk;
    case 'grammar-drill':
      return topicState(task.topic!).drillOk;
    case 'vocab-new': {
      if (s.done[task.id]) return true;
      if (!ctx.notebook) return false;
      return wordsOf(task).every((w) => ctx.notebook!(w.t).practised);
    }
    case 'vocab-active':
      return Boolean(sentencesOf(task.id.slice(0, 10))?.passed);
    case 'vocab-translate':
    case 'grammar-fix':
    case 'grammar-svo':
    case 'wordform-week':
    case 'writing-week':
    case 'grammar-mcq':
    case 'reading-tfng':
    case 'reading-short':
    case 'translate-dialogue':
    case 'translate-story':
    case 'linking':
    case 'questions':
    case 'argue':
    case 'week-mistakes':
      return practicePassed(task.id);
    case 'reading-p3':
      return Boolean(s.done[task.id]) || ctx.p3Days.has(task.id.slice(0, 10));
    case 'retest':
      return Boolean(s.done[task.id]) || s.placements.some((p) => p.date >= task.id.slice(0, 10));
    case 'grammar-weak':
      return practicePassed(task.id);
    case 'vocab-review':
      return Boolean(s.done[task.id]) || (task.id.slice(0, 10) === todayKey() && ctx.dueReviews === 0);
    case 'grammar-ways':
      return lessonDone(task.id.slice(0, 10), todayKey());
    case 'listening':
      return listeningDone(task.id.slice(0, 10), todayKey());
    case 'gapfill': {
      if (practicePassed(task.id)) return true;
      // a weekend review with nothing due (and not started) is done by itself, once its day has come
      const date = task.id.slice(0, 10);
      if (!task.gap?.review || date > todayKey()) return false;
      const set = peekSet(date);
      return set ? set.ids.length === 0 : dueIds(readStore(), date).length === 0;
    }
    case 'rest':
      return true;
    default:
      return Boolean(s.done[task.id]);
  }
}

/**
 * Days are not locked by the calendar: the path is linear, so a later day opens as soon as everything before it is done.
 * On Saturday and Sunday (from 05/12) nothing ahead opens: the weekend is for reviewing mistakes and making up.
 * Today and past days are always open (unfinished work of past days shows first on "Hôm nay"). A future day opens when
 * nothing is owed from past days and every lesson of the days from today up to it is finished — daily habits
 * (card review, the short Passage 3, rest) don't count, they can't be done ahead.
 */
export function dayLock(day: Day, ctx: Context, today = todayKey()): string | undefined {
  if (day.date <= today) return undefined;
  // the exam sprint (06 → 18/12): any day can be done early, in any order, whenever there is time
  if (inExam(day.date)) return undefined;
  if (today >= FRESH_START && isWeekend(today) && !inExam(today)) return 'Cuối tuần chỉ ôn lỗi sai và làm bù. Bài mới mở từ thứ Hai.';
  const { owed, blocker } = openState(ctx, today);
  if (owed) return 'Làm bù việc của những ngày trước, rồi học tiếp được ngày này.';
  if (blocker && blocker.date < day.date) return `Học xong ngày ${blocker.date.slice(8, 10)}/${blocker.date.slice(5, 7)} trước rồi mới mở ngày này.`;
  return undefined;
}

const isWeekend = (date: string) => [0, 6].includes(new Date(`${date}T00:00:00`).getDay());

/** Computed once per change of progress (the path page asks for every day): what is owed, and the first unfinished day from today. */
const openCache = new WeakMap<Context, { key: string; owed: number; blocker?: Day }>();
function openState(ctx: Context, today: string) {
  // grammar and sentence progress are written by their own pages without bumping `version`: include them in the key
  const raw = (k: string) => {
    try {
      return localStorage.getItem(k) ?? '';
    } catch {
      return '';
    }
  };
  const key = `${version}:${today}:${raw('grammar:progress')}:${raw('grammar:quiz')}:${raw('roadmap:sentences:v1')}:${raw(PRACTICE_KEY)}`;
  const hit = openCache.get(ctx);
  if (hit?.key === key) return hit;
  const state = { key, owed: backlog(ctx, today).length, blocker: DAYS.find((d) => d.date >= today && lessonsOf(d).some((t) => !isDone(t, ctx))) };
  openCache.set(ctx, state);
  return state;
}

/** The lessons of a day: what has to be finished before the next day opens. */
export const lessonsOf = (day: Day) => (day.date < LIGHT_FROM ? [] : day.tasks).filter((t) => !isHabit(t));

/** The first day after today that is not finished yet (the one to study ahead), if it is open. */
export function nextOpenDay(ctx: Context, today = todayKey()): Day | undefined {
  const next = DAYS.find((d) => d.date > today && lessonsOf(d).some((t) => !isDone(t, ctx)));
  return next && !dayLock(next, ctx, today) ? next : undefined;
}

/** Why a task cannot be started yet, or undefined. */
export function lockReason(task: Task, day: Day, ctx: Context, today = todayKey()): string | undefined {
  const locked = dayLock(day, ctx, today);
  if (locked) return locked;
  if (task.kind === 'grammar-ways' && day.date !== today) return day.date > today ? 'Bài ngữ pháp mở đúng ngày, vì nó dựa vào điểm bạn còn sai.' : 'Đã qua ngày này. Điểm còn sai nằm trong bài hôm nay.';
  if (task.kind === 'listening' && day.date !== today) return day.date > today ? 'Bài nghe mở đúng ngày. Muốn nghe thêm thì vào Luyện thi → Listening.' : 'Đã qua ngày này. Bài chưa nghe nằm trong bài hôm nay.';
  if (task.kind === 'grammar-learn' || task.kind === 'grammar-drill' || task.kind === 'grammar-own') {
    if (blocks(previousTopic(task.topic!))) return 'Cần qua chủ điểm trước (nhận diện và dịch câu, mỗi phần ≥ 50%).';
    if (task.kind === 'grammar-drill' && !topicState(task.topic!).quizOk) return 'Làm phần nhận diện trước (≥ 50%).';
    if (task.kind === 'grammar-own' && !topicState(task.topic!).drillOk) return 'Qua phần dịch 8 câu trước (≥ 50%).';
  }
  if (task.kind === 'grammar-fix' && task.topic) {
    if (blocks(previousTopic(task.topic))) return 'Cần qua chủ điểm trước (nhận diện và dịch câu, mỗi phần ≥ 50%).';
    if (!topicState(task.topic).quizOk) return 'Học lý thuyết + làm phần nhận diện của chủ điểm này trước (≥ 50%).';
  }
  return undefined;
}

export interface DayStatus {
  done: number;
  total: number;
  state: 'done' | 'partial' | 'missed' | 'today' | 'future' | 'empty';
}

export function dayStatus(day: Day, ctx: Context, today = todayKey()): DayStatus {
  const tasks = tasksOf(day, ctx).filter((t) => t.kind !== 'rest' && (day.date >= LIGHT_FROM || isDone(t, ctx)));
  const done = tasks.filter((t) => isDone(t, ctx)).length;
  const total = tasks.length;
  const state: DayStatus['state'] =
    total === 0 ? 'empty' : done === total ? 'done' : day.date > today ? 'future' : day.date === today ? 'today' : done ? 'partial' : 'missed';
  return { done, total, state };
}

/** Habits that don't pile up when a day is missed: today's review replaces yesterday's. */
const DAILY_HABITS: Task['kind'][] = ['rest', 'vocab-review', 'reading-p3', 'setup', 'week-mistakes', 'grammar-ways', 'listening', 'reading-part', 'writing-step'];
/** Gap-fill sentences are chosen from what is due, so a missed day is not owed: they come back by themselves. */
const isHabit = (t: Task) => DAILY_HABITS.includes(t.kind) || t.kind === 'gapfill';

/** Unfinished tasks of past days, oldest first: the path is linear, so these come before today's. */
export function backlog(ctx: Context, today = todayKey()): { day: Day; task: Task }[] {
  // the plan was made lighter on 30/12: what was left unfinished before that day is not owed any more
  return DAYS.filter((d) => d.date >= LIGHT_FROM && d.date < today).flatMap((day) => day.tasks.filter((t) => !isHabit(t) && !isDone(t, ctx)).map((task) => ({ day, task })));
}

/** Link that opens a task (a grammar drill opens straight on the translation step). */
export function hrefFor(task: Task) {
  if (task.kind === 'grammar-drill') return `${task.href}?step=drill`;
  return task.href;
}

/** A task the learner can open right now: has a page, isn't done, isn't waiting on an earlier step. */
export function isStartable(task: Task, day: Day, ctx: Context) {
  return Boolean(task.href) && task.kind !== 'rest' && !isDone(task, ctx) && !lockReason(task, day, ctx);
}
