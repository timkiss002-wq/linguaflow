import topicsJson from '../../../content/speaking/topics.json';
import { compareEnglish } from '@/lib/compare/english';
import { checkWrite } from '@/lib/practice/items';
import type { CompareResult } from '@/lib/compare';

/**
 * Speaking, practised like the vocabulary: for every answer — (1) build the thinking (order the outline, learn the
 * method it uses), (2) listen slowly and type each sentence again, (3) translate each sentence from Vietnamese.
 * A wrong answer has to be typed again correctly before moving on; only the first answer counts.
 */

export type Method = 'short' | 'cue' | 'essence' | 'aspects' | 'compare' | 'counter' | 'example' | 'predict' | 'cause';

export const METHODS: Record<Method, { name: string; how: string }> = {
  short: { name: 'Part 1 · trả lời thẳng + 1 ý', how: 'Trả lời thẳng câu hỏi (yes / no / tên cụ thể), rồi thêm đúng 1 lý do hoặc ví dụ, có cảm xúc cá nhân. 2–3 câu là đủ.' },
  cue: { name: 'Theo gợi ý cue card', how: 'Part 2: đi lần lượt từng gợi ý (ai / ở đâu / làm gì / vì sao), mỗi gợi ý 2–4 câu, có chi tiết và cảm nhận cá nhân.' },
  essence: { name: 'Bản chất → lợi ích → cơ chế', how: 'Thứ đó sinh ra để làm gì (bản chất) → nhờ vậy có lợi ích gì → cơ chế khiến nó tác động / lan rộng → kết luận.' },
  aspects: { name: 'Quan điểm + các khía cạnh', how: 'Câu topic nêu quan điểm (yes / no) → khía cạnh 1 (vd: trường học) → khía cạnh 2 (vd: cuộc sống cá nhân) → gom lại một câu kết.' },
  compare: { name: 'So sánh', how: 'Đặt hai thứ cạnh nhau theo cùng tiêu chí (In the past… / Nowadays…, On the other hand…), rồi rút ra kết luận.' },
  counter: { name: 'Phản biện', how: 'Nêu ý kiến phổ biến (Some people say…) → However, góc nhìn ngược lại → giải thích → kết luận.' },
  example: { name: 'Chứng minh bằng ví dụ', how: 'Quan điểm → một ví dụ cụ thể (In my case…) → kết quả của ví dụ → This shows that… (khái quát).' },
  predict: { name: 'Dự đoán', how: 'Nêu dự đoán rõ ràng (will / will probably) → lý do dựa trên xu hướng hiện tại → hệ quả.' },
  cause: { name: 'Nguyên nhân – hệ quả', how: 'Mỗi nguyên nhân đi kèm hệ quả của nó; có thể nối thành chuỗi (A → B → C).' },
};

export interface SpeakLine {
  role: string;
  en: string[];
  vi: string;
  /** emotion words in the answer, highlighted */
  emo?: string[];
}
export interface SpeakSection {
  id: string;
  part: 1 | 2 | 3;
  question: string;
  questionVi: string;
  method: Method;
  /** the thinking, in Vietnamese, in the order the answer follows */
  outline: string[];
  lines: SpeakLine[];
  why?: string;
}
export interface SpeakTopic {
  id: string;
  kind: string;
  title: string;
  cue: string;
  bullets: string[];
  sections: SpeakSection[];
}

export const TOPICS = (topicsJson as { topics: SpeakTopic[] }).topics;
export const topicById = (id: string) => TOPICS.find((t) => t.id === id);
/** Every answer of every topic, in the order they are learned on the path (one new answer a weekday). */
export const SECTION_ORDER = TOPICS.flatMap((t) => t.sections.map((s) => ({ topic: t, section: s, key: `${t.id}:${s.id}` })));
export const sectionByKey = (key: string) => SECTION_ORDER.find((x) => x.key === key);

/** Dictation plays at 0.7 × the learner's usual listening speed (never below 0.5). */
export const DICTATION_FACTOR = 0.7;
export const dictationRate = (usual: number) => Math.max(0.5, Math.round(usual * DICTATION_FACTOR * 100) / 100);

/** Listening: the sentence as heard, punctuation and capitals aside. */
export const checkDictation = (line: SpeakLine, typed: string): CompareResult => compareEnglish(line.en[0]!, typed, { ignorePunctuation: true });

/** Translation: any accepted answer, a small spelling slip allowed (like the daily translation). */
export function checkSpeakTranslation(line: SpeakLine, typed: string) {
  const r = checkWrite({ key: '', prompt: line.vi, en: line.en, inflection: true }, typed, false);
  return { ok: r.verdict !== 'wrong', diff: r.diff, closest: r.closest };
}

/* ---------- progress (kept in this browser) ---------- */

export type Step = 'think' | 'listen' | 'translate';
export const STEPS: { id: Step; name: string }[] = [
  { id: 'think', name: 'Tư duy · xếp dàn ý' },
  { id: 'listen', name: 'Nghe chậm & gõ lại' },
  { id: 'translate', name: 'Dịch Việt → Anh' },
];
export interface StepResult {
  score: number;
  total: number;
  at: string;
}
type Store = Record<string, Partial<Record<Step, StepResult>>>;
const KEY = 'speaking:v1';
function read(): Store {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Store;
  } catch {
    return {};
  }
}
export const sectionKey = (topic: string, section: string) => `${topic}:${section}`;
export const progressOf = (topic: string, section: string) => read()[sectionKey(topic, section)] ?? {};
export function saveStep(topic: string, section: string, step: Step, score: number, total: number) {
  const all = read();
  const k = sectionKey(topic, section);
  const prev = all[k]?.[step];
  if (!prev || score >= prev.score) all[k] = { ...all[k], [step]: { score, total, at: new Date().toISOString() } };
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* private mode */
  }
}
export const sectionDone = (topic: string, section: string) => STEPS.every((s) => progressOf(topic, section)[s.id]);
export const topicProgress = (t: SpeakTopic) => ({ done: t.sections.filter((s) => sectionDone(t.id, s.id)).length, total: t.sections.length });

/** Points of a step (same pool as Writing): 5 per first answer right, +10 for the step. */
export const stepPoints = (score: number) => score * 5 + 10;

/** Deterministic shuffle that never returns the original order (for the outline). */
export function shuffleOutline<T>(xs: T[], seed: string): T[] {
  if (xs.length < 2) return [...xs];
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out.every((x, i) => x === xs[i]) ? [...out.slice(1), out[0]!] : out;
}
