import { describe, expect, it } from 'vitest';
import { MAX_GAIN, normalizeGain } from './playLoud';

describe('normalizeGain', () => {
  it('lifts a quiet take to about 90 %, never turns a loud one down, and caps the boost', () => {
    expect(normalizeGain(0.3)).toBeCloseTo(3, 5);
    expect(normalizeGain(0.95)).toBe(1);
    expect(normalizeGain(0.01)).toBe(MAX_GAIN);
    expect(normalizeGain(0)).toBe(1);
  });
});
