import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useUser } from '@/features/auth/useAuth';
import { getSupabase } from '@/lib/supabase';
import type { Tables } from '@/types/database';

export type WritingSentence = Tables<'writing_sentences'>;

export interface NewWritingSentence {
  phrase_en: string;
  phrase_vi: string;
  sentence_vi: string;
  sentence_en: string;
  topic?: string | null;
}

export const wsKeys = { all: (userId: string) => ['writing-sentences', userId] as const };

export class DuplicatePhraseError extends Error {
  constructor(phrase: string) {
    super(`"${phrase}" đã có trong Sổ từ writing.`);
  }
}

/** The whole notebook, newest first. Filtering happens in the browser. */
export function useWritingSentences() {
  const user = useUser();
  return useQuery({
    queryKey: wsKeys.all(user.id),
    queryFn: async (): Promise<WritingSentence[]> => {
      const { data, error } = await getSupabase().from('writing_sentences').select('*').order('created_at', { ascending: false }).limit(5000);
      if (error) throw error;
      return data;
    },
  });
}

export function useAddWritingSentences() {
  const user = useUser();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (rows: NewWritingSentence[]) => {
      let inserted = 0;
      for (let i = 0; i < rows.length; i += 200) {
        const { data, error } = await getSupabase()
          .from('writing_sentences')
          .upsert(rows.slice(i, i + 200), { onConflict: 'user_id,phrase_en', ignoreDuplicates: true })
          .select('id');
        // a duplicate phrase is skipped by the upsert; the page also compares case-insensitively before saving
        if (error?.code === '23505') throw new DuplicatePhraseError(rows[i]?.phrase_en ?? '');
        if (error) throw error;
        inserted += data.length;
      }
      return { inserted, duplicates: rows.length - inserted };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: wsKeys.all(user.id) }),
  });
}

export function useUpdateWritingSentence() {
  const user = useUser();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: NewWritingSentence }) => {
      const { data, error } = await getSupabase().from('writing_sentences').update(patch).eq('id', id).select('*').single();
      if (error?.code === '23505') throw new DuplicatePhraseError(patch.phrase_en);
      if (error) throw error;
      return data;
    },
    onSuccess: (row) => qc.setQueryData<WritingSentence[]>(wsKeys.all(user.id), (old) => old?.map((w) => (w.id === row.id ? row : w))),
  });
}

export function useDeleteWritingSentences() {
  const user = useUser();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await getSupabase().from('writing_sentences').delete().in('id', ids);
      if (error) throw error;
      return ids;
    },
    onSuccess: (ids) => qc.setQueryData<WritingSentence[]>(wsKeys.all(user.id), (old) => old?.filter((w) => !ids.includes(w.id))),
  });
}

/** After a round: right on the first try in all three steps → level up; otherwise one level down and the miss is counted. */
export function useRecordWritingRound() {
  const user = useUser();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (results: { id: string; allRight: boolean; level: number; wrong_count: number }[]) => {
      const now = new Date().toISOString();
      const rows = await Promise.all(
        results.map(async (r) => {
          const { data, error } = await getSupabase()
            .from('writing_sentences')
            .update({ level: nextLevel(r.level, r.allRight), wrong_count: r.wrong_count + (r.allRight ? 0 : 1), last_practiced_at: now })
            .eq('id', r.id)
            .select('*')
            .single();
          if (error) throw error;
          return data;
        }),
      );
      return rows;
    },
    onSuccess: (rows) =>
      qc.setQueryData<WritingSentence[]>(wsKeys.all(user.id), (old) => old?.map((w) => rows.find((r) => r.id === w.id) ?? w)),
  });
}

export const nextLevel = (level: number, allRight: boolean) => (allRight ? Math.min(4, level + 1) : Math.max(0, level - 1));
