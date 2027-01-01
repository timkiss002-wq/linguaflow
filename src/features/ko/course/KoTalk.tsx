import type { Place } from '@/features/talk/PlacePicture';
import { TalkRun } from '@/features/talk/TalkRun';
import type { KoLesson } from '@/lib/ko/course';

const MINSU = { who: '민수', look: 'Nam', pitch: 0.85 };
const JISU = { who: '지수', look: 'Linh', pitch: 1.15 };
/** Who speaks first in the sessions where it is not simply Minsu or Jisu. */
const PEOPLE: Record<number, { who: string; about?: string; look: string; pitch: number }> = {
  1: MINSU, 2: MINSU, 13: JISU, 20: JISU, 23: JISU,
  12: { who: '종업원', about: 'nhân viên phục vụ', look: 'David', pitch: 0.85 },
  14: { who: '손님', about: 'khách, bạn là người bán', look: 'Mai', pitch: 1.1 },
  22: { who: '의사', about: 'bác sĩ', look: 'David', pitch: 0.75 },
  27: { who: '직원', about: 'nhân viên khách sạn', look: 'Mai', pitch: 1.1 },
  29: { who: '손님', about: 'khách, bạn làm ở bưu điện', look: 'Linh', pitch: 1.1 },
  36: { who: '손님', about: 'khách, bạn là người bán', look: 'Nam', pitch: 0.9 },
  38: { who: '미용사', about: 'thợ làm tóc', look: 'Mai', pitch: 1.1 },
};
const PLACES: [Place, number[]][] = [
  ['cafe', [11, 12, 13, 31, 32, 50]],
  ['supermarket', [14, 15, 36, 44]],
  ['home', [10, 28, 37, 38, 41, 54, 58, 59]],
  ['class', [3, 4, 5, 6, 24, 25, 40, 43, 45, 47, 51, 53]],
  ['clinic', [21, 22]],
];

export function KoTalk({ lesson, onDone }: { lesson: KoLesson; onDone: () => void }) {
  const me = lesson.dialogue[1]!.who;
  const person = PEOPLE[lesson.n] ?? (lesson.n % 2 ? JISU : MINSU);
  return (
    <TalkRun
      talk={{ lang: 'ko', place: PLACES.find(([, ns]) => ns.includes(lesson.n))?.[0] ?? 'park', ...person, seed: lesson.n, lines: lesson.dialogue.map((d) => ({ me: d.who === me, text: d.ko, vi: d.vi, wrong: d.wrong })) }}
      onDone={onDone}
    />
  );
}
