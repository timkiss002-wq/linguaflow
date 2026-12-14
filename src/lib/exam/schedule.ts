/**
 * The weeks before the centre's Speaking + Writing test on 19/12/2026 (plain data, no imports, so the path can use it).
 * 06/12 → 18/12 every day is a study day, the weekend included; 19/12 has no lessons. The sprint's own Writing,
 * Speaking and phrase exercises were replaced on 07/12/2026 by the daily gap-fill sentences (lib/gapfill).
 */
export const EXAM_START = '2026-12-06';
export const EXAM_END = '2026-12-18';
export const EXAM_DAY = '2026-12-19';
export const inExam = (date: string) => date >= EXAM_START && date <= EXAM_END;
