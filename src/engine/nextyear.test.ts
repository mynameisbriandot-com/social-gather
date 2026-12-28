import { beforeAll, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { buildExport } from '../dev/fakeExport';
import { personas } from '../dev/personas';
import { readExport } from '../ingest/read';
import { memorySource } from '../ingest/source';
import { buildCards } from '../story/cards';
import { measure, type YearMeasures } from './measure';
import { badHabit, ideas, PLANS, resolutions } from './nextyear';
import { ARCHETYPES } from './personality';
import { earned, twoGoodThings, TYPE_LINES } from './praise';
import { TOPIC_IDS } from './topics';

const all = new Map<string, YearMeasures>();
beforeAll(async () => {
  for (const p of personas) all.set(p.id, measure(await readExport(memorySource(buildExport(p).files, `instagram-${p.username}-2026-12-22`)), { year: 2026, tz: 'Asia/Kolkata' }));
});
const slide = (m: YearMeasures, id: string) => { const c = buildCards(m, 'x').find((x) => x.id === id); return c ? renderToStaticMarkup(c.body) : null; };
const withLikes = (m: YearMeasures, k: number): YearMeasures => ({ ...m, totals: { ...m.totals, likes: m.totals.likes + k } });

describe('looking forward', () => {
  it('has ideas and resolutions for every interest', () => {
    for (const id of TOPIC_IDS) { expect(new Set(PLANS[id].try).size).toBeGreaterThanOrEqual(6); expect(new Set(PLANS[id].resolve).size).toBeGreaterThanOrEqual(3); }
  });
  it('gives every person, even with almost no data, three ideas and resolutions', () => {
    for (const [id, m] of all) {
      expect(new Set(ideas(m).items.map((x) => x.text)).size, id).toBe(3);
      expect(resolutions(m).love.text, id).toBeTruthy();
      expect(slide(m, 'ideas'), id).toBeTruthy(); expect(slide(m, 'resolutions'), id).toBeTruthy();
    }
  });
  it('names a bad habit only when the year shows one', () => {
    expect(badHabit(all.get('almost_empty')!)).toBeNull();
    expect(slide(all.get('almost_empty')!, 'resolutions')).toContain('No bad habit found');
    expect(badHabit(all.get('demo')!)).not.toBeNull();
  });
  it('suits the interest', () => { expect(PLANS.cars.try).toContain(ideas(all.get('car_guy')!).items[0].text); });
});

describe('the proud slides', () => {
  it('never roast on the twin slide, and vary between people with the same interest', () => {
    const m = all.get('demo')!, seen = new Set<string>();
    for (let k = 0; k < 40; k++) { const h = slide(withLikes(m, k), 'character')!; expect(h).not.toContain('roast'); seen.add(h); }
    expect(seen.size).toBeGreaterThan(15);
  });
  it('praises only what the numbers show', () => {
    expect(earned(all.get('almost_empty')!).length).toBe(0);
    expect(earned(all.get('demo')!).length).toBeGreaterThanOrEqual(3);
  });
  it('always finds exactly two good things, each with a number, and never repeats the shared habit', () => {
    // (people with almost no data get a locked card instead of a twin)
    for (const [id, m] of all) if (slide(m, 'character')) for (const said of [undefined, 'loyal', 'maker', 'saver', 'devoted']) {
      const two = twoGoodThings(m, said);
      expect(new Set(two.map((x) => x.id)).size, id).toBe(2);
      for (const x of two) { expect(x.proof, id).toMatch(/\d/); expect(x.id).not.toBe(said); }
    }
  });
  it('has three lines for every personality type', () => { for (const a of ARCHETYPES) expect(new Set(TYPE_LINES[a.id]).size, a.id).toBe(3); });
});
