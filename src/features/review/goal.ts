import { useMemo } from 'react';
import { useHskBook, useHskSettings } from '@/features/hsk/api';
import { nextWords, toNotebookRows, zhTerms } from '@/features/hsk/notebook';
import { useProfile } from '@/features/profile/api';
import { DEFAULT_SETTINGS } from '@/features/profile/schemas';
import { useImportWords, useVocabulary } from '@/features/vocabulary/api';
import { useWordFamilies } from '@/features/wordforms/api';
import { allowedToday, DEFAULT_HSK_SETTINGS } from '@/lib/hsk/plan';
import type { VocabRow } from '@/lib/vocab/csv';
import type { Family } from '@/lib/wordforms';
import { useStudyLanguage } from '@/features/study/context';
import { useNewReviewedToday } from './api';
import { isNewCard } from './queue';

/** Every day the learner studies at least this many new words (first review of a new card). */
export const DAILY_NEW_GOAL = 10;

/** New cards offered per day: the learner's setting, but never below the daily goal. */
export const newLimitFor = (newPerDay: number) => Math.max(DAILY_NEW_GOAL, newPerDay);

/**
 * New cards offered today in the language being studied: English as set in Cài đặt → Ôn tập, Chinese as set on its home
 * page (20 a day, plus what was unlocked today). undefined while loading.
 */
export function useNewLimit(): number | undefined {
  const { lang } = useStudyLanguage();
  const settings = useProfile().data?.settings ?? DEFAULT_SETTINGS;
  const hsk = useHskSettings(lang === 'zh');
  if (lang === 'en') return newLimitFor(settings.newPerDay);
  return hsk.data === undefined ? undefined : allowedToday(hsk.data ?? DEFAULT_HSK_SETTINGS);
}

export interface DailyGoal {
  learned: number;
  goal: number;
  done: boolean;
  /** new cards waiting in the notebook */
  available: number;
}

/** Today's goal for the language being studied: 10 new English words, or the day's new Chinese words. */
export function useDailyGoal(): DailyGoal | undefined {
  const newToday = useNewReviewedToday();
  const vocab = useVocabulary();
  const { lang } = useStudyLanguage();
  const limit = useNewLimit();
  return useMemo(() => {
    if (!newToday.data || !vocab.data || limit === undefined) return undefined;
    const goal = lang === 'zh' ? limit : DAILY_NEW_GOAL;
    const mine = vocab.data.filter((w) => w.language === lang);
    const learned = mine.filter((w) => newToday.data.has(w.id)).length;
    return { learned, goal, done: learned >= goal, available: mine.filter(isNewCard).length };
  }, [newToday.data, vocab.data, lang, limit]);
}

/** IELTS headwords from the word-family list that are not in the notebook yet (with a meaning and an example). */
export function starterWords(families: Family[], have: Set<string>, n: number): VocabRow[] {
  const out: VocabRow[] = [];
  for (const f of families) {
    const head = f.members.find((m) => m.word.toLowerCase() === f.id.toLowerCase()) ?? f.members[0];
    if (!head || have.has(head.word.toLowerCase())) continue;
    const ex = f.examples.find((e) => e.answer.toLowerCase().startsWith(head.word.toLowerCase())) ?? null;
    out.push({
      term: head.word,
      meaning_vi: head.meaning_vi,
      part_of_speech: head.pos,
      topic: 'IELTS',
      context_sentence: ex ? ex.sentence.replace(/[[\]]/g, '') : null,
      examples: [],
      reading: null,
    });
    if (out.length >= n) break;
  }
  return out;
}

/** Adds n more new words to the notebook: IELTS headwords in English, the next words of the HSK list in Chinese. */
export function useAddStarterWords() {
  const { lang } = useStudyLanguage();
  const families = useWordFamilies();
  const book = useHskBook(lang === 'zh');
  const vocab = useVocabulary();
  const imp = useImportWords();
  return {
    ready: Boolean((lang === 'zh' ? book.data : families.data) && vocab.data),
    pending: imp.isPending,
    add: (n: number) => {
      if (lang === 'zh') return imp.mutateAsync({ rows: toNotebookRows(nextWords(book.data!, zhTerms(vocab.data ?? []), n)), language: 'zh' });
      const have = new Set((vocab.data ?? []).filter((w) => w.language === 'en').map((w) => w.term.toLowerCase()));
      const rows = starterWords(families.data ?? [], have, n);
      return imp.mutateAsync({ rows, language: 'en' });
    },
  };
}
