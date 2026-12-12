// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { DEFAULT_PREFS, SWITCHES, isTypingKey, setSoundPrefs, setTypingSound, soundPrefs, synth, typingSoundOn } from './typing-sound';

const press = (el: Element, init: KeyboardEventInit) => {
  let hit = false;
  el.addEventListener('keydown', (e) => (hit = isTypingKey(e as KeyboardEvent)), { once: true });
  el.dispatchEvent(new KeyboardEvent('keydown', init));
  return hit;
};

it('clicks for typing in a text box only', () => {
  const text = document.createElement('input');
  const password = Object.assign(document.createElement('input'), { type: 'password' });
  expect(press(text, { key: 'a' })).toBe(true);
  expect(press(text, { key: 'Enter' })).toBe(true);
  expect(press(document.createElement('textarea'), { key: 'Process' })).toBe(true);
  expect(press(text, { key: 'Tab' })).toBe(false);
  expect(press(text, { key: 'c', ctrlKey: true })).toBe(false);
  expect(press(password, { key: 'a' })).toBe(false);
  expect(press(document.createElement('div'), { key: 'a' })).toBe(false);
});

it('is on until it is switched off', () => {
  expect(typingSoundOn()).toBe(true);
  setTypingSound(false);
  expect(typingSoundOn()).toBe(false);
});

it('keeps the chosen settings and repairs bad ones', () => {
  expect(soundPrefs()).toEqual(DEFAULT_PREFS);
  setSoundPrefs({ type: 'red', volume: 150 });
  expect(soundPrefs()).toMatchObject({ type: 'red', volume: 100, release: true });
  localStorage.setItem('ui:typing-sound:prefs', '{"type":"xx"}');
  expect(soundPrefs().type).toBe('real');
});

it('makes a loud key sound for every switch, a softer release', () => {
  const peak = (d: Float32Array) => d.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  for (const s of SWITCHES) {
    if (s.id === 'real') continue;
    expect(peak(synth(s.id, 'key', 44100))).toBeGreaterThan(0.9);
    expect(peak(synth(s.id, 'key', 44100))).toBeLessThanOrEqual(1);
    expect(peak(synth(s.id, 'release', 44100))).toBeLessThan(0.5);
  }
});
