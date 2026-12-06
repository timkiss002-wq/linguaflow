import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useUser } from '@/features/auth/useAuth';
import type { HskCard } from '@/lib/hsk/plan';
import { getSupabase } from '@/lib/supabase';

/** Progress of each Hangul letter / word (same shape as the Chinese cards, so the same scheduler applies). */
export function useKoCards() {
  const user = useUser();
  return useQuery({
    queryKey: ['ko-cards', user.id],
    queryFn: async (): Promise<HskCard[]> => {
      const { data, error } = await getSupabase()
        .from('ko_cards')
        .select('word_id,status,interval_days,ease_factor,repetitions,lapses,due_at,learned_on,source,last_reviewed_at')
        .order('word_id');
      if (error) throw error;
      return (data as HskCard[]).map((c) => ({ ...c, interval_days: Number(c.interval_days), ease_factor: Number(c.ease_factor) }));
    },
  });
}

export function useSaveKoBatch() {
  const user = useUser();
  const qc = useQueryClient();
  return useMutation({
    scope: { id: 'ko-save' },
    mutationFn: async (rows: HskCard[]) => {
      const { error } = await getSupabase().from('ko_cards').upsert(rows, { onConflict: 'user_id,word_id' });
      if (error) throw error;
      return rows;
    },
    onSuccess: (rows) =>
      qc.setQueryData<HskCard[]>(['ko-cards', user.id], (old) => {
        const byId = new Map((old ?? []).map((c) => [c.word_id, c]));
        for (const r of rows) byId.set(r.word_id, r);
        return [...byId.values()];
      }),
  });
}
