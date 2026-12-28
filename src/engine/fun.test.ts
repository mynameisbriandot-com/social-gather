import { describe, expect, it } from 'vitest';
import { stack, timeLike } from './fun';

describe('fun comparisons', () => {
  it("stacks Klaus's example the way he worked it out", () => {
    const s = stack(254_678);
    expect(s.label).toBe('36.7 km');
    expect(s.landmark).toBe('Mount Everest');
    expect(s.compare).toBe('4.1 Mount Everests');
  });
  it('uses a smaller landmark for smaller numbers', () => {
    expect(stack(2000).landmark).toBe('the Statue of Unity');
    expect(stack(100).compare).toMatch(/% of Qutub Minar/);
  });
  it('turns hours into films and train rides', () => {
    expect(timeLike(100)[0]).toMatch(/Bollywood films/);
    expect(timeLike(100)[1]).toMatch(/Rajdhani/);
    expect(timeLike(1)).toEqual([]);
  });
});
