import { describe, expect, it } from 'vitest';
import { DRILLS, TIPS, drillsFor, newDrills } from './tips';

describe('Writing tips drills', () => {
  it('has 7 tips with 15 drills each, every drill with an answer', () => {
    expect(TIPS).toHaveLength(7);
    for (const t of TIPS) expect(DRILLS.filter((d) => d.tip === t.id)).toHaveLength(15);
    for (const d of DRILLS) expect(d.en.length).toBeGreaterThan(0);
  });
  it('covers every drill once over 07 → 18/12', () => {
    const days = Array.from({ length: 12 }, (_, i) => `2026-12-${String(7 + i).padStart(2, '0')}`);
    const all = days.flatMap((d) => newDrills(d).map((x) => x.id));
    expect(all).toHaveLength(DRILLS.length);
    expect(new Set(all).size).toBe(DRILLS.length);
    expect(newDrills('2026-12-06')).toEqual([]);
    expect(newDrills('2026-12-19')).toEqual([]);
  });
  it('brings back up to 3 earlier mistakes first', () => {
    const wrong = { [DRILLS[0]!.id]: '2026-12-07', [DRILLS[1]!.id]: '2026-12-07', [DRILLS[2]!.id]: '2026-12-07', [DRILLS[3]!.id]: '2026-12-07' };
    const set = drillsFor('2026-12-08', wrong);
    expect(set.slice(0, 3).map((d) => d.id)).toEqual([DRILLS[0]!.id, DRILLS[1]!.id, DRILLS[2]!.id]);
    expect(set).toHaveLength(12);
  });
});
