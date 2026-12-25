import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useUser } from '@/features/auth/useAuth';
import { useStudyLanguage } from '@/features/study/context';
import { useVocabulary } from '@/features/vocabulary/api';
import type { InsightData } from '@/lib/personal/insights';
import { getSupabase } from '@/lib/supabase';

/** The notebook holds English and Chinese words: reviews and forgotten words are those of the language being studied. */
export function useInsightData(days: number) {
  const user = useUser();
  const { lang } = useStudyLanguage();
  const words = useVocabulary().data;
  const report = useQuery({
    queryKey: ['insights', user.id, days],
    queryFn: async () => {
      const { data, error } = await getSupabase().rpc('get_insight_data', { p_days: days });
      if (error) throw error;
      return data as unknown as InsightData;
    },
  });
  const data = useMemo(
    () =>
      report.data && {
        ...report.data,
        reviews: report.data.reviews.filter((r) => r.language === lang),
        // the report lists the ten most forgotten of both languages
        leeches: ((words as InsightData['leeches'] | undefined) ?? report.data.leeches)
          .filter((w) => w.language === lang && w.lapses >= 2)
          .sort((a, b) => b.lapses - a.lapses || a.term.localeCompare(b.term))
          .slice(0, 10),
      },
    [report.data, words, lang],
  );
  return { data, isError: report.isError, error: report.error, refetch: report.refetch };
}
