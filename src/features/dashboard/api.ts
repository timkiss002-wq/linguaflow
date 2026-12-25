import { useQuery } from '@tanstack/react-query';
import { useUser } from '@/features/auth/useAuth';
import { getSupabase } from '@/lib/supabase';
import { useNewReviewedToday } from '@/features/review/api';
import { useNewLimit } from '@/features/review/goal';
import { useStudyLanguage } from '@/features/study/context';
import { buildReviewQueue } from '@/features/review/queue';
import { useVocabulary } from '@/features/vocabulary/api';

export interface DashboardSummary {
  streak: number;
  wordsSaved: number;
}

async function count(promise: PromiseLike<{ count: number | null; error: unknown }>) {
  const { count, error } = await promise;
  if (error) throw error;
  return count ?? 0;
}

async function fetchSummary(): Promise<DashboardSummary> {
  const sb = getSupabase();
  // RLS limits every query to the signed-in user's rows.
  const [streakRes, wordsSaved] = await Promise.all([
    sb.rpc('get_learning_streak'),
    count(sb.from('vocabulary').select('id', { count: 'exact', head: true })),
  ]);
  if (streakRes.error) throw streakRes.error;
  return { streak: streakRes.data ?? 0, wordsSaved };
}

export function useDashboardSummary() {
  const user = useUser();
  return useQuery({ queryKey: ['dashboard', 'summary', user.id], queryFn: fetchSummary });
}

/** Cards in today's review queue for the language being studied (due + new up to the daily limit), as on the Review page. */
export function useDueToday(): number | undefined {
  const vocab = useVocabulary();
  const newToday = useNewReviewedToday();
  const newLimit = useNewLimit();
  const { lang: language } = useStudyLanguage();
  if (!vocab.data || !newToday.data || newLimit === undefined) return undefined;
  const newDoneToday = vocab.data.filter((w) => w.language === language && newToday.data.has(w.id)).length;
  return buildReviewQueue(vocab.data, { language, newLimit, newDoneToday }).queue.length;
}
