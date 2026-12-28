// Friend match without sharing data: your story ends with a short code that holds only your type,
// your six scores (rounded), your clock and your top interest. A friend types it in after their own
// story to see how alike you are. Nothing is sent anywhere; the code is the whole message.
//
// Code layout, after "SG-": type, six scores, clock, topic (one base-36 character each), then a check
// character, then optionally "-Name".

import { DIMENSIONS, DIMS, ARCHETYPES, type Personality } from './personality';
import type { YearMeasures } from './measure';
import { TOPICS, TOPIC_IDS } from './topics';

const CLOCKS = ['night_owl', 'early_bird', 'evening', 'daytime'] as const;
const CLOCK_LABEL = { night_owl: 'night owls', early_bird: 'early birds', evening: 'evening people', daytime: 'daytime people' };
const B = '0123456789abcdefghijklmnopqrstuvwxyz';

export interface FriendCard { type: number; dims: number[]; clock: number; topic: number; name: string }

// weights share no factor with 36, so any single mistyped character changes the check
const W = [1, 5, 7, 11, 13, 17, 19, 23, 25];
const check = (s: string) => B[[...s].reduce((a, ch, i) => a + B.indexOf(ch) * W[i % W.length], 0) % 36];

export function encodeFriend(m: YearMeasures, p: Personality, name = ''): string {
  const type = Math.max(0, ARCHETYPES.findIndex((a) => a.id === p.archetype.id));
  const dims = DIMS.map((d) => B[Math.round((p.profile[d] / 100) * 35)]).join('');
  const clock = m.chronotype ? CLOCKS.indexOf(m.chronotype.kind) : 35;
  const top = m.topics.evidence >= 30 && m.topics.top[0] ? TOPIC_IDS.indexOf(m.topics.top[0].id) : 35;
  const body = B[type] + dims + B[clock] + B[top];
  const nm = name.normalize('NFKD').replace(/[^A-Za-z]/g, '').slice(0, 12);
  return `SG-${body}${check(body)}${nm ? `-${nm}` : ''}`;
}

export function decodeFriend(code: string): FriendCard | null {
  const m = code.trim().match(/^SG-([0-9a-z]{9})([0-9a-z])(?:-([A-Za-z]{1,12}))?$/i);
  if (!m) return null;
  const body = m[1].toLowerCase();
  if (check(body) !== m[2].toLowerCase()) return null;
  const v = [...body].map((ch) => B.indexOf(ch));
  if (v[0] >= ARCHETYPES.length) return null;
  return { type: v[0], dims: v.slice(1, 7).map((x) => Math.round((x / 35) * 100)), clock: v[7], topic: v[8], name: m[3] || '' };
}

export interface Match { percent: number; line: string; same: string[]; differ: string | null; friendType: string }

export function matchFriends(mine: FriendCard, theirs: FriendCard): Match {
  const gaps = mine.dims.map((x, k) => Math.abs(x - theirs.dims[k]));
  let score = 100 - (gaps.reduce((a, b) => a + b, 0) / gaps.length) * 1.4;
  const same: string[] = [];
  if (mine.type === theirs.type) { score += 8; same.push(`both ${ARCHETYPES[mine.type].name}`); }
  if (mine.clock < CLOCKS.length && mine.clock === theirs.clock) { score += 5; same.push(`both ${CLOCK_LABEL[CLOCKS[mine.clock]]}`); }
  if (mine.topic < TOPIC_IDS.length && mine.topic === theirs.topic) { score += 5; same.push(`both into ${TOPICS[TOPIC_IDS[mine.topic]].label.toLowerCase()}`); }
  for (const [k, g] of gaps.entries()) if (g <= 8 && mine.dims[k] >= 60 && same.length < 3) same.push(`both high on ${DIMENSIONS[DIMS[k]].label.toLowerCase()}`);
  const big = Math.max(...gaps);
  const differ = big >= 30 ? DIMENSIONS[DIMS[gaps.indexOf(big)]].label.toLowerCase() : null;
  const percent = Math.max(5, Math.min(99, Math.round(score)));
  const line = percent >= 80 ? 'Basically the same person. Suspicious.' : percent >= 60 ? 'Alike enough to get along, different enough to be fun.' : percent >= 40 ? 'Opposites in the best way. You balance each other out.' : 'Total opposites. You two would make a great sitcom.';
  return { percent, line, same: same.slice(0, 3), differ, friendType: ARCHETYPES[theirs.type].name };
}
