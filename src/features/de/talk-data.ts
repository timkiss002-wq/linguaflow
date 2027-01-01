import type { TalkData } from '@/features/talk/data';
import type { DeLesson } from '@/lib/de/course';

/** Looks of the people the learner talks to (drawn for the English conversations) and how high their voice is. */
const PEOPLE: Record<string, { look: string; pitch: number; about?: string }> = {
  Anna: { look: 'Linh', pitch: 1.15 },
  'Frau Berg': { look: 'Mai', pitch: 1.05 },
  Mutter: { look: 'Mai', pitch: 1.1, about: 'mẹ' },
  Max: { look: 'Nam', pitch: 0.85 },
  Tom: { look: 'Nam', pitch: 1.35, about: 'con bạn' },
  'Herr Berg': { look: 'David', pitch: 0.75 },
  Kellner: { look: 'David', pitch: 0.8, about: 'bồi bàn' },
};

export function deTalk(lesson: DeLesson): TalkData {
  const who = lesson.talk.find((t) => t.who !== 'Du')!.who;
  return { lang: 'de', place: lesson.place, who, ...(PEOPLE[who] ?? PEOPLE.Anna!), seed: lesson.n, lines: lesson.talk.map((t) => ({ me: t.who === 'Du', text: t.de, vi: t.vi, wrong: t.wrong })) };
}
