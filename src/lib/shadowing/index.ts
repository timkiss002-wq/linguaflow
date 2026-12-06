import { SHADOW_FROM as FROM, SHADOW_PER_DAY } from '@/lib/roadmap/plan';
import bank from '../../../content/daily/shadowing.json';
import { DIALOGUES, lineKey } from '@/lib/translate-daily';

/**
 * Daily listen-and-repeat (replaces the daily dialogue translation from 07/12/2026): 30 English sentences, heard at
 * 0.8× with no script; the learner says each one back, the browser's speech recognition turns it into text and every
 * word of the sentence is checked. Under 50 % of the words right → say it again; "Bỏ qua" when it just won't come out.
 * Sentences: an everyday bank written for this at about IELTS 5.0–5.5 (content/daily/shadowing.json: work, study,
 * shopping, restaurants, transport, health, housing, money, travel, opinions…), then the harder dialogue lines
 * (levels 4–6). Sentences said badly or skipped come back first on the next days.
 */
export const SHADOW_FROM = FROM;
export const PER_DAY = SHADOW_PER_DAY;
export const PASS_LINE = 0.5;
export const RATE = 0.8;

export interface ShadowLine {
  key: string;
  text: string;
  /** other accepted wordings */
  alt: string[];
  vi: string;
  level: number;
  title: string;
}

const BANK = (bank as { sentences: { id: string; tier: number; topic: string; en: string; vi: string }[] }).sentences;

export const LINES: ShadowLine[] = [
  ...BANK.map((b) => ({ key: `sh:${b.id}`, text: b.en, alt: [], vi: b.vi, level: b.tier, title: b.topic })),
  ...DIALOGUES.filter((d) => d.level >= 4).flatMap((d) =>
    d.lines.map((l, i) => ({ key: lineKey('d', d.id, i), text: l.en[0]!, alt: l.en.slice(1), vi: l.vi, level: 3, title: d.title })),
  ),
];
const BY_KEY = new Map(LINES.map((l) => [l.key, l]));
export const lineByKey = (k: string) => BY_KEY.get(k);

/* ── checking what was said ── */

const CONTRACTIONS: Record<string, string> = {
  "i'm": 'i am', "you're": 'you are', "we're": 'we are', "they're": 'they are', "he's": 'he is', "she's": 'she is', "it's": 'it is', "that's": 'that is', "there's": 'there is', "what's": 'what is', "where's": 'where is', "who's": 'who is', "how's": 'how is', "let's": 'let us',
  "i've": 'i have', "you've": 'you have', "we've": 'we have', "they've": 'they have', "i'll": 'i will', "you'll": 'you will', "we'll": 'we will', "they'll": 'they will', "he'll": 'he will', "she'll": 'she will', "it'll": 'it will', "i'd": 'i would', "you'd": 'you would', "we'd": 'we would', "they'd": 'they would', "he'd": 'he would', "she'd": 'she would',
  "don't": 'do not', "doesn't": 'does not', "didn't": 'did not', "can't": 'can not', "cannot": 'can not', "couldn't": 'could not', "won't": 'will not', "wouldn't": 'would not', "shouldn't": 'should not', "isn't": 'is not', "aren't": 'are not', "wasn't": 'was not', "weren't": 'were not', "haven't": 'have not', "hasn't": 'has not', "hadn't": 'had not', "mustn't": 'must not',
};
const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];

/** Words to compare: lower case, contractions opened, digits as words, punctuation dropped. */
export function words(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/(\d+)\s*%/g, '$1 percent')
    .split(/[^a-z0-9']+/)
    .filter(Boolean)
    .flatMap((w) => (CONTRACTIONS[w] ?? (/^\d+$/.test(w) && Number(w) <= 20 ? NUMBERS[Number(w)]! : w.replace(/'s$/, ''))).split(' '))
    .map((w) => w.replace(/'/g, ''))
    .filter(Boolean);
}

export interface Checked {
  /** share of the sentence's words that were said, 0–1 */
  score: number;
  /** the sentence's words (as written) and whether each was heard */
  marks: { word: string; ok: boolean }[];
  /** the accepted wording that matched best */
  target: string;
}

/** Longest common subsequence of words: which words of the sentence were said, in order. */
function lcsMarks(target: string[], said: string[]): boolean[] {
  const n = target.length;
  const m = said.length;
  const dp = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i]![j] = target[i] === said[j] ? 1 + dp[i + 1]![j + 1]! : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
  const ok = new Array<boolean>(n).fill(false);
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (target[i] === said[j]) {
      ok[i] = true;
      i++;
      j++;
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) i++;
    else j++;
  }
  return ok;
}

/**
 * Score what was heard against the sentence (and its other wordings), taking the recogniser's best alternative.
 * Marks are shown on the sentence as written: a written word is green when all its compared words were said.
 */
export function check(line: Pick<ShadowLine, 'text' | 'alt'>, heard: string[]): Checked {
  let best: Checked | null = null;
  for (const target of [line.text, ...line.alt]) {
    const shown = target.split(/\s+/).filter(Boolean);
    const parts = shown.map((w) => words(w));
    const flat = parts.flat();
    for (const h of heard.length ? heard : ['']) {
      const ok = lcsMarks(flat, words(h));
      let k = 0;
      const marks = shown.map((w, i) => {
        const n = parts[i]!.length;
        const good = n === 0 || ok.slice(k, k + n).every(Boolean);
        k += n;
        return { word: w, ok: good };
      });
      const score = flat.length ? ok.filter(Boolean).length / flat.length : 0;
      if (!best || score > best.score) best = { score, marks, target };
    }
  }
  return best!;
}

/* ── choosing the 30 sentences of a day (kept in this browser, like the translation) ── */

export interface LineLog {
  /** last day said */
  last: string;
  /** first-try score that day, 0–1 */
  score: number;
  skipped: boolean;
  /** days said well in a row */
  streak: number;
}
type Log = Record<string, LineLog>;
const LOG_KEY = 'shadow:log:v1';

export function readLog(): Log {
  try {
    return JSON.parse(localStorage.getItem(LOG_KEY) ?? '{}') as Log;
  } catch {
    return {};
  }
}

export function record(key: string, date: string, score: number, skipped: boolean) {
  const log = readLog();
  const prev = log[key];
  const good = !skipped && score >= 0.8;
  log[key] = { last: date, score, skipped, streak: good ? (prev?.streak ?? 0) + 1 : 0 };
  try {
    localStorage.setItem(LOG_KEY, JSON.stringify(log));
  } catch {
    /* private mode */
  }
}

const DAY_MS = 86_400_000;
const daysSince = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00`) - Date.parse(`${from}T00:00:00`)) / DAY_MS);

/**
 * Up to 10 sentences to say again first (skipped or under 80 %, or a well-said one whose gap has run out: 1, 3, 7, 14…
 * days), then new sentences of the current level and below in order, then the longest unseen.
 */
export function pick(date: string, log: Log = readLog()): string[] {
  const pool = LINES;
  const gap = (streak: number) => [1, 3, 7, 14, 30][Math.min(streak, 4)]!;
  const again = pool
    .filter((l) => {
      const e = log[l.key];
      if (!e || e.last >= date) return false;
      return e.skipped || e.score < 0.8 || daysSince(e.last, date) >= gap(e.streak);
    })
    .sort((a, b) => (log[a.key]!.skipped ? -1 : log[a.key]!.score) - (log[b.key]!.skipped ? -1 : log[b.key]!.score) || log[a.key]!.last.localeCompare(log[b.key]!.last))
    .slice(0, 10);
  const chosen = new Set(again.map((l) => l.key));
  const fresh = pool.filter((l) => !log[l.key] && !chosen.has(l.key));
  const out = [...again.map((l) => l.key), ...fresh.slice(0, PER_DAY - chosen.size).map((l) => l.key)];
  if (out.length < PER_DAY) {
    const old = pool
      .filter((l) => !out.includes(l.key) && log[l.key] && log[l.key]!.last < date)
      .sort((a, b) => log[a.key]!.last.localeCompare(log[b.key]!.last));
    out.push(...old.slice(0, PER_DAY - out.length).map((l) => l.key));
  }
  return out.slice(0, PER_DAY);
}

/** The set chosen the first time a day is opened stays the same for that day. */
export function setFor(date: string): string[] {
  const key = `shadow:set:v2:${date}`;
  try {
    const saved = localStorage.getItem(key);
    if (saved) return JSON.parse(saved) as string[];
    const v = pick(date);
    localStorage.setItem(key, JSON.stringify(v));
    return v;
  } catch {
    return pick(date);
  }
}

/** Progress of a day, so leaving and coming back carries on where it stopped. */
export interface DayRun {
  /** first-try score per sentence (skipped → -1) */
  first: Record<string, number>;
  /** sentences finished (passed or skipped) */
  done: string[];
}
export const runKey = (date: string) => `shadow:run:v2:${date}`;
export function readRun(date: string): DayRun {
  try {
    return { first: {}, done: [], ...(JSON.parse(localStorage.getItem(runKey(date)) ?? '{}') as Partial<DayRun>) };
  } catch {
    return { first: {}, done: [] };
  }
}
export function writeRun(date: string, run: DayRun) {
  try {
    localStorage.setItem(runKey(date), JSON.stringify(run));
  } catch {
    /* private mode */
  }
}
