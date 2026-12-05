import phrasesJson from '../../../content/exam/phrases.json';
import writingJson from '../../../content/exam/writing.json';
import type { Essay } from '@/lib/writing-daily';

export * from './schedule';

export const EXAM_ESSAYS = (writingJson as { essays: Essay[] }).essays;
export const examEssay = (id: string) => EXAM_ESSAYS.find((e) => e.id === id);

export interface Phrase {
  id: string;
  en: string;
  vi: string;
  /** an everyday word this one should replace (happy → delighted) */
  instead?: string;
  ex: { vi: string; en: string[] };
}
export interface PhraseGroup {
  id: string;
  skill: 'writing' | 'speaking' | 'both' | 'emotion';
  name: string;
  items: Phrase[];
}
export const PHRASE_GROUPS = (phrasesJson as { groups: PhraseGroup[] }).groups;
export const phraseGroup = (id: string) => PHRASE_GROUPS.find((g) => g.id === id);
export const phraseById = (id: string) => PHRASE_GROUPS.flatMap((g) => g.items).find((p) => p.id === id);

/* ---------- mistakes kept for later (writing sentences, phrases): right again on the first try → removed ---------- */

const KEY = 'exam:wrong:v1';
type Store = Record<string, number>;
function read(): Store {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Store;
  } catch {
    return {};
  }
}
function write(s: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode */
  }
}
/** Record the first answers of an exercise: wrong ones are kept (counted), right ones leave the list. */
export function recordAnswers(keys: string[], wrong: string[]) {
  const s = read();
  for (const k of keys) {
    if (wrong.includes(k)) s[k] = (s[k] ?? 0) + 1;
    else delete s[k];
  }
  write(s);
}
/** Keys still wrong, most often wrong first (optionally only those starting with `prefix`). */
export const stillWrong = (prefix = '') =>
  Object.entries(read())
    .filter(([k]) => k.startsWith(prefix))
    .sort((a, b) => b[1] - a[1])
    .map(([k]) => k);

/** `w:<essay>:<para>:<line>` ↔ a sentence of an exam essay */
export const essayLineKey = (e: Essay, p: number, i: number) => `w:${e.id}:${p}:${i}`;
export function essayLine(key: string) {
  const [, id, p, i] = key.split(':');
  const e = id ? examEssay(id) : undefined;
  const para = e?.paras[Number(p)];
  const line = para?.lines[Number(i)];
  return e && para && line ? { essay: e, para, line } : undefined;
}
export const phraseKey = (id: string) => `p:${id}`;
