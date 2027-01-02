import { existsSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import { QUESTIONS, said } from '@/lib/cafe';
import { SCENES, answerOf } from '@/lib/grammar-ways';
import { TUNES } from '@/features/scenes/useConversation';
import { clipName } from './clips';

const DIR = 'public/sounds/talks';

it('has a recording for every line of every conversation and of the café on the home page, and none left over', () => {
  const names = new Set<string>();
  for (const s of SCENES) {
    for (const t of s.turns) [clipName(s.who, t.say), clipName(s.who, t.recast), clipName('me', answerOf(t))].forEach((n) => names.add(n));
    names.add(clipName(s.who, s.end));
    for (const p of s.patterns) [p.said, p.more].forEach((x) => names.add(clipName('me', x)));
  }
  for (const q of QUESTIONS) names.add(clipName(q.who, said(q.s)));
  expect([...names].filter((n) => !existsSync(`${DIR}/${n}.mp3`))).toEqual([]);
  expect(readdirSync(DIR).filter((f) => f.endsWith('.mp3') && !names.has(f.slice(0, -4)))).toEqual([]);
});

it('has a file for every piano piece of the café', () => {
  for (let n = 1; n <= TUNES; n++) expect(existsSync(`public/sounds/places/cafe-piano-${n}.mp3`)).toBe(true);
});
