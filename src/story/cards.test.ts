import { beforeAll, describe, expect, it } from 'vitest';
import { buildExport } from '../dev/fakeExport';
import { personas } from '../dev/personas';
import { readExport } from '../ingest/read';
import { reportOf } from '../ingest/report';
import { memorySource } from '../ingest/source';
import { comparable } from '../engine/compare';
import { defaultYear, interestTimeline, measure } from '../engine/measure';
import { buildCards } from './cards';
import type { Card } from './Player';

const tz = 'Asia/Kolkata';
const decks = new Map<string, Card[]>();

beforeAll(async () => {
  for (const id of ['car_guy', 'all_time', 'newbie', 'almost_empty', 'demo']) {
    const p = personas.find((x) => x.id === id)!;
    const d = await readExport(memorySource(buildExport(p).files, `instagram-${p.username}-2026-12-22`));
    const y = defaultYear(d, tz);
    const prev = measure(d, { year: y - 1, tz });
    decks.set(id, buildCards(measure(d, { year: y, tz }), p.username, comparable(prev) ? prev : null, reportOf(d, 0).years.filter((x) => x.n >= 20), { interests: interestTimeline(d, tz) }));
  }
});

const ids = (id: string) => decks.get(id)!.map((c) => c.id);

describe('story cards', () => {
  it('have unique ids and steps in order', () => {
    for (const deck of decks.values()) {
      expect(new Set(deck.map((c) => c.id)).size).toBe(deck.length);
      for (let k = 1; k < deck.length; k++) expect(deck[k].step).toBeGreaterThanOrEqual(deck[k - 1].step);
      expect(deck.at(-1)!.id).toBe('poster');
    }
  });
  it('show results straight away, with no guess questions', () => {
    for (const deck of decks.values()) expect(deck.some((c) => c.guess)).toBe(false);
  });
  it('show messages sent and received, and time spent', () => {
    expect(ids('car_guy')).toContain('messages');
    expect(ids('demo')).toContain('time');
    expect(ids('almost_empty')).not.toContain('time');
  });
  it('tease an All time export only when the export covers one year', () => {
    expect(ids('newbie')).toContain('unlock');
    expect(ids('all_time')).not.toContain('unlock');
    expect(ids('all_time')).toContain('years');
    expect(ids('all_time')).toContain('vs_headline');
  });
  it('mark the best cards as shareable', () => {
    expect(decks.get('car_guy')!.find((c) => c.id === 'poster')?.shareable).toBe(true);
    expect(decks.get('car_guy')!.find((c) => c.id === 'archetype')?.shareable).toBe(true);
  });
  it('give the demo person a full story with every step', () => {
    const d = decks.get('demo')!;
    expect(new Set(d.map((c) => c.step))).toEqual(new Set([1, 2, 3, 4, 5, 6, 7, 8, 9]));
    for (const id of ['years', 'vs_headline', 'archetype', 'character', 'predictions', 'good_news']) expect(ids('demo')).toContain(id);
  });
  it('show how interests changed, over two slides when there are many years, just before the end', () => {
    const all = ids('all_time');
    expect(all).toContain('interests_years_0');
    expect(all).toContain('interests_years_1');
    expect(all.indexOf('interests_years_1')).toBe(all.length - 3); // then the end and the poster
    expect(all.at(-2)).toBe('the_end');
    expect(ids('demo')).toContain('interests_years_0');
    expect(ids('newbie')).not.toContain('interests_years_0');
  });
  it('still tell a short story with almost no data', () => {
    expect(ids('almost_empty')).toContain('intro');
    expect(ids('almost_empty')).toContain('poster');
  });
});
