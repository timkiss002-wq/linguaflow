// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { isTypingKey, setTypingSound, typingSoundOn } from './typing-sound';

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
