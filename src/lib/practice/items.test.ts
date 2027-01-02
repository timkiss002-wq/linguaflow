import { describe, expect, it } from 'vitest';
import { ACTIVE_TOPICS, DAYS, FRESH_START } from '@/lib/roadmap/plan';
import { exampleItems, phraseItems, usesWord } from './items';

const tasks = DAYS.flatMap((d) => d.tasks.map((t) => ({ d, t })));

describe('Dịch ví dụ', () => {
  it('had a Vietnamese example for every word until the path was cut down, and every answer uses its word', () => {
    const days = DAYS.filter((d) => d.date >= '2026-11-16' && d.date < FRESH_START && d.weekday !== 0);
    for (const d of days) {
      const items = exampleItems(d);
      const task = d.tasks.find((t) => t.kind === 'vocab-translate');
      expect(task, d.date).toBeDefined();
      expect(items.length, d.date).toBeGreaterThanOrEqual(15);
      for (const it of items) expect(usesWord(it.en[0]!, it.mustUse!), `${it.mustUse} · ${it.en[0]}`).toBe(true);
    }
  });

  it('only schedules the task when the day has examples in Vietnamese', () => {
    for (const { d, t } of tasks.filter((x) => x.t.kind === 'vocab-translate')) expect(exampleItems(d).length, t.id).toBeGreaterThan(0);
  });
});

describe('phraseItems (Dịch câu với cụm từ)', () => {
  // the first answer keeps the collocation as written (British spelling); later ones may be US variants
  it('has 3 sentences for every collocation learned on the path, and the model answer uses its collocation', () => {
    for (const topic of ACTIVE_TOPICS.filter((t) => t.week)) {
      // week 12 stops on Wednesday for Tết: 15 collocations
      const words = topic.week === 12 ? topic.words.slice(0, 15) : topic.words;
      const items = phraseItems(topic.id, words);
      expect(items, topic.id).toHaveLength(words.length * 3);
      for (const it of items) expect(usesWord(it.en[0]!, it.mustUse!), `${it.key}: ${it.en[0]}`).toBe(true);
    }
  });
});
