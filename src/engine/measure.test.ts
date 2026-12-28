import { beforeAll, describe, expect, it } from 'vitest';
import { buildExport } from '../dev/fakeExport';
import { personas } from '../dev/personas';
import { readExport } from '../ingest/read';
import { memorySource } from '../ingest/source';
import type { ExportData } from '../ingest/types';
import { defaultYear, measure, yearsIn, type YearMeasures } from './measure';
import { topicsOf, topicsOfWord } from './topics';

const tz = 'Asia/Kolkata';
const data = new Map<string, ExportData>();
const m = new Map<string, YearMeasures>();
const get = (id: string) => m.get(id)!;

beforeAll(async () => {
  for (const p of personas) {
    const d = await readExport(memorySource(buildExport(p).files, `instagram-${p.username}-2026-12-22`));
    data.set(p.id, d);
    m.set(p.id, measure(d, { year: defaultYear(d, tz), tz }));
  }
});

describe('topic dictionary', () => {
  it('does not mistake short words inside longer ones', () => {
    expect(topicsOfWord('cardio')).toEqual(['fitness']);
    expect(topicsOfWord('skincare')).toEqual(['fashion']);
    expect(topicsOfWord('carsofinstagram')).toContain('cars');
    expect(topicsOfWord('cars')).toEqual(['cars']);
    expect(topicsOfWord('category')).toEqual([]);
  });
  it('reads phrases and folder names', () => {
    expect(topicsOf('Dream cars')).toEqual(['cars']);
    expect(topicsOf('Goa trip')).toEqual(['travel']);
    expect(topicsOf('IPL 2026 highlights')).toEqual(['cricket']);
  });
});

describe('years', () => {
  it('lists every year of an All time export', () => {
    expect(yearsIn(data.get('all_time')!, tz).map((y) => y.year)).toEqual([2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018]);
  });
  it('shows last year first when the export was made in early January', () => {
    const d = data.get('all_time')!;
    expect(defaultYear({ ...d, meta: { ...d.meta, exportedAt: Date.UTC(2027, 0, 10) } }, tz)).toBe(2026);
    expect(defaultYear(d, tz)).toBe(2026);
  });
  it("adds up: each year's likes sum to all likes", () => {
    const d = data.get('all_time')!;
    const sum = yearsIn(d, tz).reduce((a, y) => a + measure(d, { year: y.year, tz }).totals.likes, 0);
    expect(sum).toBe(d.likes.length);
  });
});

describe('night owl or early bird', () => {
  it('names each persona by when they are on', () => {
    expect(get('texter').chronotype?.kind).toBe('night_owl');
    expect(get('early_bird').chronotype?.kind).toBe('early_bird');
    expect(get('curator').chronotype?.kind).toBe('evening');
    expect(get('almost_empty').chronotype).toBeNull();
  });
});

describe('creators', () => {
  it('spots loyal fans and explorers', () => {
    expect(get('loyal_fan').creators.top5Share).toBeGreaterThan(0.7);
    expect(get('explorer').creators.unique).toBeGreaterThan(2000);
    expect(get('explorer').creators.top5Share).toBeLessThan(0.05);
  });
  it('does not call everything "new" when the export starts this year', () => {
    expect(get('newbie').creators.discoveryReliable).toBe(false);
    expect(get('all_time').creators.discoveryReliable).toBe(true);
  });
});

describe('saved folders', () => {
  it('tells curators, hoarders and ambitious organisers apart', () => {
    expect(get('curator').folders.count).toBe(5);
    expect(get('curator').folders.sortedShare).toBeGreaterThan(0.8);
    expect(get('hoarder').folders.count).toBe(0);
    expect(get('ambitious_organiser').folders.count).toBe(14);
    expect(get('ambitious_organiser').folders.sortedShare).toBeLessThan(0.3);
  });
});

describe('topics', () => {
  it('finds the obvious interest', () => {
    expect(get('car_guy').topics.top[0].id).toBe('cars');
    expect(get('creator').topics.top[0].id).toBe('photography');
    expect(get('loyal_fan').topics.top[0].id).toBe('cricket');
    expect(get('early_bird').topics.top[0].id).toBe('fitness');
  });
  it('measures spread', () => {
    expect(get('explorer').topics.diversity).toBeGreaterThan(get('loyal_fan').topics.diversity + 0.3);
  });
});

describe('people', () => {
  it('finds the oldest friendship', () => {
    expect(get('all_time').oldestFriend?.years).toBeGreaterThan(7);
    expect(get('almost_empty').oldestFriend).toBeNull();
  });
  it('sees group chat people', () => {
    expect(get('group_ceo').chats.groupShare).toBeGreaterThan(0.3);
    expect(get('texter').chats.groupShare).toBeLessThan(0.1);
  });
  it('sees who does the talking', () => {
    const t = get('texter').totals;
    expect(t.messagesSent / (t.messagesSent + t.messagesReceived)).toBeGreaterThan(0.6);
  });
});

describe('soundtrack', () => {
  it('lists saved songs, or nothing when there are none', () => {
    expect(get('lurker').soundtrack?.songs.length).toBeGreaterThan(0);
    expect(get('newbie').soundtrack).toBeNull();
  });
});

describe('time spent and all-time messages', () => {
  it('builds sessions from actions and never counts a gap over 10 minutes', () => {
    const t0 = Date.UTC(2026, 2, 1, 10);
    const likes = Array.from({ length: 40 }, (_, k) => ({ t: t0 + (k < 20 ? k * 60e3 : 3 * 36e5 + k * 60e3), owner: 'a', href: '', tags: [] as string[], caption: '' }));
    const d: ExportData = { ...data.get('almost_empty')!, likes };
    const r = measure(d, { year: 2026, tz });
    expect(r.time?.sessions).toBe(2);
    // two sessions of 19 minutes each, plus 3 extra minutes each
    expect(r.time?.minutesPerActiveDay).toBe(44);
  });
  it('counts every message in the export', () => {
    const r = get('all_time');
    expect(r.messagesAllTime.sent).toBeGreaterThan(r.totals.messagesSent);
    expect(r.messagesAllTime.received).toBeGreaterThan(r.totals.messagesReceived);
  });
});
