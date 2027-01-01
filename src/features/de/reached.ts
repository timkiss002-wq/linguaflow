import { COURSE } from '@/lib/de/course';
import { partKey } from '@/lib/de/progress';
import { reached } from '@/lib/talks/scenes';
import { useDeProgress } from './store';

/** The lesson up to which words and grammar are all done. */
export function useDeReached(): number | undefined {
  const p = useDeProgress();
  return reached((n, part) => !!p.parts[partKey(n, part)], COURSE.length);
}
