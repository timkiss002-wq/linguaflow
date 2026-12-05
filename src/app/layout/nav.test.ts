import { expect, it } from 'vitest';
import { SECTIONS, isFocusRoute, sectionFor, tabFor } from './nav';

it('has five areas without Listening, dictation or Chinese, and a page belongs to the tab with the longest matching path', () => {
  expect(SECTIONS.map((s) => s.id)).toEqual(['home', 'path', 'practice', 'words', 'progress']);
  const tabs = SECTIONS.flatMap((s) => s.tabs ?? []).map((t) => t.to);
  expect(tabs).not.toContain('/ielts/listening');
  expect(tabs).not.toContain('/lessons');
  expect(tabFor(sectionFor('/ielts/passage3'), '/ielts/passage3')?.label).toBe('Reading');
  expect(sectionFor('/lo-trinh/2026-11-16')?.id).toBe('path');
  const s = sectionFor('/luyen-viet/w55-t2-wfh');
  expect(s?.id).toBe('practice');
  expect(tabFor(s, '/luyen-viet/w55-t2-wfh')?.label).toBe('Writing');
  expect(tabFor(sectionFor('/viet-bai/2026-12-07'), '/viet-bai/2026-12-07')?.label).toBe('Writing');
  // Writing is translation only: the guided / free-writing pages are no longer in the menu
  expect(tabs).not.toContain('/writing/guided');
  expect(tabs).not.toContain('/writing');
  expect(tabFor(sectionFor('/speaking/object-computer/p2a'), '/speaking/object-computer/p2a')?.label).toBe('Speaking');
});

it('opens the placement test in focus mode but not the day pages', () => {
  expect(isFocusRoute('/lo-trinh/kiem-tra')).toBe(true);
  expect(isFocusRoute('/lo-trinh/2026-11-16')).toBe(false);
  expect(isFocusRoute('/ielts/reading')).toBe(false);
});
