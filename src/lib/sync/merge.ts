import type { Json } from '@/types/database';

/** The browser keys that hold learning progress, and are copied to the account. */
export const SYNCED_KEYS = [
  'path:v1',
  'roadmap:v1',
  'roadmap:practice:v1',
  'roadmap:sentences:v1',
  'roadmap:own-writing:v1',
  'grammar:progress',
  'grammar:quiz',
  'wordform-srs:v1',
  'wordfamily:v1',
  'gapfill:v1',
  'grammar-ways:v1',
  'sach:v1',
  'listening:v1',
  'zh-gap:v1',
  'zh-arrange:v1',
  'zh-talk:v1',
  'csca:v1',
  'cafe:v1',
  'ko-talk:v1',
  'de-talk:v1',
  'de:v1',
  'ko:v1',
  'lf.daily.v1',
  'lf.p3daily.v1',
  'lf.p3skills.v1',
  'lf.exam1912.done',
  'translate:errors:v1',
  'translate:stories:v1',
] as const;

const isObj = (v: unknown): v is Record<string, Json> => typeof v === 'object' && v !== null && !Array.isArray(v);
const newer = (a: Json, b: Json) => {
  const at = (v: Json) => (isObj(v) && typeof v.at === 'string' ? v.at : isObj(v) && typeof v.date === 'string' ? v.date : '');
  return at(b) > at(a);
};

/**
 * Progress only grows, so two copies are joined, never replaced: objects keep the keys of both, lists keep the
 * items of both, and where both have a value for the same thing the later one (by its "at") wins, else `mine`.
 */
export function mergeProgress(mine: Json | undefined, theirs: Json | undefined): Json | undefined {
  if (mine === undefined) return theirs;
  if (theirs === undefined) return mine;
  // one result with a time stamp (a chapter test, a day done): the later one stands as a whole
  if (isObj(mine) && isObj(theirs) && typeof mine.at === 'string' && typeof theirs.at === 'string') return theirs.at > mine.at ? theirs : mine;
  if (isObj(mine) && isObj(theirs)) {
    const out: Record<string, Json> = { ...theirs };
    for (const [k, v] of Object.entries(mine)) out[k] = k in theirs ? (mergeProgress(v, theirs[k]) as Json) : v;
    return out;
  }
  if (Array.isArray(mine) && Array.isArray(theirs)) {
    const seen = new Set<string>();
    return [...mine, ...theirs].filter((x) => {
      const k = JSON.stringify(x);
      return !seen.has(k) && seen.add(k);
    });
  }
  return newer(mine, theirs) ? theirs : mine;
}

export const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
