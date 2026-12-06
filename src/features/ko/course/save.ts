import { afterBatch, type HskCard } from '@/lib/hsk/plan';
import { ratingFor, type Mark } from '@/lib/hsk/session';
import type { SrsMode } from '@/lib/srs/sm2';

/** Cards after a practice of words: each word's misses decide how soon it comes back. */
export function wordCards(ids: string[], misses: Record<string, number>, cards: HskCard[], mode: SrsMode): HskCard[] {
  const byId = new Map(cards.map((c) => [c.word_id, c]));
  return ids.map((id) => {
    const prev = byId.get(id);
    const m = misses[id] ?? 0;
    const marks: Mark[] = [...Array<Mark>(m).fill('wrong'), 'right'];
    return afterBatch(id, prev, ratingFor(marks, prev?.repetitions ?? 0), mode);
  });
}
