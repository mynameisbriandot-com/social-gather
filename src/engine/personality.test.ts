import { beforeAll, describe, expect, it } from 'vitest';
import { buildExport } from '../dev/fakeExport';
import { personas } from '../dev/personas';
import { randomPersona } from '../dev/randomPersona';
import { readExport } from '../ingest/read';
import { memorySource } from '../ingest/source';
import { matchCharacter, GENERAL, WORLDS } from './characters';
import { HABIT_LINES, HABITS, habits } from './habits';
import { TOPIC_IDS } from './topics';
import { defaultYear, measure, type YearMeasures } from './measure';
import { ARCHETYPES, DIMS, personality } from './personality';

const tz = 'Asia/Kolkata';
const m = new Map<string, YearMeasures>();
const read = async (p: Parameters<typeof buildExport>[0]) => {
  const d = await readExport(memorySource(buildExport(p).files, `instagram-${p.username}-2026-12-22`));
  return measure(d, { year: defaultYear(d, tz), tz });
};

beforeAll(async () => {
  for (const p of personas) m.set(p.id, await read(p));
});

const type = (id: string) => personality(m.get(id)!).archetype.id;

describe('dimensions', () => {
  it('are six scores between 0 and 100 with a confidence', () => {
    for (const x of m.values()) {
      const p = personality(x);
      expect(p.dims.map((d) => d.dim)).toEqual(DIMS);
      for (const d of p.dims) {
        expect(d.score).toBeGreaterThanOrEqual(0);
        expect(d.score).toBeLessThanOrEqual(100);
        expect(d.confidence).toBeGreaterThanOrEqual(0);
        expect(d.confidence).toBeLessThanOrEqual(1);
      }
    }
  });
  it('move the right way', () => {
    const s = (id: string, dim: (typeof DIMS)[number]) => personality(m.get(id)!).profile[dim];
    expect(s('creator', 'creativity')).toBeGreaterThan(s('lurker', 'creativity') + 40);
    expect(s('texter', 'social')).toBeGreaterThan(s('lurker', 'social') + 40);
    expect(s('explorer', 'exploration')).toBeGreaterThan(s('loyal_fan', 'exploration') + 40);
    expect(s('explorer', 'curiosity')).toBeGreaterThan(s('loyal_fan', 'curiosity') + 40);
  });
  it('are unsure when there is almost no data', () => {
    expect(personality(m.get('almost_empty')!).confidence).toBeLessThan(0.3);
  });
});

describe('archetypes', () => {
  it('name each persona as expected', () => {
    expect(type('lurker')).toBe('silent_observer');
    expect(type('texter')).toBe('social_connector');
    expect(type('group_ceo')).toBe('social_connector');
    expect(type('creator')).toBe('creative_mind');
    expect(type('curator')).toBe('curator');
    expect(type('hoarder')).toBe('hoarder');
    expect(type('explorer')).toBe('curious_explorer');
    expect(type('loyal_fan')).toBe('loyal_fan');
  });
  it('give three pieces of evidence', () => {
    for (const id of ['curator', 'creator', 'texter']) expect(personality(m.get(id)!).stamps.length).toBe(3);
  });
  it('spread sensibly across many random people', async () => {
    const count = new Map<string, number>();
    const N = 80;
    for (let i = 0; i < N; i++) {
      const id = personality(await read(randomPersona(i))).archetype.id;
      count.set(id, (count.get(id) || 0) + 1);
    }
    expect(count.size).toBeGreaterThanOrEqual(7);
    expect(Math.max(...count.values()) / N).toBeLessThan(0.4);
    expect(ARCHETYPES.length).toBe(10);
  }, 120_000);
});

describe('character match', () => {
  it('uses the world of a strong interest', () => {
    const car = m.get('car_guy')!;
    const c = matchCharacter(car, personality(car));
    expect(c.world).toBe('car movies');
    expect(WORLDS.cars.characters.map((x) => x.name)).toContain(c.character.name);
    expect(c.topic?.id).toBe('cars');
  });
  it('falls back to the general list without one', () => {
    const e = m.get('explorer')!;
    const c = matchCharacter(e, personality(e));
    expect(c.world).toBeNull();
    expect(GENERAL.map((x) => x.name)).toContain(c.character.name);
  });
  it('picks different characters for different behaviour in the same world', async () => {
    const quiet = await read({ ...personas.find((p) => p.id === 'car_guy')!, id: 'car_quiet', postsPerMonth: 0, storiesPerWeek: 0, commentsPerWeek: 0, messagesPerDay: 1, chats: 1, groupChats: 0 });
    const loud = await read({ ...personas.find((p) => p.id === 'car_guy')!, id: 'car_loud', postsPerMonth: 15, storiesPerWeek: 25, reelsPerMonth: 8, commentsPerWeek: 30, messagesPerDay: 150, chats: 20 });
    expect(matchCharacter(quiet, personality(quiet)).character.name).not.toBe(matchCharacter(loud, personality(loud)).character.name);
  });
  it('has a full world for every interest, with a mix of people in it', () => {
    for (const id of TOPIC_IDS) {
      const names = WORLDS[id].characters.map((c) => c.name);
      expect(new Set(names).size, id).toBe(names.length);
      expect(names.length, id).toBeGreaterThanOrEqual(8);
    }
    for (const h of HABITS) expect(new Set(HABIT_LINES[h]).size, h).toBe(3);
  });
  it('names a shared habit only when both really have it', () => {
    let linked = 0;
    for (const x of m.values()) {
      const c = matchCharacter(x, personality(x));
      if (!c.link) continue;
      linked++;
      expect(c.character.habits).toContain(c.link.id);
      expect(habits(x).map((h) => h.id)).toContain(c.link.id);
      expect(c.link.proof).toMatch(/\d/);
    }
    expect(linked).toBeGreaterThan(m.size * 0.7);
  });
  it('gives the same person the same twin every time', () => {
    const x = m.get('demo')!;
    expect(matchCharacter(x, personality(x)).character.name).toBe(matchCharacter(structuredClone(x), personality(x)).character.name);
  });
});
