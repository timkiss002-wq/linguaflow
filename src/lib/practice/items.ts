import phraseJson from '../../../content/roadmap/active-sentences.json';
import { compareEnglish } from '@/lib/compare/english';
import { normalise } from '@/lib/gapfill';
import { checkTranslation, expandContractions, type Checked } from '@/lib/grammar/drills';
import { ACTIVE_TOPICS, NEW_WORDS, activeExampleVi, passiveExampleVi, type ActiveWord, type Day } from '@/lib/roadmap/plan';
import { usesPhrase } from '@/lib/roadmap/sentences';

/** One sentence to write in English: the prompt (Vietnamese, or an English sentence to rewrite), the accepted answers, help. */
export interface WriteItem {
  key: string;
  /** what is shown: a Vietnamese sentence, or an English one to write again */
  prompt: string;
  en: string[];
  /** shown on request */
  hint?: string;
  /** always shown under the prompt: the first letter of every word of the answer: "F__ e______, …" */
  letters?: string;
  /** shown after checking */
  why?: string;
  /** a word / collocation the answer must contain (in any form) */
  mustUse?: string;
  /** small label above the prompt (topic, word…) */
  label?: string;
  /** a few emoji drawn as a little picture of the sentence */
  scene?: string;
  /** false: passive vocabulary — only has to be right in the end, not on the first try (default true) */
  graded?: boolean;
  /** grammar practice: a "spelling" slip that is really a grammar ending (work/works, bedroom/bedrooms, a/an) is wrong */
  inflection?: boolean;
  /** rewriting: the answer begins with these words (they need not be typed again) or uses this structure */
  start?: string;
  use?: string;
  /** commas, full stops and semicolons count (linking words: "However, …" / "; therefore, …") */
  punctuation?: boolean;
  /** instruction shown above the prompt instead of the mode's default one */
  task?: string;
  /** explain what is wrong word by word (lib/diagnose); the grammar points the sentence trains */
  diagnose?: string[];
}

/* ---------- Dịch ví dụ ---------- */

/** The example sentences of a day's words in Vietnamese, to translate back into English with the word. */
export function exampleItems(day: Day): WriteItem[] {
  const out: WriteItem[] = [];
  const passive = day.tasks.find((t) => t.kind === 'vocab-new');
  if (passive?.words) {
    for (const w of NEW_WORDS.slice(passive.words[0], passive.words[1])) {
      const vi = passiveExampleVi(w);
      if (vi && w.ex) out.push({ key: `p:${w.t}`, prompt: vi, en: [w.ex], hint: `${w.t} = ${w.m}`, mustUse: w.t, label: 'Từ thụ động', graded: false });
    }
  }
  const active = day.tasks.find((t) => t.kind === 'vocab-active');
  const topic = active?.active ? ACTIVE_TOPICS.find((x) => x.id === active.active!.topic) : undefined;
  if (topic && active?.active) {
    for (const w of topic.words.slice(active.active.from, active.active.to)) {
      const vi = activeExampleVi(topic.id, w);
      if (vi) out.push({ key: `a:${w.t}`, prompt: vi, en: [w.ex], hint: `${w.t} = ${w.m}`, mustUse: w.t, label: `Cụm chủ động · ${topic.vi}` });
    }
  }
  return out;
}

/* ---------- Dịch câu với cụm từ (bài cụm chủ động mỗi ngày) ---------- */

interface PhraseSentence {
  vi: string;
  en: string[];
  hint?: string;
}
const PHRASE_SENTENCES = (phraseJson as { items: Record<string, PhraseSentence[]> }).items;

/**
 * The day's active collocations, 3 simple Vietnamese sentences each, to translate into English with the collocation.
 * A collocation without its 3 sentences falls back to the Vietnamese version of its example, when there is one.
 */
export function phraseItems(topicId: string, words: ActiveWord[]): WriteItem[] {
  return words.flatMap((w) => {
    const list = PHRASE_SENTENCES[`${topicId}:${w.t}`];
    if (list?.length)
      return list.map((s, i) => ({
        key: `${w.t}:${i}`,
        prompt: s.vi,
        en: s.en,
        hint: s.hint ? `${w.t} = ${w.m} · ${s.hint}` : `${w.t} = ${w.m}`,
        mustUse: w.t,
        label: w.t,
      }));
    const vi = activeExampleVi(topicId, w);
    return vi ? [{ key: `${w.t}:ex`, prompt: vi, en: [w.ex], hint: `${w.t} = ${w.m}`, mustUse: w.t, label: w.t }] : [];
  });
}

/**
 * Is the word used? Collocations are written with placeholders ("equip students with", "broaden one's horizons"),
 * so the content words are matched in any form, like in "Viết 3–5 câu".
 */
export const usesWord = (text: string, word: string) => usesPhrase(text, word.replace(/\b(one's|its|their|his|her|sb|sth)\b/g, ' '));

/**
 * Check a written sentence. In "fix" mode a near miss is still a mistake: "student" for "students" is exactly the
 * error being trained, so only an exact match (contractions, capitals and punctuation aside) counts.
 */
export function checkWrite(item: WriteItem, answer: string, strict: boolean): Checked {
  const typed = item.start && !normalise(answer).startsWith(normalise(item.start)) ? `${item.start} ${answer}` : answer;
  const r0 = checkTranslation(item, typed);
  const r = item.punctuation && r0.verdict !== 'wrong' ? withPunctuation(item, typed, r0) : r0;
  if (r.verdict !== 'spelling') return r;
  if (strict || (item.inflection && r.diff.tokens.some((t) => t.kind === 'misspelled' && t.expected && t.actual && grammarSlip(t.expected, t.actual)))) return { ...r, verdict: 'wrong' };
  return r;
}

/** Same words as an answer: now the punctuation inside the sentence must match one of the answers too. */
function withPunctuation(item: WriteItem, typed: string, r: Checked): Checked {
  const trim = (x: string) => expandContractions(x).trim().replace(/[.!?]+$/, '');
  const mine = trim(typed);
  for (const a of item.en) if (compareEnglish(trim(a), mine, { ignorePunctuation: false }).isCorrect) return { ...r, verdict: 'correct', closest: a };
  const closest = r.closest;
  return { verdict: 'wrong', closest, diff: compareEnglish(trim(closest), mine, { ignorePunctuation: false }) };
}

const ENDINGS = ['s', 'es', 'd', 'ed', 'ing', 'er', 'est', 'n'];
/** Two words that differ only by a grammar ending: work / works, watch / watched, bedroom / bedrooms, a / an, study / studies. */
export function grammarSlip(a: string, b: string) {
  const x = a.toLowerCase();
  const y = b.toLowerCase();
  if (x === y) return false;
  const [s, l] = x.length <= y.length ? [x, y] : [y, x];
  if (l.startsWith(s) && ENDINGS.includes(l.slice(s.length))) return true;
  if (s.endsWith('y') && (l === `${s.slice(0, -1)}ies` || l === `${s.slice(0, -1)}ied`)) return true;
  if (s.endsWith('e') && (l === `${s.slice(0, -1)}ing` || l === `${s}d`)) return true;
  // doubled consonant: stop / stopped, run / running
  return l.length === s.length + 3 && l.startsWith(s) && l[s.length] === s.at(-1) && ['ed', 'ing'].some((e) => l.endsWith(e));
}
