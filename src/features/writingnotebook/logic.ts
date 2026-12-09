import { makeCloze, type Cloze } from '@/lib/vocab/cloze';
import type { NewWritingSentence, WritingSentence } from './api';

export const ROUND_SIZE = 10;
export type Step = 1 | 2 | 3;
export const STEPS: Record<Step, { title: string; help: string }> = {
  1: { title: 'Bước 1 · Nghe và gõ lại', help: 'Nghe cụm từ rồi gõ lại đúng như vậy.' },
  2: { title: 'Bước 2 · Nhìn tiếng Việt, gõ tiếng Anh', help: 'Gõ cụm tiếng Anh có nghĩa như sau.' },
  3: { title: 'Bước 3 · Đục lỗ', help: 'Điền cụm còn thiếu vào câu.' },
};

/** The English sentence with the phrase blanked out; null when the phrase isn't in the sentence. */
export const clozeOf = (w: Pick<WritingSentence, 'phrase_en' | 'sentence_en'>): Cloze | null => makeCloze(w.sentence_en, w.phrase_en, 'en');

/** "substantial government funding" → "s________ g__________ f______" */
export function firstLetters(text: string): string {
  return text
    .split(/(\s+)/)
    .map((part) => (/\s/.test(part) || !part ? part : part[0] + '_'.repeat(Math.max(0, part.length - 1))))
    .join('');
}

export function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/**
 * Words to practise: explicit ids keep their order. Otherwise the ones that need it most come first —
 * never practised (newest first), then lowest level, then the longest since the last practice.
 */
export function buildRound(words: WritingSentence[], opts: { ids?: string[]; limit?: number } = {}): WritingSentence[] {
  const usable = words.filter((w) => clozeOf(w));
  if (opts.ids?.length) {
    const byId = new Map(usable.map((w) => [w.id, w]));
    return opts.ids.map((id) => byId.get(id)).filter((w): w is WritingSentence => Boolean(w)).slice(0, 50);
  }
  const rank = (w: WritingSentence) => (w.last_practiced_at ? 1 : 0);
  return [...usable]
    .sort((a, b) => {
      if (rank(a) !== rank(b)) return rank(a) - rank(b);
      if (!a.last_practiced_at) return b.created_at.localeCompare(a.created_at);
      return a.level - b.level || (a.last_practiced_at ?? '').localeCompare(b.last_practiced_at ?? '');
    })
    .slice(0, opts.limit ?? ROUND_SIZE);
}

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').toLowerCase();
export const matchesQuery = (w: WritingSentence, q: string) => {
  const needle = fold(q.trim());
  return !needle || [w.phrase_en, w.phrase_vi, w.sentence_en, w.sentence_vi, w.topic].some((v) => v && fold(v).includes(needle));
};

export type FormError = 'phrase' | 'phrase_vi' | 'sentence_vi' | 'sentence_en' | 'missing';
/** The add/edit form: the English sentence must contain the phrase, otherwise there is nothing to blank out in step 3. */
export function validateRow(r: NewWritingSentence): FormError | null {
  if (!r.phrase_en.trim()) return 'phrase';
  if (!r.phrase_vi.trim()) return 'phrase_vi';
  if (!r.sentence_vi.trim()) return 'sentence_vi';
  if (!r.sentence_en.trim()) return 'sentence_en';
  return makeCloze(r.sentence_en, r.phrase_en, 'en') ? null : 'missing';
}

export const FORM_ERROR_TEXT: Record<FormError, string> = {
  phrase: 'Nhập cụm từ tiếng Anh.',
  phrase_vi: 'Nhập nghĩa tiếng Việt của cụm từ.',
  sentence_vi: 'Nhập câu tiếng Việt.',
  sentence_en: 'Nhập câu tiếng Anh.',
  missing: 'Câu tiếng Anh phải chứa nguyên cụm từ ở trên (để đục lỗ ở bước 3).',
};

export interface PasteResult {
  rows: NewWritingSentence[];
  /** 1-based line numbers that were skipped, with the reason. */
  skipped: { line: number; reason: string }[];
}

/**
 * Pasted from a sheet (tab-separated) or typed with " | ": one entry per line, four columns —
 * cụm từ tiếng Anh · nghĩa tiếng Việt · câu tiếng Việt · câu tiếng Anh.
 */
export function parsePaste(text: string): PasteResult {
  const rows: NewWritingSentence[] = [];
  const skipped: PasteResult['skipped'] = [];
  const seen = new Set<string>();
  text.split(/\r?\n/).forEach((raw, i) => {
    if (!raw.trim()) return;
    const cols = (raw.includes('\t') ? raw.split('\t') : raw.split('|')).map((c) => c.trim());
    if (cols.length < 4) return skipped.push({ line: i + 1, reason: 'cần đủ 4 cột' });
    const [phrase_en, phrase_vi, sentence_vi, sentence_en] = cols as [string, string, string, string];
    const row = { phrase_en, phrase_vi, sentence_vi, sentence_en };
    const err = validateRow(row);
    if (err) return skipped.push({ line: i + 1, reason: FORM_ERROR_TEXT[err] });
    const key = phrase_en.toLowerCase();
    if (seen.has(key)) return skipped.push({ line: i + 1, reason: 'trùng cụm từ phía trên' });
    seen.add(key);
    rows.push(row);
  });
  return { rows, skipped };
}
