/**
 * Writing review: seven essays in the teacher's own template (class I1262), each practised the same way —
 * translate sentence by sentence → write the whole essay with the outline → write it against the clock.
 * It began as the sprint for the centre test of 19/12/2026, hence the names of this folder, the content file and the
 * task ids: the ids are the keys of saved progress and drafts, so they must not change.
 * Pure data and helpers. Content: content/exam-1912.json.
 */
import content from '../../../content/exam-1912.json';
import { guidedPrompt, type ChartSpec, type GuidedPrompt, type GuidedType } from '@/lib/writing/guided';

export const EXAM_TYPES = content.types as GuidedType[];

interface RawPrompt {
  id: string;
  type: string;
  title: string;
  prompt: string;
  prompt_vi: string;
  ideas_vi: string[];
  sentences: string[][];
  /** Task 1: id of the guided prompt whose figure is reused */
  chartFrom?: string;
}

export const EXAM_PROMPTS: GuidedPrompt[] = (content.prompts as RawPrompt[]).map(({ chartFrom, sentences, ...p }) => ({
  ...p,
  task: `exam1912-${p.id}`,
  chart: chartFrom ? (guidedPrompt(chartFrom)?.chart as ChartSpec | undefined) : undefined,
  // One model per sentence: the runner compares against the three bands, so they are the same text here.
  sentences: sentences.map(([slot = '', vi = '', en = '']) => ({ slot, vi, en: { '5.5': en, '6.5': en, '7.5': en } })),
}));

export const examType = (id: string) => EXAM_TYPES.find((t) => t.id === id)!;
export const examPrompt = (id: string) => EXAM_PROMPTS.find((p) => p.id === id)!;

export type ExamTask = { id: string; title: string; detail: string; minutes: number } & (
  | { kind: 'frame'; type: string }
  | { kind: 'translate'; prompt: string; level: 1 | 2 }
  | { kind: 'write'; prompt: string; limit: number; outline: boolean }
  | { kind: 'check'; items: string[] }
);

/** One essay and the steps to practise it, in order. */
export interface ReviewEssay {
  prompt: string;
  steps: ExamTask[];
}

export const WARM_UP: ExamTask[] = [
  { id: 'd13-frame', kind: 'frame', type: 'thay-opinion', title: 'Gõ lại khung Opinion', detail: '15 cụm cố định của thầy', minutes: 25 },
  {
    id: 'd13-read',
    kind: 'check',
    title: 'Đọc 4 đề Task 2 và gọi tên dạng',
    detail: 'Gạch từ khóa, chưa cần viết',
    minutes: 15,
    items: [
      'Đề “education / leisure activities” → Opinion',
      'Đề “children learn by watching television” → Opinion',
      'Đề “computer games / sports” → Two-part (2 câu hỏi)',
      'Đề “television content / viewing time” → Discuss both views',
    ],
  },
];

const translate = (id: string, prompt: string, minutes: number, level: 1 | 2 = 1): ExamTask => ({
  id, prompt, minutes, level, kind: 'translate', title: 'Dịch từng câu', detail: level === 1 ? 'Có khung và từ gợi ý' : 'Chỉ có chức năng câu, không có khung',
});
const write = (id: string, prompt: string, limit: number): ExamTask => ({ id, prompt, limit, minutes: limit, outline: true, kind: 'write', title: 'Tự viết cả bài', detail: 'Được xem dàn ý và khung' });
const timed = (id: string, prompt: string, limit: number): ExamTask => ({ id, prompt, limit, minutes: limit, outline: false, kind: 'write', title: 'Viết bấm giờ', detail: 'Không xem dàn ý' });

export const TASK2_ESSAYS: ReviewEssay[] = [
  { prompt: 'a', steps: [translate('d14-a-tr', 'a', 45), write('d14-a-wr', 'a', 55), timed('d18-a-wr', 'a', 40)] },
  { prompt: 'b', steps: [translate('d15-b-tr', 'b', 40), write('d15-b-wr', 'b', 45)] },
  { prompt: 'c', steps: [translate('d16-c-tr', 'c', 40), write('d16-c-wr', 'c', 50)] },
  { prompt: 'd', steps: [translate('d17-d-tr', 'd', 45, 2), timed('d17-d-wr', 'd', 40)] },
];

export const TASK1_ESSAYS: ReviewEssay[] = [
  { prompt: 'map', steps: [translate('d14-map-tr', 'map', 25), write('d15-map-wr', 'map', 25), timed('d18-map-wr', 'map', 20)] },
  { prompt: 'process', steps: [translate('d15-pro-tr', 'process', 30), write('d16-pro-wr', 'process', 25)] },
  { prompt: 'line', steps: [translate('d16-line-tr', 'line', 30), timed('d17-line-wr', 'line', 20)] },
];

export const EXAM_TASKS: ExamTask[] = [...WARM_UP, ...[...TASK2_ESSAYS, ...TASK1_ESSAYS].flatMap((e) => e.steps)];
export const examTask = (id: string) => EXAM_TASKS.find((t) => t.id === id);

export const COMMON_MISTAKES = [
  'Câu thiếu động từ, hoặc câu “Because…” đứng một mình.',
  'Sai hòa hợp chủ ngữ – động từ: people are, a student plays.',
  'Số nhiều và mạo từ: children (không phải childrens), a student.',
  'Sai thì: Task 2 chủ yếu hiện tại đơn; Maps dùng has / have been + V3; Process dùng is / are + V3.',
  'Chép nguyên câu đề vào mở bài: phải paraphrase.',
  'Câu quá dài nối bằng nhiều “and”, hoặc thiếu dấu phẩy sau Firstly, However, For example.',
];
