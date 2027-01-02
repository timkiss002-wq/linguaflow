import { expect, it } from 'vitest';
import { SECTIONS, isFocusRoute, sectionFor, tabFor } from './nav';

it('has five areas without the old Listening tests, dictation or Chinese, and a page belongs to the tab with the longest matching path', () => {
  expect(SECTIONS.map((s) => s.id)).toEqual(['home', 'path', 'practice', 'words', 'progress']);
  const tabs = SECTIONS.flatMap((s) => s.tabs ?? []).map((t) => t.to);
  expect(tabs).not.toContain('/ielts/listening');
  expect(tabs).not.toContain('/lessons');
  expect(tabFor(sectionFor('/ielts/passage3'), '/ielts/passage3')?.label).toBe('Reading');
  expect(sectionFor('/lo-trinh/2026-11-16')?.id).toBe('path');
  // Writing and Speaking are one practice: the daily gap-fill sentences
  const s = sectionFor('/cau-duc-lo/2026-12-07');
  expect(s?.id).toBe('practice');
  expect(tabFor(s, '/cau-duc-lo/2026-12-07')?.label).toBe('Writing & Speaking');
  expect(tabFor(sectionFor('/cau-ngu-phap'), '/cau-ngu-phap')?.label).toBe('Writing & Speaking');
  expect(tabs).not.toContain('/writing/guided');
  expect(tabs).not.toContain('/writing');
  // taken out on 30/12/2026
  expect(tabs).not.toContain('/truyen');
  expect(tabs).not.toContain('/insights');
  expect(tabFor(sectionFor('/ngu-phap/2026-12-30'), '/ngu-phap/2026-12-30')?.label).toBe('Ngữ pháp');
  // the coursebook and the IELTS structures, both done without the menu around them
  for (const path of ['/grammar/sach/1.5', '/grammar/tenses']) {
    expect(tabFor(sectionFor(path), path)?.label).toBe('Ngữ pháp');
    expect(isFocusRoute(path)).toBe(true);
  }
  expect(isFocusRoute('/grammar')).toBe(false);
  expect(tabs).not.toContain('/speaking');
  expect(tabs).not.toContain('/cum-tu');
  expect(tabs).not.toContain('/on-thi');
  expect(tabs).not.toContain('/thi-19-12');
  expect(tabFor(sectionFor('/on-writing/d14-a-tr'), '/on-writing/d14-a-tr')?.label).toBe('Ôn Writing');
});

it('opens the placement test in focus mode but not the day pages', () => {
  expect(isFocusRoute('/lo-trinh/kiem-tra')).toBe(true);
  expect(isFocusRoute('/lo-trinh/2026-11-16')).toBe(false);
  expect(isFocusRoute('/ielts/reading')).toBe(false);
});

it('puts Sổ từ writing next to the other vocabulary tabs and its practice in focus mode', () => {
  const words = SECTIONS.find((s) => s.id === 'words')!;
  expect(words.tabs?.map((t) => t.label)).toEqual(['Sổ từ', 'Ôn tập', 'Dạng từ', 'Sổ từ writing']);
  expect(tabFor(sectionFor('/writing-notebook'), '/writing-notebook')?.label).toBe('Sổ từ writing');
  expect(isFocusRoute('/writing-notebook/practice')).toBe(true);
  expect(isFocusRoute('/writing-notebook')).toBe(false);
});
