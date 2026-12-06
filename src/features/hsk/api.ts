import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useUser } from '@/features/auth/useAuth';
import { useProfile } from '@/features/profile/api';
import { DEFAULT_SETTINGS } from '@/features/profile/schemas';
import { DEFAULT_HSK_SETTINGS, seedRows, unlockMore, type HskCard, type HskSettings } from '@/lib/hsk/plan';
import type { TypingState } from '@/lib/hsk/typing';
import { loadBook } from '@/lib/hsk/words';
import type { SrsMode } from '@/lib/srs/sm2';
import { getSupabase } from '@/lib/supabase';

export const hskKeys = {
  cards: (userId: string) => ['hsk-cards', userId] as const,
  settings: (userId: string) => ['hsk-settings', userId] as const,
};

/** The word list (bundled JSON, loaded once). */
export function useHskBook() {
  return useQuery({ queryKey: ['hsk-book'], queryFn: loadBook, staleTime: Infinity, gcTime: Infinity });
}

const PAGE = 1000;

/** All of the learner's word progress (up to ~4,400 rows: read in pages, the API returns 1,000 at most). */
export function useHskCards() {
  const user = useUser();
  return useQuery({
    queryKey: hskKeys.cards(user.id),
    queryFn: async () => {
      const out: HskCard[] = [];
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await getSupabase()
          .from('hsk_cards')
          .select('word_id,status,interval_days,ease_factor,repetitions,lapses,due_at,learned_on,source,last_reviewed_at')
          .order('word_id')
          .range(from, from + PAGE - 1);
        if (error) throw error;
        out.push(...(data as HskCard[]).map((c) => ({ ...c, interval_days: Number(c.interval_days), ease_factor: Number(c.ease_factor) })));
        if (data.length < PAGE) return out;
      }
    },
  });
}

/** null = the Chinese site has not been started yet (no settings row). */
export function useHskSettings() {
  const user = useUser();
  return useQuery({
    queryKey: hskKeys.settings(user.id),
    queryFn: async (): Promise<HskSettings | null> => {
      const { data, error } = await getSupabase().from('hsk_settings').select('daily_new,bonus_day,bonus').maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

/** Same spaced-repetition setting as the English review (Cài đặt → Ôn tập). */
export function useSrsMode(): SrsMode {
  const { data } = useProfile();
  const s = data?.settings ?? DEFAULT_SETTINGS;
  return s.srsMode === 'fixed' ? { mode: 'fixed', intervals: s.fixedIntervals } : { mode: 'sm2' };
}

/** First visit: the first 200 HSK4 words go into review, and the settings row is created. */
export function useStartHsk() {
  const user = useUser();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const book = await loadBook();
      const sb = getSupabase();
      const { error } = await sb.from('hsk_cards').upsert(seedRows(book), { onConflict: 'user_id,word_id', ignoreDuplicates: true });
      if (error) throw error;
      const { error: e2 } = await sb.from('hsk_settings').upsert({ ...DEFAULT_HSK_SETTINGS }, { onConflict: 'user_id', ignoreDuplicates: true });
      if (e2) throw e2;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: hskKeys.cards(user.id) });
      qc.invalidateQueries({ queryKey: hskKeys.settings(user.id) });
    },
  });
}

export function useUpdateHskSettings() {
  const user = useUser();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (next: HskSettings) => {
      const { error } = await getSupabase()
        .from('hsk_settings')
        .upsert({ ...next, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
      if (error) throw error;
      return next;
    },
    onSuccess: (next) => qc.setQueryData(hskKeys.settings(user.id), next),
  });
}

/** "Mở khóa thêm": one more day's new words, today only. */
export function useUnlockMore() {
  const update = useUpdateHskSettings();
  return { ...update, unlock: (s: HskSettings) => update.mutateAsync(unlockMore(s)) };
}

/** Save a finished batch of 10 (new words are inserted, reviewed words updated) in one request. */
export function useSaveBatch() {
  const user = useUser();
  const qc = useQueryClient();
  return useMutation({
    scope: { id: 'hsk-save' },
    mutationFn: async (rows: HskCard[]) => {
      const { error } = await getSupabase().from('hsk_cards').upsert(rows, { onConflict: 'user_id,word_id' });
      if (error) throw error;
      return rows;
    },
    onSuccess: (rows) => {
      qc.setQueryData<HskCard[]>(hskKeys.cards(user.id), (old) => {
        const byId = new Map((old ?? []).map((c) => [c.word_id, c]));
        for (const r of rows) byId.set(r.word_id, r);
        return [...byId.values()].sort((a, b) => a.word_id.localeCompare(b.word_id));
      });
    },
  });
}

export interface HskkAnswer {
  id: string;
  prompt_id: string;
  content: string;
  write_seconds: number;
  created_at: string;
}

/** Saved HSKK notes, newest first. */
export function useHskkAnswers() {
  const user = useUser();
  return useQuery({
    queryKey: ['hskk-answers', user.id],
    queryFn: async (): Promise<HskkAnswer[]> => {
      const { data, error } = await getSupabase().from('hskk_answers').select('id,prompt_id,content,write_seconds,created_at').order('created_at', { ascending: false }).limit(300);
      if (error) throw error;
      return data;
    },
  });
}

export function useSaveHskkAnswer() {
  const user = useUser();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (a: { prompt_id: string; content: string; write_seconds: number }) => {
      const { data, error } = await getSupabase().from('hskk_answers').insert(a).select('id,prompt_id,content,write_seconds,created_at').single();
      if (error) throw error;
      return data;
    },
    onSuccess: (row) => qc.setQueryData<HskkAnswer[]>(['hskk-answers', user.id], (old) => [row, ...(old ?? [])]),
  });
}

export function useDeleteHskkAnswer() {
  const user = useUser();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await getSupabase().from('hskk_answers').delete().eq('id', id);
      if (error) throw error;
      return id;
    },
    onSuccess: (id) => qc.setQueryData<HskkAnswer[]>(['hskk-answers', user.id], (old) => old?.filter((a) => a.id !== id)),
  });
}

export interface HskReviewInput {
  word_id: string;
  input: string;
  correct: boolean;
}

/** A row of the word list: "Ôn từ vựng" cell + typing progress. */
export type HskSheetRow = HskReviewInput & TypingState;

/** The "Ôn từ vựng" column of the word list (typed characters + Check TRUE/FALSE), all words. */
export function useHskReviewInputs() {
  const user = useUser();
  return useQuery({
    queryKey: ['hsk-review-inputs', user.id],
    queryFn: async () => {
      const out: HskSheetRow[] = [];
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await getSupabase().from('hsk_review_inputs').select('word_id,input,correct,typing_level,typing_streak,last_typed_at').order('word_id').range(from, from + PAGE - 1);
        if (error) throw error;
        out.push(...data);
        if (data.length < PAGE) return out;
      }
    },
  });
}

export function useSaveReviewInput() {
  const user = useUser();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (row: HskReviewInput) => {
      const { error } = await getSupabase()
        .from('hsk_review_inputs')
        .upsert({ ...row, updated_at: new Date().toISOString() }, { onConflict: 'user_id,word_id' });
      if (error) throw error;
      return row;
    },
    onMutate: (row) => patchRow(qc, user.id, row),
  });
}

function patchRow(qc: ReturnType<typeof useQueryClient>, userId: string, patch: Partial<HskSheetRow> & { word_id: string }) {
  qc.setQueryData<HskSheetRow[]>(['hsk-review-inputs', userId], (old) => {
    const prev = old?.find((r) => r.word_id === patch.word_id);
    const base: HskSheetRow = prev ?? { word_id: patch.word_id, input: '', correct: false, typing_level: 0, typing_streak: 0, last_typed_at: null };
    return [...(old ?? []).filter((r) => r.word_id !== patch.word_id), { ...base, ...patch }];
  });
}

/** Save one typing answer (level, run of right answers, time) without touching the "Ôn từ vựng" cell. */
export function useRecordHskTyping() {
  const user = useUser();
  const qc = useQueryClient();
  return useMutation({
    scope: { id: 'hsk-typing' },
    mutationFn: async (next: TypingState) => {
      const { error } = await getSupabase()
        .from('hsk_review_inputs')
        .upsert({ ...next, updated_at: new Date().toISOString() }, { onConflict: 'user_id,word_id' });
      if (error) throw error;
      return next;
    },
    onMutate: (next) => patchRow(qc, user.id, next),
  });
}
