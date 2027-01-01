import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { voiceLines } from '../../../scripts/voice-lines';
import { answerOf } from '@/lib/grammar-ways';
import { COURSE as DE, grammarQuestions, soundQuestions, talkQuestions, wordQuestions } from '@/lib/de/course';
import { SOUND_LESSONS } from '@/lib/de/sounds';
import { clipName, NARRATOR } from '@/lib/speech/clips';
import { DE_SCENES, KO_SCENES, reached } from './scenes';

describe('Korean and German conversations by situation', () => {
  it('are complete and in the order in which they open', () => {
    expect([KO_SCENES.length, DE_SCENES.length]).toEqual([16, 13]);
    for (const list of [KO_SCENES, DE_SCENES]) {
      expect(list.map((s) => s.after)).toEqual(list.map((s) => s.after).sort((a, b) => a - b));
      for (const s of list) {
        expect(s.look, s.id).toBeTruthy();
        for (const t of s.turns) expect(t.right !== t.wrong && t.name && t.rule, `${s.id} ${t.point}`).toBeTruthy();
        for (const p of s.patterns) expect(s.turns.some((t) => answerOf(t).includes(p.said)), p.said).toBe(true);
      }
    }
  });
  it('open up to the first lesson that lacks words or grammar', () => {
    const done = new Set(['1:words', '1:grammar', '2:words', '2:grammar', '3:words', '4:words', '4:grammar']);
    expect(reached((n, p) => done.has(`${n}:${p}`), 30)).toBe(2);
    expect(reached(() => true, 30)).toBe(30);
  });
  it('have a recording for every line, and none left over', () => {
    const names = { ko: new Set<string>(), de: new Set<string>() };
    for (const [lang, who, text] of voiceLines()) names[lang].add(`${clipName(who, text, lang)}.mp3`);
    for (const lang of ['ko', 'de'] as const) {
      const dir = `public/sounds/talks-${lang}`;
      expect([...names[lang]].filter((n) => !existsSync(`${dir}/${n}`))).toEqual([]);
      expect(readdirSync(dir).filter((n) => !names[lang].has(n))).toEqual([]);
    }
  });
  it('the German questions are all read from recordings', () => {
    const qs = [...DE.flatMap((l) => [...wordQuestions(l.words, 1), ...grammarQuestions(l, 1), ...talkQuestions(l, 1)]), ...SOUND_LESSONS.flatMap((l) => soundQuestions(l, 1))];
    const said = qs.flatMap((q) => (q.say ? [q.say] : []));
    expect(said.filter((t) => !existsSync(`public/sounds/talks-de/${clipName(NARRATOR, t, 'de')}.mp3`))).toEqual([]);
  });
});
