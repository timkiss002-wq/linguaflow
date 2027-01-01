import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { answerOf } from '@/lib/grammar-ways';
import { clipName } from '@/lib/speech/clips';
import { nextScene, parseTalks, withTalk } from '@/lib/talks/store';
import { missingFor, ZH_SCENES } from './talks';

describe('Chinese conversations', () => {
  it('are complete, each with its own points and patterns taken from the learner’s lines', () => {
    expect(ZH_SCENES).toHaveLength(24);
    for (const s of ZH_SCENES) {
      expect(s.look, s.id).toBeTruthy();
      expect(new Set(s.turns.map((t) => t.point)).size, s.id).toBe(s.turns.length);
      for (const t of s.turns) {
        expect(t.right, s.id).not.toBe(t.wrong);
        expect(t.name && t.rule && t.py && t.sayPy && t.recastPy, `${s.id} ${t.point}`).toBeTruthy();
      }
      for (const p of s.patterns) expect(s.turns.some((t) => answerOf(t).includes(p.said)), p.said).toBe(true);
    }
  });
  it('open with the words learnt: some at once, the rest along the road', () => {
    expect(ZH_SCENES.filter((s) => !missingFor(s, new Set()).length).length).toBeGreaterThanOrEqual(8);
    const last = ZH_SCENES.at(-1)!;
    expect(missingFor(last, new Set()).length).toBeGreaterThan(0);
    expect(missingFor(last, new Set(last.need))).toEqual([]);
  });
  it('go through the new ones first, then the ones with slips, then the oldest', () => {
    const open = ZH_SCENES.filter((s) => !s.need.length);
    expect(nextScene({}, open)).toBe(open[0]);
    let x = withTalk({}, open[0]!.id, ['de'], '2027-01-01');
    expect(nextScene(x, open)).toBe(open[1]);
    open.forEach((s, i) => (x = withTalk(x, s.id, i === 2 ? ['bi'] : [], `2027-01-0${i % 9}`)));
    expect(nextScene(x, open)).toBe(open[2]);
    expect(x[open[0]!.id]!.times).toBe(2);
    expect(parseTalks('[oops')).toEqual({});
  });
  it('have a recording for every line, and none left over', () => {
    const names = new Set<string>();
    for (const s of ZH_SCENES) {
      for (const t of s.turns) [clipName(s.who, t.say, 'zh'), clipName(s.who, t.recast, 'zh'), clipName('me', answerOf(t), 'zh')].forEach((n) => names.add(n));
      names.add(clipName(s.who, s.end, 'zh'));
      for (const p of s.patterns) [p.said, p.more].forEach((t) => names.add(clipName('me', t, 'zh')));
    }
    const dir = 'public/sounds/talks-zh';
    expect([...names].filter((n) => !existsSync(`${dir}/${n}.mp3`))).toEqual([]);
    expect(readdirSync(dir).filter((f) => !names.has(f.slice(0, -4)))).toEqual([]);
  });
});
