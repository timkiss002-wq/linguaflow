import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useUser } from '@/features/auth/useAuth';
import { useNewReviewedToday } from '@/features/review/api';
import { useImportWords, useVocabulary, vocabKeys, vocabularyQuery } from '@/features/vocabulary/api';
import { useProfile } from '@/features/profile/api';
import { DEFAULT_SETTINGS } from '@/features/profile/schemas';
import { NOTEBOOK_PATHS } from '@/features/study/context';
import { DEFAULT_HSK_SETTINGS, unlockMore, type HskSettings } from '@/lib/hsk/plan';
import { toUserMessage } from '@/lib/errors';
import { loadChoices } from '@/lib/hsk/choice';
import { loadGap } from '@/lib/hsk/gap';
import { loadBook, seededIds } from '@/lib/hsk/words';
import type { SrsMode } from '@/lib/srs/sm2';
import { getSupabase } from '@/lib/supabase';
import { learntWords, planMove, seedNotebook, toNotebookRows, zhToday, type NotebookInsert, type OldCard, type OldInput } from './notebook';

export const hskKeys = {
  settings: (userId: string) => ['hsk-settings', userId] as const,
};

/** The word list (bundled JSON, loaded once, only on the Chinese site). */
export function useHskBook(enabled = true) {
  return useQuery({ queryKey: ['hsk-book'], queryFn: loadBook, staleTime: Infinity, gcTime: Infinity, enabled });
}

/** The gap-fill sentences of "Đục lỗ". */
export function useGapItems() {
  return useQuery({ queryKey: ['zh-gap'], queryFn: loadGap, staleTime: Infinity, gcTime: Infinity });
}

/** The reading questions of step 2 of "Ôn tập" and "In context" of the typing practice. */
export function useChoices(enabled = true) {
  return useQuery({ queryKey: ['zh-choice'], queryFn: loadChoices, staleTime: Infinity, gcTime: Infinity, enabled });
}

/** The words of the list the learner has learnt, read from the notebook (Sổ từ tiếng Trung). */
export function useLearntWords() {
  const book = useHskBook();
  const vocab = useVocabulary();
  const data = useMemo(() => (book.data && vocab.data ? learntWords(book.data, vocab.data) : undefined), [book.data, vocab.data]);
  return { data, error: book.error ?? vocab.error, refetch: () => Promise.all([book.refetch(), vocab.refetch()]) };
}

/** What there is to do today: cards due, new words done and left, and which words come next. */
export function useZhToday() {
  const book = useHskBook();
  const vocab = useVocabulary();
  const newToday = useNewReviewedToday();
  const settings = useHskSettings();
  return {
    data: book.data && vocab.data && newToday.data && settings.data !== undefined ? zhToday(book.data, vocab.data, newToday.data, settings.data ?? DEFAULT_HSK_SETTINGS) : undefined,
    error: book.error ?? vocab.error ?? newToday.error ?? settings.error,
    refetch: () => Promise.all([book.refetch(), vocab.refetch(), newToday.refetch(), settings.refetch()]),
  };
}

/** Puts today's new words into the notebook (those not there yet) and opens the review page, where they are learnt. */
export function useLearnToday() {
  const today = useZhToday();
  const add = useImportWords();
  const user = useUser();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  return {
    busy: busy || !today.data,
    go: async () => {
      setBusy(true);
      try {
        const rows = toNotebookRows(today.data?.toAdd ?? []);
        if (rows.length) {
          await add.mutateAsync({ rows, language: 'zh' });
          // the review page opens with the new words in it
          await qc.fetchQuery({ ...vocabularyQuery(user.id), staleTime: 0 });
        }
        navigate(NOTEBOOK_PATHS.zh.review);
      } catch (e) {
        toast.error(toUserMessage(e));
        setBusy(false);
      }
    },
  };
}

/** null = the Chinese site has not been started yet (no settings row). */
export function useHskSettings(enabled = true) {
  const user = useUser();
  return useQuery({
    queryKey: hskKeys.settings(user.id),
    enabled,
    queryFn: async (): Promise<HskSettings | null> => {
      const { data, error } = await getSupabase().from('hsk_settings').select('daily_new,bonus_day,bonus').maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

/** The spaced-repetition setting shared by the three languages (Cài đặt → Ôn tập). */
export function useSrsMode(): SrsMode {
  const { data } = useProfile();
  const s = data?.settings ?? DEFAULT_SETTINGS;
  return s.srsMode === 'fixed' ? { mode: 'fixed', intervals: s.fixedIntervals } : { mode: 'sm2' };
}

/** Returns the rows that were not there yet. */
async function insertWords(userId: string, rows: NotebookInsert[]) {
  const added: { id: string; term: string }[] = [];
  for (let i = 0; i < rows.length; i += 200) {
    const { data, error } = await getSupabase()
      .from('vocabulary')
      .upsert(
        rows.slice(i, i + 200).map((r) => ({ ...r, user_id: userId, language: 'zh' as const })),
        { onConflict: 'user_id,language,term_normalized', ignoreDuplicates: true },
      )
      .select('id,term');
    if (error) throw error;
    added.push(...data);
  }
  return added;
}

/** First visit: the first 100 HSK4 words go into the notebook as words in review, and the settings row is created. */
export function useStartHsk() {
  const user = useUser();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const book = await loadBook();
      await insertWords(user.id, seedNotebook(seededIds(book).map((id) => book.byId.get(id)!)));
      const { error } = await getSupabase().from('hsk_settings').upsert({ ...DEFAULT_HSK_SETTINGS }, { onConflict: 'user_id', ignoreDuplicates: true });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: vocabKeys.all(user.id) });
      qc.invalidateQueries({ queryKey: hskKeys.settings(user.id) });
    },
  });
}

const MOVED = 'zh:notebook-moved';
/** When this account's old progress was moved into the notebook, as this browser knows it. */
const movedHere = (userId: string) => {
  try {
    return localStorage.getItem(`${MOVED}:${userId}`);
  } catch {
    return null;
  }
};

const PAGE = 1000;
async function readAll<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw error;
    out.push(...(data as T[]));
    if ((data as T[]).length < PAGE) return out;
  }
}

/**
 * Brings the progress of the old Chinese word list (tables hsk_cards and hsk_review_inputs, left as they are) into the
 * notebook. The first time everything; after that only what was done on the old pages since (another tab or device that
 * still had them open), so a word deleted from the notebook does not come back. `ready`: the notebook can be shown.
 */
export function useMoveOldProgress() {
  const user = useUser();
  const qc = useQueryClient();
  const move = useQuery({
    queryKey: ['hsk-move', user.id],
    staleTime: Infinity,
    gcTime: Infinity,
    retry: 1,
    queryFn: async () => {
      const sb = getSupabase();
      const flag = await sb.from('progress_sync').select('value').eq('key', MOVED).maybeSingle();
      const since = (flag.data?.value as string | undefined) ?? movedHere(user.id);
      const at = new Date(Date.now() - 60_000).toISOString();
      const [cards, inputs] = await Promise.all([
        readAll<OldCard>((a, b) => {
          const q = sb.from('hsk_cards').select('word_id,status,interval_days,ease_factor,repetitions,lapses,due_at,learned_on,source,last_reviewed_at');
          return (since ? q.gt('last_reviewed_at', since) : q).order('word_id').range(a, b);
        }),
        readAll<OldInput>((a, b) => {
          const q = sb.from('hsk_review_inputs').select('word_id,input,correct,typing_level,typing_streak,last_typed_at');
          return (since ? q.gt('updated_at', since) : q).order('word_id').range(a, b);
        }),
      ]);
      let moved = 0;
      if (cards.length || inputs.length) {
        const [book, notebook] = await Promise.all([loadBook(), qc.fetchQuery(vocabularyQuery(user.id))]);
        const plan = planMove(book, cards, inputs, notebook);
        const added = await insertWords(user.id, plan.insert);
        const reviews = added.flatMap((w) => (plan.learntToday.has(w.term) ? [{ ...plan.learntToday.get(w.term)!, vocabulary_id: w.id }] : []));
        if (reviews.length) {
          const { error } = await sb.from('vocabulary_reviews').insert(reviews);
          if (error) throw error;
        }
        for (const { id, patch } of plan.update) {
          const { error } = await sb.from('vocabulary').update(patch).eq('id', id);
          if (error) throw error;
        }
        moved = plan.insert.length + plan.update.length;
        if (moved) await Promise.all([qc.invalidateQueries({ queryKey: vocabKeys.all(user.id) }), qc.invalidateQueries({ queryKey: ['new-reviewed-today', user.id] })]);
      }
      if (!since || moved) {
        // the date is kept with the account and in this browser: one of the two is enough
        await sb.from('progress_sync').upsert({ user_id: user.id, key: MOVED, value: at, updated_at: at }, { onConflict: 'user_id,key' });
        try {
          localStorage.setItem(`${MOVED}:${user.id}`, at);
        } catch {
          /* private mode */
        }
      }
      return moved;
    },
  });
  return { ready: move.isSuccess || Boolean(movedHere(user.id)), error: move.error, retry: () => void move.refetch() };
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
