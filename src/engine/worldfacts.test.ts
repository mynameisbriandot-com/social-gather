import { describe, expect, it } from 'vitest';
import { couldHave, COULD_HAVE } from './worldfacts';

describe('you could have', () => {
  it('does the travel maths from Klaus\'s example', () => {
    const all = COULD_HAVE.travel!.map((l) => l(9, 2018));
    expect(all[0]).toBe('Visit just 4 states or union territories a year (one trip every 3 months) and in 9 years you\'d have seen all 36 regions of India.');
  });
  it('gives two lines, different people get different pairs, every interest has at least 2', () => {
    expect(couldHave('travel', 9, 2018, 1)).toHaveLength(2);
    expect(couldHave(undefined, 4, 2023, 5)).toHaveLength(2);
    const seen = new Set<string>();
    for (let s = 0; s < 40; s++) seen.add(couldHave('fitness', 6, 2021, s).join('|'));
    expect(seen.size).toBeGreaterThan(2);
    for (const list of Object.values(COULD_HAVE)) expect(list!.length).toBeGreaterThanOrEqual(2);
  });
});
