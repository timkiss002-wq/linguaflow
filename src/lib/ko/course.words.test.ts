import { describe, expect, it } from 'vitest';
import { COURSE } from './course';

/** Words that sentences used before the course taught them: each must be in a word list no later than that lesson. */
const TAUGHT_BY: [string, number][] = [
  ['씨', 1], ['이거', 2], ['그리고', 3], ['동생', 3], ['모두', 4], ['하다', 6], ['시험', 6], ['좋다', 6], ['주말', 7], ['빨리', 8],
  ['무슨', 9], ['너무', 10], ['드리다', 11], ['좀', 12], ['되다', 12], ['어떻다', 14], ['알다', 17], ['맞다', 17], ['가르치다', 18],
  ['왜', 19], ['대단하다', 21], ['내다', 23], ['때', 24], ['우리', 26], ['팔리다', 27], ['알아보다', 28], ['실례', 29], ['대화', 30],
];

describe('Korean course teaches a word before using it', () => {
  it('lists each word by the lesson that first uses it', () => {
    for (const [ko, lesson] of TAUGHT_BY) {
      const first = COURSE.find((l) => l.words.some((w) => w.ko === ko))?.n;
      expect(first, ko).toBeLessThanOrEqual(lesson);
    }
  });
});
