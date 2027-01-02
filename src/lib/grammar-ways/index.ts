import sceneData from '../../../content/daily/scenes.json';
import { nextCard, normalise, type Card } from '@/lib/gapfill';
import { checkTranslation } from '@/lib/grammar/drills';
import { STRUCTURES, type CardSentence, type ErrorSentence, type StructurePoint } from '@/lib/grammar/structures';
import { LIGHT_FROM, daysBetween, toDate } from '@/lib/roadmap/plan';

/**
 * The daily grammar lesson (30/12/2026). Every structure is cut into three or four small points; each point can be practised in
 * three ways — sentence cards, find the mistake, a conversation in a real situation — and the way changes every day. A point with a mistake comes back
 * the next day, so in another way, until it is answered without a mistake; then after 2, 4, 7, 15 and 30 days.
 */

export type WayId = 'cards' | 'errors' | 'chat';
export const WAYS: { id: WayId; name: string; how: string }[] = [
  { id: 'cards', name: 'Thẻ câu', how: 'Chọn từ đúng, điền từ, rồi gõ cả câu.' },
  { id: 'errors', name: 'Bắt lỗi', how: 'Tìm chỗ sai trong câu và sửa lại.' },
  { id: 'chat', name: 'Hội thoại', how: 'Trò chuyện trong một tình huống thật: nghe, chọn câu, nói theo.' },
];
export const wayById = (id: WayId) => WAYS.find((w) => w.id === id)!;
const isWeekend = (date: string) => [0, 6].includes(toDate(date).getDay());
/**
 * The way of a day: the three take turns over the school days. A conversation is a whole situation, not a repeat of chosen
 * points, so the weekend, which only repeats what is wrong, has the other two.
 */
export function wayOf(date: string): WayId {
  const weekday = toDate(date).getDay();
  if (weekday === 6) return 'cards';
  if (weekday === 0) return 'errors';
  const days = daysBetween(LIGHT_FROM, date);
  // LIGHT_FROM is a Wednesday: count the school days since the Monday of its week
  const n = Math.floor((days + 2) / 7) * 5 + ((((days + 2) % 7) + 7) % 7) - 2;
  return WAYS[((n % 3) + 3) % 3]!.id;
}

/** One exchange of a conversation: what the other person says, and the learner's answer with one part to choose. */
export interface Turn {
  point: string;
  say: string;
  sayVi: string;
  sayPy?: string;
  before: string;
  right: string;
  wrong: string;
  after: string;
  /** the idea of the answer in Vietnamese */
  vi: string;
  /** what the other person says when the wrong part was chosen: the right form, said naturally */
  recast: string;
  phrases: [string, string][];
  /** Chinese only: pinyin of the answer and of `recast`, and the grammar point itself (the English ones are looked up by `point`) */
  py?: string;
  recastPy?: string;
  name?: string;
  rule?: string;
}
export type PlaceId = 'cafe' | 'supermarket' | 'park';
export type Place = PlaceId | 'home' | 'class' | 'clinic' | 'friends' | 'shop';
export interface Scene {
  id: string;
  /** English when left out */
  lang?: 'zh' | 'ko' | 'de';
  /** whose looks the other person has, when not under their own name */
  look?: string;
  place: Place;
  title: string;
  who: string;
  voice: 'female' | 'male';
  intro: string;
  turns: Turn[];
  /** sentence patterns worth keeping, each with the sentence of the talk and one for another topic */
  patterns: { form: string; use: string; said: string; more: string; saidPy?: string; morePy?: string }[];
  end: string;
  endVi: string;
  endPy?: string;
}
export const SCENES = (sceneData as unknown as { scenes: Scene[] }).scenes;
export const sceneById = (id: string | undefined) => SCENES.find((s) => s.id === id);
export const answerOf = (t: Turn) => `${t.before}${t.right}${t.after}`;

export interface Point extends StructurePoint {
  /** id and name of the structure it belongs to */
  topic: string;
  chapter: string;
}

export const POINTS: Point[] = STRUCTURES.flatMap((s) => s.points.map((p) => ({ ...p, topic: s.id, chapter: s.name })));
const BY_ID = new Map(POINTS.map((p) => [p.id, p]));
export const pointById = (id: string) => BY_ID.get(id);

export type Item = { key: string; point: Point } & ({ way: 'cards'; card: CardSentence } | { way: 'errors'; error: ErrorSentence } | { way: 'chat'; turn: Turn });

/** Points in one lesson; on a day that also has a gap-fill, word-form or reading task the lesson is shorter. */
export const PER_DAY = 3;
export const PER_SHORT_DAY = 2;
const NEW_MAX = 2;
/** with this many points still wrong, the day opens nothing new */
export const TOO_MANY_WRONG = 3;
const CARDS_PER_POINT = 2;

/* ---------- what is kept ---------- */

export interface DayRecord {
  way: WayId;
  points: string[];
  /** the conversation of a chat day */
  scene?: string;
  /** points seen for the first time on this day */
  fresh: string[];
  /** first-try result of each sentence */
  first: Record<string, boolean>;
  /** how often each point had come up before, so the card sentences take turns */
  visits: Record<string, number>;
  /** later copy wins when two devices are joined (lib/sync/merge) */
  at: string;
}
export interface WaysStore {
  days: Record<string, DayRecord>;
}

const KEY = 'grammar-ways:v1';
export function readWays(): WaysStore {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<WaysStore>;
    return { days: s.days ?? {} };
  } catch {
    return { days: {} };
  }
}
function write(s: WaysStore) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode */
  }
}

export function itemsOf(d: Pick<DayRecord, 'way' | 'points' | 'visits' | 'scene'>): Item[] {
  if (d.way === 'chat')
    return (sceneById(d.scene)?.turns ?? []).flatMap((turn, i): Item[] => {
      const point = BY_ID.get(turn.point);
      return point ? [{ key: `${d.scene}|t${i}`, point, way: 'chat', turn }] : [];
    });
  return d.points.flatMap((id): Item[] => {
    const point = BY_ID.get(id);
    if (!point) return [];
    if (d.way === 'errors') return point.errors.map((error, i) => ({ key: `${id}|e${i}`, point, way: 'errors', error }));
    return Array.from({ length: Math.min(CARDS_PER_POINT, point.cards.length) }, (_, k) => {
      const i = ((d.visits[id] ?? 0) * CARDS_PER_POINT + k) % point.cards.length;
      return { key: `${id}|c${i}`, point, way: 'cards' as const, card: point.cards[i]! };
    });
  });
}

/* ---------- progress of the points, worked out from the days ---------- */

export interface PointState {
  /** box 0 = still wrong */
  card: Card;
  visits: number;
  /** sentences wrong on the first try, all days together */
  mistakes: number;
  lastWay: WayId;
}

/** The results of a point on a day, once all its sentences were answered. */
function resultOf(d: DayRecord, id: string) {
  const got = itemsOf(d).flatMap((i) => (i.point.id === id ? [d.first[i.key]] : []));
  return got.length && got.every((x) => x !== undefined) ? { right: got.filter(Boolean).length, total: got.length } : undefined;
}

/** The points of a day, as they are called today: the turns of a conversation know theirs, points that no longer exist are left out. */
const pointsOf = (d: DayRecord) => [...new Set(itemsOf(d).map((i) => i.point.id))];

const sorted = (s: WaysStore) => Object.entries(s.days).sort(([a], [b]) => a.localeCompare(b));

export function pointStates(s: WaysStore): Map<string, PointState> {
  const out = new Map<string, PointState>();
  for (const [date, d] of sorted(s))
    for (const id of pointsOf(d)) {
      const r = resultOf(d, id);
      if (!r) continue;
      const old = out.get(id);
      // a conversation goes over many points: a good answer neither teaches a point not learnt yet nor moves one that is not due
      if (d.way === 'chat' && r.right === r.total && (!old || old.card.due > date)) continue;
      out.set(id, { card: nextCard(old?.card, r.right === r.total, date), visits: (old?.visits ?? 0) + 1, mistakes: (old?.mistakes ?? 0) + r.total - r.right, lastWay: d.way });
    }
  return out;
}

export const isWrong = (p: PointState | undefined) => p?.card.box === 0;
/** Points whose last lesson had a mistake, the most mistakes first. */
export const wrongPoints = (s: WaysStore) =>
  [...pointStates(s)]
    .filter(([id, p]) => isWrong(p) && BY_ID.has(id))
    .sort((a, b) => b[1].mistakes - a[1].mistakes)
    .map(([id, state]) => ({ point: BY_ID.get(id)!, state }));

export interface WayStat {
  id: WayId;
  days: number;
  right: number;
  total: number;
  /** the same points when they came back on a later day, counted for the way they were learnt in the time before */
  laterRight: number;
  laterTotal: number;
}
export function wayStats(s: WaysStore): WayStat[] {
  const stats = new Map<WayId, WayStat>(WAYS.map((w) => [w.id, { id: w.id, days: 0, right: 0, total: 0, laterRight: 0, laterTotal: 0 }]));
  const before = new Map<string, WayId>();
  for (const [, d] of sorted(s)) {
    const st = stats.get(d.way)!;
    let any = false;
    for (const id of pointsOf(d)) {
      const r = resultOf(d, id);
      if (!r) continue;
      any = true;
      st.right += r.right;
      st.total += r.total;
      const prev = before.get(id);
      if (prev) {
        stats.get(prev)!.laterRight += r.right;
        stats.get(prev)!.laterTotal += r.total;
      }
      before.set(id, d.way);
    }
    if (any) st.days++;
  }
  return [...stats.values()];
}

/* ---------- the lesson of a day ---------- */

/** Tuesday, Wednesday and Friday have a second task. */
const sizeOf = (date: string) => ([2, 3, 5].includes(toDate(date).getDay()) ? PER_SHORT_DAY : PER_DAY);

/** The conversations finished so far, the latest first, each once. */
export function heardScenes(s: WaysStore): { scene: Scene; date: string }[] {
  const out = new Map<string, { scene: Scene; date: string }>();
  for (const [date, d] of sorted(s).reverse()) {
    const scene = sceneById(d.scene);
    if (scene && !out.has(scene.id) && isFinished(d)) out.set(scene.id, { scene, date });
  }
  return [...out.values()];
}

/** The conversation heard least often; among those, the one with the most points that are still wrong or due. */
function chooseScene(s: WaysStore, wrong: string[], due: string[]): Scene {
  const heard = (id: string) => Object.values(s.days).filter((d) => d.scene === id).length;
  const weight = (x: Scene) => x.turns.reduce((n, t) => n + (wrong.includes(t.point) ? 3 : due.includes(t.point) ? 1 : 0), 0);
  return [...SCENES].sort((a, b) => heard(a.id) - heard(b.id) || weight(b) - weight(a))[0]!;
}

/** Pure choice of a day's points: what is still wrong first, then what is due, then new ones. Weekends: only what is wrong. */
export function choose(s: WaysStore, date: string): { points: string[]; fresh: string[]; scene?: string } {
  const states = pointStates(s);
  const due = [...states]
    .filter(([id, p]) => BY_ID.has(id) && p.card.due <= date)
    .sort((a, b) => a[1].card.box - b[1].card.box || a[1].card.due.localeCompare(b[1].card.due))
    .map(([id]) => id);
  const wrong = due.filter((id) => isWrong(states.get(id)));
  if (isWeekend(date)) return { points: wrong.slice(0, PER_DAY), fresh: [] };
  if (wayOf(date) === 'chat') {
    const scene = chooseScene(s, wrong, due);
    return { points: [...new Set(scene.turns.map((t) => t.point))], fresh: [], scene: scene.id };
  }
  const size = sizeOf(date);
  if (wrong.length >= TOO_MANY_WRONG) return { points: wrong.slice(0, PER_DAY), fresh: [] };
  const unseen = POINTS.filter((p) => !states.has(p.id)).map((p) => p.id);
  // places are kept for new points while there are any: what is only due can wait, what is wrong can not
  const review = due.slice(0, unseen.length ? Math.max(wrong.length, size - NEW_MAX, 1) : size).slice(0, size);
  const fresh = unseen.slice(0, Math.min(NEW_MAX, size - review.length));
  return { points: [...review, ...fresh], fresh };
}

/** The lesson of a day, fixed the first time it is opened. */
export function openDay(date: string): DayRecord {
  const s = readWays();
  const have = s.days[date];
  // a lesson opened with the points of before 02/01/2027 has nothing left to show: choose again
  if (have && (!have.points.length || itemsOf(have).length)) return have;
  const { points, fresh, scene } = choose(s, date);
  const states = pointStates(s);
  const day: DayRecord = { way: wayOf(date), points, ...(scene ? { scene } : {}), fresh, first: {}, visits: Object.fromEntries(points.map((id) => [id, states.get(id)?.visits ?? 0])), at: new Date().toISOString() };
  if (points.length) write({ days: { ...s.days, [date]: day } });
  return day;
}

export function recordFirst(date: string, key: string, right: boolean): DayRecord | undefined {
  const s = readWays();
  const d = s.days[date];
  if (!d) return undefined;
  if (key in d.first) return d;
  const day = { ...d, first: { ...d.first, [key]: right }, at: new Date().toISOString() };
  write({ days: { ...s.days, [date]: day } });
  return day;
}

export const isFinished = (d: DayRecord) => itemsOf(d).every((i) => i.key in d.first);

/** A lesson is done when every sentence was answered; a day with nothing to practise is done by itself. */
export function lessonDone(date: string, today: string): boolean {
  if (date > today) return false;
  const s = readWays();
  const d = s.days[date];
  if (d && itemsOf(d).length) return isFinished(d);
  // its points were replaced on 02/01/2027, so what was asked is not known any more: some answers are enough
  if (d && date < today) return Object.keys(d.first).length > 0;
  return date === today && choose(s, date).points.length === 0;
}

/* ---------- checking ---------- */

export const sentenceOf = (c: CardSentence) => `${c.before}${c.answer}${c.after}`;
export const sameText = (a: string, b: string) => normalise(a) === normalise(b);

export type TypedVerdict = 'right' | 'close' | 'wrong';
/**
 * The whole sentence typed from the Vietnamese. The lesson is about one grammar point: when that part is right but another
 * word is different or misspelled the answer is 'close', which is not counted as a mistake.
 */
export function checkTyped(c: CardSentence, typed: string): TypedVerdict {
  const r = checkTranslation({ en: [sentenceOf(c), ...(c.also ?? [])] }, typed);
  if (r.verdict === 'correct') return 'right';
  const has = (part: string) => ` ${normalise(typed)} `.includes(` ${normalise(part)} `);
  // the known mistake typed out ("am go") is a mistake even when the right word is inside it
  const mistake = has(c.wrong) && !` ${normalise(c.answer)} `.includes(` ${normalise(c.wrong)} `);
  return has(c.answer) && !mistake && r.diff.accuracy >= 60 ? 'close' : 'wrong';
}
