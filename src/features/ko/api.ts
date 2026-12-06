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

export interface KoPartRow {
  lesson: number;
  part: 'words' | 'grammar' | 'talk';
  score: number;
  total: number;
  done_at: string;
}

/** Finished parts of the beginner course lessons. */
export function useKoParts() {
  const user = useUser();
  return useQuery({
    queryKey: ['ko-parts', user.id],
    queryFn: async (): Promise<KoPartRow[]> => {
      const { data, error } = await getSupabase().from('ko_lesson_parts').select('lesson,part,score,total,done_at');
      if (error) throw error;
      return data as KoPartRow[];
    },
  });
}

export function useSaveKoPart() {
  const user = useUser();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (row: Omit<KoPartRow, 'done_at'>) => {
      const full = { ...row, done_at: new Date().toISOString() };
      const { error } = await getSupabase().from('ko_lesson_parts').upsert(full, { onConflict: 'user_id,lesson,part' });
      if (error) throw error;
      return full;
    },
    onSuccess: (row) =>
      qc.setQueryData<KoPartRow[]>(['ko-parts', user.id], (old) => [...(old ?? []).filter((r) => !(r.lesson === row.lesson && r.part === row.part)), row]),
  });
}
