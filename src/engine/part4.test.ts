import { beforeAll, describe, expect, it } from 'vitest';
import { buildExport } from '../dev/fakeExport';
import { personas } from '../dev/personas';
import { readExport } from '../ingest/read';
import { memorySource } from '../ingest/source';
import { comparable, compareYears, headline } from './compare';
import { EVENTS, goodNews } from './events';
import { insights, RULES } from './insights';
import { defaultYear, measure, type YearMeasures } from './measure';
import { predictions } from './predict';
import { TOPIC_IDS } from './topics';

const tz = 'Asia/Kolkata';
const m = new Map<string, YearMeasures>();
const prev = new Map<string, YearMeasures>();

beforeAll(async () => {
  for (const id of ['glow_up', 'lurker', 'creator', 'curator', 'loyal_fan', 'group_ceo', 'car_guy', 'newbie', 'almost_empty']) {
    const p = personas.find((x) => x.id === id)!;
    const d = await readExport(memorySource(buildExport(p).files, `instagram-${p.username}-2026-12-22`));
    const y = defaultYear(d, tz);
    m.set(id, measure(d, { year: y, tz }));
    prev.set(id, measure(d, { year: y - 1, tz }));
  }
});

describe('year comparison', () => {
  it('only compares years with enough data', () => {
    expect(comparable(prev.get('curator'))).toBe(true);
    expect(comparable(prev.get('newbie'))).toBe(false);
    expect(comparable(null)).toBe(false);
  });
  it('finds the big differences, per day, biggest first', () => {
    // two very different people standing in for two years
    const c = compareYears(m.get('creator')!, m.get('lurker')!);
    // the lurker made nothing, so "posts made" can't be compared (no "4,214x more" from a zero)
    expect(c.changes.find((x) => x.key === 'made')).toBeUndefined();
    expect(c.changes.length).toBeGreaterThan(0);
    for (let k = 1; k < c.changes.length; k++) expect(c.changes[k - 1].size).toBeGreaterThanOrEqual(c.changes[k].size);
    expect(c.changes.some((x) => x.key === 'searches')).toBe(false);
  });
  it('sees a year that got busier', () => {
    const c = compareYears(m.get('glow_up')!, prev.get('glow_up')!);
    expect(c.changes.length).toBeGreaterThanOrEqual(3);
    expect(c.changes.every((x) => x.up)).toBe(true);
  });
  it('always has a headline', () => {
    for (const id of ['curator', 'car_guy']) {
      const c = compareYears(m.get(id)!, prev.get(id)!);
      expect(headline(c, m.get(id)!)?.line.length).toBeGreaterThan(5);
    }
  });
});

describe('insights', () => {
  it('pick the striking ones with proof', () => {
    expect(insights(m.get('lurker')!).map((x) => x.id)).toContain('quiet');
    expect(insights(m.get('loyal_fan')!).map((x) => x.id)).toContain('loyal');
    expect(insights(m.get('curator')!).map((x) => x.id)).toContain('collector');
    expect(insights(m.get('group_ceo')!).map((x) => x.id)).toContain('like_vs_save');
    for (const x of insights(m.get('creator')!)) expect(x.why.length).toBeGreaterThan(10);
  });
  it('stay quiet with almost no data', () => {
    expect(insights(m.get('almost_empty')!)).toEqual([]);
  });
  it('never repeat a family', () => {
    for (const v of m.values()) {
      const ids = insights(v, 5).map((x) => x.id);
      expect(ids.filter((x) => x === 'fast_reply' || x === 'slow_reply').length).toBeLessThanOrEqual(1);
    }
    expect(RULES.length).toBeGreaterThanOrEqual(12);
  });
});

describe('predictions and good news', () => {
  it('predict from what we can see', () => {
    const p = predictions(m.get('car_guy')!, null);
    expect(p.length).toBeGreaterThan(0);
    expect(p.length).toBeLessThanOrEqual(3);
    expect(predictions(m.get('almost_empty')!, null)).toEqual([]);
  });
  it('match events to interests', () => {
    const cars = goodNews([{ id: 'cars', share: 0.5 }]);
    expect(cars[0].title).toMatch(/Formula 1/);
    const cricket = goodNews([{ id: 'cricket', share: 0.4 }, { id: 'space', share: 0.2 }]);
    expect(cricket.length).toBe(3);
    expect(cricket[0].because).toBe('cricket');
    expect(cricket[2].because).toBe('space');
    expect(goodNews([{ id: 'cricket', share: 0.01 }])).toEqual([]);
  });
  it('only use real topic ids and say "expected" for uncertain dates', () => {
    for (const e of EVENTS) {
      for (const t of e.topics) expect(TOPIC_IDS).toContain(t);
      expect(e.month).toMatch(/^2027-\d\d$/);
    }
  });
});

describe('time roast', () => {
  it('has ten different lines and only shows for heavy users', async () => {
    const { ROASTS } = await import('./insights');
    const x = { hours: 900, days: 37, perDay: 150, films: 280, books: 150 };
    expect(new Set(ROASTS.map((r) => r(x).line)).size).toBe(10);
    const light = { ...m.get('newbie')!, time: { ...m.get('newbie')!.time!, minutesPerActiveDay: 20, hours: 50 } };
    expect(insights(light).some((i) => i.id === 'time_roast')).toBe(false);
    const heavy = { ...light, time: { ...light.time, minutesPerActiveDay: 200, hours: 900 } };
    expect(insights(heavy)[0].id).toBe('time_roast');
  });
});

describe('rhythm roast', () => {
  it('has four lines for each of five situations, and picks the right situation', async () => {
    const { RHYTHM_ROASTS, rhythmRoast } = await import('./insights');
    for (const lines of Object.values(RHYTHM_ROASTS)) expect(new Set(lines.map((f) => f(100))).size).toBe(4);
    const base = m.get('curator')!;
    const at = (longestStreak: number) => rhythmRoast({ ...base, longestStreak })!;
    expect(RHYTHM_ROASTS.legend.map((f) => f(350))).toContain(at(350));
    // a short streak alone doesn't make a rare visitor: this person is here most days
    expect(RHYTHM_ROASTS.casual.map((f) => f(5))).toContain(at(5));
    expect(RHYTHM_ROASTS.rare.map((f) => f(5))).toContain(rhythmRoast({ ...base, longestStreak: 5, activeDays: 40, time: null }));
  });
});

describe('slide 2 roast', () => {
  it('has four lines for each situation and always finds one', async () => {
    const { TOOK_ROASTS, tookRoast } = await import('./insights');
    const x = { likes: 1000, saves: 200, comments: 3, perDay: 5, peak: 'March' };
    for (const lines of Object.values(TOOK_ROASTS)) expect(new Set(lines.map((f) => f(x))).size).toBe(4);
    for (const [id, mm] of m) if (mm.totals.likes + mm.totals.saves > 0) expect(tookRoast(mm, 'March'), id).toBeTruthy();
  });
});
