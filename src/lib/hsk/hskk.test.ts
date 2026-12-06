import { describe, expect, it } from 'vitest';
import { clock, hanCount, mmss, PROMPTS, suggest } from './hskk';

describe('HSKK prompts', () => {
  it('has prompts for HSK4, 5 and 6, each with a plan, ideas and sheet words', () => {
    expect(PROMPTS.filter((p) => p.level === 4)).toHaveLength(30);
    expect(PROMPTS.filter((p) => p.level === 5)).toHaveLength(15);
    expect(PROMPTS.filter((p) => p.level === 6)).toHaveLength(10);
    expect(new Set(PROMPTS.map((p) => p.id)).size).toBe(PROMPTS.length);
    for (const p of PROMPTS) {
      expect(p.steps.length, p.id).toBeGreaterThanOrEqual(3);
      expect(p.ideas.length, p.id).toBeGreaterThan(0);
      expect(p.words.length, p.id).toBeGreaterThanOrEqual(5);
      expect(p.words.every((w) => w.level <= p.level), p.id).toBe(true);
    }
  });
});

describe('8-minute clock', () => {
  it('shows ideas for 1 minute, then 7 minutes to type, then stops', () => {
    expect(clock(0, 0)).toEqual({ phase: 'hint', left: 60, total: 480 });
    expect(clock(0, 59_500).phase).toBe('hint');
    expect(clock(0, 60_000)).toEqual({ phase: 'write', left: 420, total: 420 });
    expect(clock(0, 479_000).phase).toBe('write');
    expect(clock(0, 480_000)).toEqual({ phase: 'done', left: 0, total: 0 });
    expect(mmss(420)).toBe('7:00');
    expect(mmss(65)).toBe('1:05');
  });

  it('counts Chinese characters only', () => {
    expect(hanCount('我喜欢跑步, ok!')).toBe(5);
  });
});

describe('suggest', () => {
  it('prefers an undone prompt whose words are already learnt', () => {
    const target = PROMPTS.find((p) => p.id === 'hskk-4-09')!;
    const p = suggest(4, new Set(target.words.map((w) => w.hz)), new Set());
    expect(p?.id).toBe('hskk-4-09');
    expect(suggest(4, new Set(target.words.map((w) => w.hz)), new Set(['hskk-4-09']))?.id).not.toBe('hskk-4-09');
  });
});
