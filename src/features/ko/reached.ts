import { COURSE } from '@/lib/ko/course';
import { reached } from '@/lib/talks/scenes';
import { useKoParts } from './api';

/** The session up to which words and grammar are all done; undefined while loading. */
export function useKoReached(): number | undefined {
  const parts = useKoParts();
  if (!parts.data) return undefined;
  const done = new Set(parts.data.map((p) => `${p.lesson}:${p.part}`));
  return reached((n, part) => done.has(`${n}:${part}`), COURSE.length);
}
