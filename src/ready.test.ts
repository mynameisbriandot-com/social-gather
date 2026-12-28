// Checks from the review before the testing round (23 Dec): slides must not contradict their own numbers.
import { beforeAll, describe, expect, it } from 'vitest';
import { details } from './components/TesterFeedback';
import { buildExport } from './dev/fakeExport';
import { personas } from './dev/personas';
import { comparable, compareYears, headline } from './engine/compare';
import { measure, type YearMeasures } from './engine/measure';
import { quipGroup } from './engine/quips';
import { readExport } from './ingest/read';
import { reportOf } from './ingest/report';
import { memorySource } from './ingest/source';
import type { IngestReport } from './ingest/types';
import { buildCards } from './story/cards';

const tz = 'Asia/Kolkata';
const got = new Map<string, { m: YearMeasures; prev: YearMeasures; report: IngestReport }>();
async function read(id: string, extra: Array<[string, string]> = []) {
  const p = personas.find((x) => x.id === id)!;
  const files = new Map([...buildExport(p).files, ...extra]);
  const d = await readExport(memorySource(files, `instagram-${p.username}-2026-12-22`));
  return { m: measure(d, { year: 2026, tz }), prev: measure(d, { year: 2025, tz }), report: reportOf(d, 0) };
}
beforeAll(async () => { for (const id of ['lurker', 'newbie', 'glow_up']) got.set(id, await read(id)); });

describe('ready for testers', () => {
  it('never calls the unfinished month the quietest', () => {
    for (const { m } of got.values()) { expect(m.partialMonth).toBe('Dec'); expect(m.quietMonth?.m).not.toBe('Dec'); }
    expect(got.get('lurker')!.prev.partialMonth).toBeNull();
  });

  it('keeps the daily time believable: at most a minute per post seen', () => {
    const { m } = got.get('lurker')!; // about 330 posts a day, spread over the whole day
    expect(m.time!.minutesPerActiveDay).toBeLessThan(480);
    expect(m.time!.minutesPerActiveDay).toBeGreaterThan(60);
  });

  it('gives an even line to people who start about half of their chats', () => {
    const m = structuredClone(got.get('lurker')!.m);
    const lines = (mine: number) => { m.chats.starts.mine = mine; m.chats.starts.all = 100; return quipGroup('starter', { m, stackMetres: 0, short: false })!.join(' '); };
    expect(lines(49)).toMatch(/balanced/);
    expect(lines(20)).toMatch(/customer support/);
    expect(lines(70)).toMatch(/archaeology/);
  });

  it('does not say "steady" when last year was nearly empty', () => {
    const { m, prev } = structuredClone(got.get('lurker')!);
    Object.assign(prev, { ...structuredClone(m), year: 2025 });
    for (const k of Object.keys(prev.totals) as Array<keyof typeof prev.totals>) prev.totals[k] = Math.round(prev.totals[k] / 30);
    expect(comparable(prev)).toBe(true);
    expect(headline({ ...compareYears(m, prev), type: null, interest: null, changes: [] }, m)!.line).toMatch(/different level/);
  });

  it('does not call someone a coward for joining this year', async () => {
    const t = Date.UTC(2026, 0, 1) / 1000;
    const signup = JSON.stringify({ account_history_registration_info: [{ string_map_data: { Time: { value: '', timestamp: t } } }] });
    const { m, report } = await read('newbie', [['security_and_login_information/login_and_profile_creation/signup_details.json', signup]]);
    expect(report.meta.joined).toBe(t * 1000);
    const ids = (sinceJoining: boolean) => buildCards(m, 'x', null, report.years, { sinceJoining, spanDays: 355 }).map((c) => c.id);
    expect(ids(true)).not.toContain('unlock');
    expect(ids(false)).toContain('unlock');
  });

  it('keeps names and interests out of the feedback message', () => {
    const { m, report } = got.get('glow_up')!;
    const text = details(report, m, buildCards(m, 'glow.up.year').map((c) => c.id), '360×640', 'Chrome on Android');
    for (const secret of ['glow', 'Kabir', ...m.chats.top.map((c) => c.name), ...m.topics.top.map((t) => t.label)]) expect(text).not.toContain(secret);
  });
});
