import type { Rating } from '@/lib/srs/sm2';

/** Shared by the Korean sessions and the Chinese sentence building. */

/** Small deterministic PRNG so options do not reshuffle on re-render. */
function rng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle<T>(xs: T[], seed: number): T[] {
  const r = rng(seed);
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export type Mark = 'right' | 'wrong';

/** Same rules as the English review: all right → Good (Easy once well known), one miss → Hard, two or more → Again. */
export function ratingFor(marks: Mark[], repetitions: number): Rating {
  const misses = marks.filter((m) => m === 'wrong').length;
  if (misses >= 2) return 'again';
  if (misses === 1) return marks.length === 1 ? 'again' : 'hard';
  return repetitions >= 3 ? 'easy' : 'good';
}
