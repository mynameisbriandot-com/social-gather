import { beforeAll, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { buildExport } from '../dev/fakeExport';
import { personas } from '../dev/personas';
import { readExport } from '../ingest/read';
import { memorySource } from '../ingest/source';
import { buildCards } from '../story/cards';
import { discover } from './discover';
import { measure, type YearMeasures } from './measure';
import { ideas, PLANS, resolutions } from './nextyear';
import { TOPICS, type TopicId } from './topics';

let base: YearMeasures;
beforeAll(async () => {
  const p = personas.find((x) => x.id === 'demo')!;
  base = measure(await readExport(memorySource(buildExport(p).files, `instagram-${p.username}-2026-12-22`)), { year: 2026, tz: 'Asia/Kolkata' });
});
const having = (...top: Array<[TopicId, number]>): YearMeasures => ({ ...base, topics: { ...base.topics, evidence: 500, top: top.map(([id, share]) => ({ id, label: TOPICS[id].label, share, score: share * 100, sources: {} })) } });
const slide = (m: YearMeasures, id: string) => renderToStaticMarkup(buildCards(m, 'x').find((c) => c.id === id)!.body);

describe('interests behind the obvious one', () => {
  it('looks past memes, but still says that memes came first', () => {
    const m = having(['memes', 0.5], ['photography', 0.2], ['travel', 0.1]);
    expect(discover(m).lead?.id).toBe('photography');
    const h = slide(m, 'interests');
    expect(h).toContain('Hiding behind all those memes'); expect(h).toContain('Memes came first with 50%');
    expect(slide(m, 'poster')).toContain('hidden interest');
  });
  it('stays with memes when nothing else is really there', () => {
    const m = having(['memes', 0.96], ['travel', 0.02]);
    expect(discover(m)).toMatchObject({ lead: { id: 'memes' }, behind: null, hidden: [] });
    expect(PLANS.memes.try).toContain(ideas(m).items[0].text);
  });
  it('picks from the second and third interest, and makes the resolution from the second', () => {
    const m = having(['cricket', 0.5], ['fitness', 0.2], ['study', 0.1]);
    expect(discover(m).lead?.id).toBe('cricket');
    expect(ideas(m).items.map((x) => x.because)).toEqual([TOPICS.fitness.label, TOPICS.fitness.label, TOPICS.study.label]);
    expect(PLANS.fitness.resolve).toContain(resolutions(m).love.text);
  });
  it('never calls memes a hidden interest', () => {
    expect(discover(having(['cricket', 0.5], ['memes', 0.3], ['food', 0.1])).hidden.map((t) => t.id)).toEqual(['food']);
  });
});
