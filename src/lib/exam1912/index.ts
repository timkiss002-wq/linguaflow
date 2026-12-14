/**
 * Writing sprint 13/12 → 19/12/2026 for the centre test, in the teacher's own template (class I1262).
 * The path goes: copy the frame → translate sentence by sentence → write the whole essay → write it against the clock.
 * Pure data and helpers. Content: content/exam-1912.json.
 */
import content from '../../../content/exam-1912.json';
import { guidedPrompt, type ChartSpec, type GuidedPrompt, type GuidedType } from '@/lib/writing/guided';

export const EXAM_DATE = '2026-12-19';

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

export type ExamTask = { id: string; title: string; detail: string; minutes: number; optional?: boolean } & (
  | { kind: 'frame'; type: string }
  | { kind: 'translate'; prompt: string; level: 1 | 2 }
  | { kind: 'write'; prompt: string; limit: number; outline: boolean }
  | { kind: 'check'; items: string[] }
);

export interface ExamDay {
  date: string;
  label: string;
  goal: string;
  tasks: ExamTask[];
}

const SELF_CHECK = [
  'Đếm từ: Task 2 ít nhất 250, Task 1 ít nhất 150',
  'Đọc to từng câu; câu quá dài thì tách thành 2 câu đơn',
  'Dò 6 lỗi hay gặp (ở cuối trang lộ trình)',
  'Viết lại 3 câu sai nhất',
];

export const EXAM_DAYS: ExamDay[] = [
  {
    date: '2026-12-13',
    label: 'Chủ nhật 13/12',
    goal: 'Làm quen khung Opinion (khoảng 40 phút).',
    tasks: [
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
    ],
  },
  {
    date: '2026-12-14',
    label: 'Thứ Hai 14/12',
    goal: 'Bài Opinion đầu tiên và bài Maps đầu tiên.',
    tasks: [
      { id: 'd14-a-tr', kind: 'translate', prompt: 'a', level: 1, title: 'Opinion A: dịch từng câu', detail: 'Có khung và từ gợi ý', minutes: 45 },
      { id: 'd14-a-wr', kind: 'write', prompt: 'a', limit: 55, outline: true, title: 'Opinion A: tự viết cả bài', detail: 'Được xem dàn ý và khung', minutes: 55 },
      { id: 'd14-map-tr', kind: 'translate', prompt: 'map', level: 1, title: 'Maps: dịch từng câu', detail: 'Làng Riverside', minutes: 25 },
      { id: 'd14-check', kind: 'check', title: 'Tự chữa bài hôm nay', detail: 'Ghi lại 3 lỗi mình hay mắc', minutes: 30, items: SELF_CHECK },
    ],
  },
  {
    date: '2026-12-15',
    label: 'Thứ Ba 15/12',
    goal: 'Opinion lần 2, Maps tự viết, làm quen Process.',
    tasks: [
      { id: 'd15-b-tr', kind: 'translate', prompt: 'b', level: 1, title: 'Opinion B: dịch từng câu', detail: 'Trẻ học qua tivi', minutes: 40 },
      { id: 'd15-b-wr', kind: 'write', prompt: 'b', limit: 45, outline: true, title: 'Opinion B: tự viết cả bài', detail: '45 phút, được xem dàn ý', minutes: 45 },
      { id: 'd15-map-wr', kind: 'write', prompt: 'map', limit: 25, outline: true, title: 'Maps: tự viết cả bài', detail: '25 phút', minutes: 25 },
      { id: 'd15-pro-tr', kind: 'translate', prompt: 'process', level: 1, title: 'Process: dịch từng câu', detail: 'Tái chế chai thủy tinh', minutes: 30, optional: true },
    ],
  },
  {
    date: '2026-12-16',
    label: 'Thứ Tư 16/12',
    goal: 'Dạng Two-part, Process và Line graph.',
    tasks: [
      { id: 'd16-c-tr', kind: 'translate', prompt: 'c', level: 1, title: 'Two-part C: dịch từng câu', detail: 'Game và thể thao', minutes: 40 },
      { id: 'd16-c-wr', kind: 'write', prompt: 'c', limit: 50, outline: true, title: 'Two-part C: tự viết cả bài', detail: 'Trả lời đủ cả 2 câu hỏi', minutes: 50 },
      { id: 'd16-pro-wr', kind: 'write', prompt: 'process', limit: 25, outline: true, title: 'Process: tự viết cả bài', detail: '25 phút', minutes: 25 },
      { id: 'd16-line-tr', kind: 'translate', prompt: 'line', level: 1, title: 'Line graph: dịch từng câu', detail: 'Đồ uống mỗi người', minutes: 30, optional: true },
    ],
  },
  {
    date: '2026-12-17',
    label: 'Thứ Năm 17/12',
    goal: 'Thi thử 1: đúng 60 phút, không xem dàn ý.',
    tasks: [
      { id: 'd17-d-tr', kind: 'translate', prompt: 'd', level: 2, title: 'Discuss D: dịch từng câu', detail: 'Chỉ có chức năng câu, không có khung', minutes: 45, optional: true },
      { id: 'd17-d-wr', kind: 'write', prompt: 'd', limit: 40, outline: false, title: 'Thi thử Task 2 (Discuss)', detail: '40 phút', minutes: 40 },
      { id: 'd17-line-wr', kind: 'write', prompt: 'line', limit: 20, outline: false, title: 'Thi thử Task 1 (Line graph)', detail: '20 phút', minutes: 20 },
      { id: 'd17-check', kind: 'check', title: 'Chữa bài thi thử', detail: 'Xem mình hụt giờ ở đâu', minutes: 40, items: SELF_CHECK },
    ],
  },
  {
    date: '2026-12-18',
    label: 'Thứ Sáu 18/12',
    goal: 'Thi thử 2, rồi nghỉ sớm.',
    tasks: [
      { id: 'd18-a-wr', kind: 'write', prompt: 'a', limit: 40, outline: false, title: 'Thi thử Task 2 (Opinion, viết lại)', detail: '40 phút. Nếu bài B yếu hơn thì mở lại bài B ngày 15/12 và chọn Viết lại từ đầu', minutes: 40 },
      { id: 'd18-map-wr', kind: 'write', prompt: 'map', limit: 20, outline: false, title: 'Thi thử Task 1 (Maps)', detail: '20 phút', minutes: 20 },
      { id: 'd18-check', kind: 'check', title: 'Đọc lại lỗi của mình rồi dừng học', detail: 'Ngủ sớm', minutes: 20, items: ['Đọc lại danh sách lỗi đã ghi', 'Đọc lại khung Opinion và Two-part', 'Dừng học Writing sau 21:00'] },
    ],
  },
  {
    date: EXAM_DATE,
    label: 'Thứ Bảy 19/12 (ngày thi)',
    goal: 'Không viết bài mới.',
    tasks: [
      {
        id: 'd19-exam',
        kind: 'check',
        title: 'Trước giờ thi',
        detail: '10 phút',
        minutes: 10,
        items: [
          'Đọc lại khung Opinion, Two-part và danh sách lỗi',
          'Trong phòng thi: đọc cả hai đề trước',
          'Task 2 khoảng 40 phút (5 phút lập ý, 30 viết, 5 soát), Task 1 khoảng 20 phút',
          'Không bỏ trống đoạn nào',
        ],
      },
    ],
  },
];

export const EXAM_TASKS: ExamTask[] = EXAM_DAYS.flatMap((d) => d.tasks);
export const examTask = (id: string) => EXAM_TASKS.find((t) => t.id === id);

/** Whole days left until the test, from a local yyyy-mm-dd. */
export const daysLeft = (today: string) => Math.round((Date.parse(EXAM_DATE) - Date.parse(today)) / 86_400_000);

export const COMMON_MISTAKES = [
  'Câu thiếu động từ, hoặc câu “Because…” đứng một mình.',
  'Sai hòa hợp chủ ngữ – động từ: people are, a student plays.',
  'Số nhiều và mạo từ: children (không phải childrens), a student.',
  'Sai thì: Task 2 chủ yếu hiện tại đơn; Maps dùng has / have been + V3; Process dùng is / are + V3.',
  'Chép nguyên câu đề vào mở bài: phải paraphrase.',
  'Câu quá dài nối bằng nhiều “and”, hoặc thiếu dấu phẩy sau Firstly, However, For example.',
];
