import { beforeAll, describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { buildExport } from '../dev/fakeExport';
import { personas } from '../dev/personas';
import { readExport } from '../ingest/read';
import { memorySource } from '../ingest/source';
import { reportOf } from '../ingest/report';
import { buildCards } from '../story/cards';
import { charges } from './charges';
import { measure, type YearMeasures } from './measure';
import { quipGroup, QUIP_IDS } from './quips';

const all = new Map<string, { m: YearMeasures; years: Array<{ year: number; n: number }> }>();
beforeAll(async () => {
  for (const p of personas) {
    const d = await readExport(memorySource(buildExport(p).files, `instagram-${p.username}-2026-12-22`));
    all.set(p.id, { m: measure(d, { year: 2026, tz: 'Asia/Kolkata' }), years: reportOf(d, 0).years.filter((x) => x.n >= 20) });
  }
});
const html = (id: string, spanDays?: number) => { const { m, years } = all.get(id)!; return new Map(buildCards(m, id, null, years, { spanDays }).map((c) => [c.id, renderToStaticMarkup(c.body)])); };

describe('a funny line on every slide', () => {
  it('has four different lines per situation, except the one Klaus picked for short exports', () => {
    for (const { m } of all.values()) for (const id of QUIP_IDS) expect(new Set(quipGroup(id, { m, stackMetres: 900, short: false })).size, id).toBe(4);
  });
  it('shows exactly one roast on every slide meant to have one, for every kind of user', () => {
    for (const id of all.keys()) for (const [card, h] of html(id)) if (QUIP_IDS.includes(card)) expect((h.match(/roast/g) ?? []).length, `${id} ${card}`).toBe(1);
  });
  it('calls out a last-year export even when it touches two calendar years', () => {
    expect(html('all_time', 365).get('the_end')).toContain('Coward');
    expect(html('all_time', 3000).get('the_end')).not.toContain('Coward');
  });
});

describe('the case against your thumb', () => {
  it('only charges people with things they did', () => {
    expect(charges(all.get('almost_empty')!.m).length).toBeLessThan(2);
    expect(charges(all.get('demo')!.m).length).toBe(4);
    expect(html('demo').get('charges')).toContain('Guilty');
  });
});
