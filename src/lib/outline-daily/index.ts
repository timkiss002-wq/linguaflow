import outlinesJson from '../../../content/daily/outlines.json';
import type { WriteItem } from '@/lib/practice/items';

/**
 * "Khung bài Writing" — one Task 2 question a day, written only as a frame (the class template of Lesson 22, 23, 27):
 * the thesis, then Main idea + Explanation for each body paragraph. Vietnamese → English, with the first letter of
 * every word shown as a hint, so the sentence pattern sticks before whole essays are written.
 */

export type OutlineRole = 'thesis' | 'b1-mi' | 'b1-ex' | 'b2-mi' | 'b2-ex';

export interface OutlineLine {
  role: OutlineRole;
  vi: string;
  en: string[];
}

export interface OutlineSet {
  id: string;
  topic: string;
  type: 'opinion' | 'discuss';
  prompt: string;
  /** the side written in Body 1 (less supported) and in Body 2 (supported) */
  a: string;
  b: string;
  lines: OutlineLine[];
}

export const OUTLINES = (outlinesJson as { sets: OutlineSet[] }).sets;
export const outlineById = (id: string) => OUTLINES.find((s) => s.id === id);
/** The n-th outline task of the path: the sets in order, then again from the start (repeating a frame is the point). */
export const outlineForIndex = (n: number) => OUTLINES[n % OUTLINES.length]!;

export const ROLE_LABEL: Record<OutlineRole, string> = {
  thesis: 'Intro · câu quan điểm',
  'b1-mi': 'Body 1 · Main idea',
  'b1-ex': 'Body 1 · Explanation',
  'b2-mi': 'Body 2 · Main idea',
  'b2-ex': 'Body 2 · Explanation',
};

export const TYPE_LABEL: Record<OutlineSet['type'], string> = {
  opinion: 'Opinion · To what extent do you agree or disagree?',
  discuss: 'Discussion + Opinion · Discuss both views and give your opinion',
};

/** Where each sentence of the frame comes from in the class template. */
export const ROLE_TIP: Record<OutlineSet['type'], Record<OutlineRole, string>> = {
  opinion: {
    thesis: 'While I acknowledge the benefits of A, I contend that B holds greater significance.',
    'b1-mi': 'Firstly, + Main idea (1 câu đơn) — Body 1 viết về phía ít ủng hộ hơn.',
    'b1-ex': 'For example, … , which … (ví dụ + hệ quả)',
    'b2-mi': 'The first reason is that + Main idea — Body 2 luôn là phía bạn ủng hộ.',
    'b2-ex': 'For example, … , which … (ví dụ + hệ quả)',
  },
  discuss: {
    thesis: 'While some people believe that …, I would argue that … .',
    'b1-mi': 'Firstly, + Main idea (1 câu đơn) — Body 1 là quan điểm bạn không chọn.',
    'b1-ex': 'For example, … , which … (ví dụ + hệ quả)',
    'b2-mi': 'One significant benefit of … is that … — Body 2 là quan điểm của bạn.',
    'b2-ex': 'For example, … , which … (ví dụ + hệ quả)',
  },
};

/** "For example, they can spend…" → "F__ e______, t___ c__ s____…": the first letter of each word, the rest as blanks. */
export function firstLetters(sentence: string): string {
  return sentence
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.replace(/^([^A-Za-z0-9]*)([A-Za-z0-9])(.*)$/, (_m, pre: string, first: string, rest: string) => pre + first + rest.replace(/[A-Za-z0-9]/g, '_')))
    .join(' ');
}

export function outlineItems(set: OutlineSet): WriteItem[] {
  return set.lines.map((l, i) => ({
    key: `o:${set.id}:${i}`,
    prompt: l.vi,
    en: l.en,
    letters: firstLetters(l.en[0]!),
    hint: `Mẫu câu: ${ROLE_TIP[set.type][l.role]}`,
    label: ROLE_LABEL[l.role],
    task: 'Dịch sang tiếng Anh theo khung bài',
    inflection: true,
  }));
}

/** An item of the frame from its key (`o:<set>:<line>`), for the weekend review of mistakes. */
export function outlineItemByKey(key: string): WriteItem | undefined {
  const [, id, i] = key.split(':');
  const set = id ? outlineById(id) : undefined;
  const item = set ? outlineItems(set)[Number(i)] : undefined;
  return item && { ...item, label: `Khung bài · ${set!.topic} · ${item.label}` };
}

export const outlineRunKey = (date: string) => `outline:${date}`;
