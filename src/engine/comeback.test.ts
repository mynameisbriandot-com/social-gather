import { beforeAll, describe, expect, it } from 'vitest';
import { buildExport } from '../dev/fakeExport';
import { personas } from '../dev/personas';
import { readExport } from '../ingest/read';
import { memorySource } from '../ingest/source';
import { checkChallenges, makeChallenges } from './challenges';
import { decodeFriend, encodeFriend, matchFriends } from './friend';
import { defaultYear, measure, type YearMeasures } from './measure';
import { personality } from './personality';

const tz = 'Asia/Kolkata';
const m = new Map<string, YearMeasures>();
beforeAll(async () => {
  for (const id of ['group_ceo', 'lurker', 'creator', 'demo', 'texter']) {
    const p = personas.find((x) => x.id === id)!;
    const d = await readExport(memorySource(buildExport(p).files, `instagram-${p.username}-2026-12-22`));
    m.set(id, measure(d, { year: defaultYear(d, tz), tz }));
  }
});

describe('friend codes', () => {
  it('round-trip and stay short', () => {
    const x = m.get('creator')!;
    const code = encodeFriend(x, personality(x), 'Klaus');
    expect(code).toMatch(/^SG-[0-9a-z]{10}-Klaus$/);
    expect(decodeFriend(code)?.name).toBe('Klaus');
    expect(decodeFriend(code.toUpperCase().replace('-KLAUS', ''))).not.toBeNull();
  });
  it('reject typos', () => {
    const x = m.get('creator')!;
    const code = encodeFriend(x, personality(x));
    const typo = code.slice(0, 5) + (code[5] === 'a' ? 'b' : 'a') + code.slice(6);
    expect(decodeFriend(typo)).toBeNull();
    expect(decodeFriend('hello')).toBeNull();
  });
  it('match yourself highly and an opposite lowly', () => {
    const a = m.get('creator')!, b = m.get('lurker')!;
    const ca = decodeFriend(encodeFriend(a, personality(a)))!, cb = decodeFriend(encodeFriend(b, personality(b)))!;
    expect(matchFriends(ca, ca).percent).toBeGreaterThanOrEqual(95);
    expect(matchFriends(ca, cb).percent).toBeLessThan(matchFriends(ca, ca).percent - 20);
  });
});

describe('challenges', () => {
  it('come from the numbers and get checked next year', () => {
    const x = m.get('lurker')!;
    const list = makeChallenges(x);
    expect(list.length).toBeGreaterThan(0);
    expect(list.length).toBeLessThanOrEqual(3);
    // checking against the same year: "more" challenges are not yet met
    const r = checkChallenges(list, x);
    expect(r.filter((c) => c.up).every((c) => !c.done)).toBe(true);
  });
});

describe('group chat wrapped and scrolling', () => {
  it('gives awards in the busiest group', () => {
    const g = m.get('group_ceo')!.group;
    expect(g).not.toBeNull();
    expect(g!.awards.find((a) => a.id === 'talker')).toBeTruthy();
    expect(g!.members).toBeGreaterThanOrEqual(3);
  });
  it('has no group card without group chats', () => {
    expect(m.get('lurker')!.group).toBeNull();
  });
  it('estimates scrolling from the short viewing logs', () => {
    const s = m.get('demo')!.scroll;
    expect(s.windowDays).toBeGreaterThanOrEqual(7);
    expect(s.estimated).toBeGreaterThan(s.counted);
  });
});
