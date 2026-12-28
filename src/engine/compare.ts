// Part 4: how this year differs from the one before. Needs an export that covers both years
// (an "All time" export does). Everything is compared per day, so a part-year is fair.

import { first, n, times } from './format';
import type { YearMeasures } from './measure';
import { personality } from './personality';

export interface Change {
  key: string;
  /** big headline, e.g. "3.1x more saves" */
  line: string;
  /** the evidence, with both years' numbers */
  why: string;
  up: boolean;
  /** how big the change is, for sorting (absolute log2 of the ratio) */
  size: number;
}

export interface Comparison {
  prevYear: number;
  /** likes, saves, posts and messages sent per day in the year before */
  prevPerDay: number;
  changes: Change[];
  /** the top interest changed */
  interest: { from: string; to: string } | null;
  /** the personality type changed */
  type: { from: string; to: string } | null;
  person: { from: string; to: string } | null;
  clock: { from: string; to: string } | null;
}

/** enough activity in a year to compare against */
export function comparable(m: YearMeasures | null | undefined): m is YearMeasures {
  if (!m) return false;
  const t = m.totals;
  return m.days >= 60 && t.likes + t.saves + t.messagesSent + t.created >= 150;
}

// Searches, stories seen and videos watched are left out: Instagram keeps only recent ones,
// so last year would always look empty.
const METRICS: Array<{ key: string; label: string; get: (m: YearMeasures) => number; min: number }> = [
  { key: 'likes', label: 'likes', get: (m) => m.totals.likes, min: 100 },
  { key: 'saves', label: 'saves', get: (m) => m.totals.saves, min: 30 },
  { key: 'sent', label: 'messages sent', get: (m) => m.totals.messagesSent, min: 100 },
  { key: 'made', label: 'posts, reels and stories', get: (m) => m.totals.posts + m.totals.reels + m.totals.stories, min: 15 },
  { key: 'comments', label: 'comments', get: (m) => m.totals.comments, min: 20 },
  { key: 'creators', label: 'different accounts liked', get: (m) => m.creators.unique, min: 50 },
];

export function compareYears(cur: YearMeasures, prev: YearMeasures): Comparison {
  const changes: Change[] = [];
  for (const k of METRICS) {
    const a = k.get(prev), b = k.get(cur);
    // both years need a real amount, or "4,214x more" happens when last year had almost nothing
    if (Math.min(a, b) < k.min / 2) continue;
    const ra = a / prev.days, rb = b / cur.days;
    const r = (rb + 0.01) / (ra + 0.01);
    const size = Math.abs(Math.log2(r));
    if (size < 0.5 || r > 20 || r < 0.05) continue;
    const up = r > 1;
    const partial = cur.days < 330 || prev.days < 330 ? ' (per day, since one year is only partly in your export)' : '';
    changes.push({
      key: k.key,
      line: `${times(r)} ${k.label}`,
      why: `${n(a)} in ${prev.year}, ${n(b)} in ${cur.year}${partial}.`,
      up, size,
    });
  }
  changes.sort((x, y) => y.size - x.size);

  const ti = (m: YearMeasures) => m.topics.evidence >= 30 ? m.topics.top[0] : undefined;
  const ia = ti(prev), ib = ti(cur);
  const interest = ia && ib && ia.id !== ib.id ? { from: ia.label, to: ib.label } : null;

  const pa = personality(prev), pb = personality(cur);
  const type = pa.confidence >= 0.35 && pb.confidence >= 0.35 && pa.archetype.id !== pb.archetype.id
    ? { from: pa.archetype.name, to: pb.archetype.name } : null;

  const top = (m: YearMeasures) => m.chats.top.find((c) => !c.group && c.total >= 50)?.name;
  const qa = top(prev), qb = top(cur);
  const person = qa && qb && qa !== qb ? { from: first(qa), to: first(qb) } : null;

  const ca = prev.chronotype, cb = cur.chronotype;
  const clock = ca && cb && ca.n >= 200 && cb.n >= 200 && ca.kind !== cb.kind ? { from: ca.label, to: cb.label } : null;

  return { prevYear: prev.year, prevPerDay: (prev.totals.consumed + prev.totals.created) / Math.max(1, prev.days), changes, interest, type, person, clock };
}

/** one sentence for the story: the most striking difference */
export function headline(c: Comparison, cur: YearMeasures): { line: string; why: string } | null {
  if (c.type) return { line: `You went from ${c.type.from} to ${c.type.to}.`, why: `Your habits shifted enough between ${c.prevYear} and ${cur.year} to change your type.` };
  if (c.interest) return { line: `${c.prevYear} was ${c.interest.from}. ${cur.year} was ${c.interest.to}.`, why: 'Your feed moved with you.' };
  const big = c.changes[0];
  if (big) return { line: `${big.line[0].toUpperCase()}${big.line.slice(1)} ${big.line.startsWith("half") ? "as" : "than"} ${c.prevYear}.`, why: big.why };
  // changes too big for the list above (last year had almost nothing) must not end up as "steady"
  const perDay = (m: YearMeasures) => (m.totals.consumed + m.totals.created) / Math.max(1, m.days);
  const r = (perDay(cur) + 0.01) / (c.prevPerDay + 0.01);
  if (r >= 1.5) return { line: `${cur.year} was a whole different level.`, why: `About ${n(perDay(cur))} likes, saves, posts and messages a day, up from ${c.prevPerDay < 1 ? 'less than one' : n(c.prevPerDay)} in ${c.prevYear}.` };
  if (r <= 1 / 1.5) return { line: `${cur.year} was much calmer.`, why: `About ${n(perDay(cur))} likes, saves, posts and messages a day, down from ${n(c.prevPerDay)} in ${c.prevYear}.` };
  return { line: 'Same you, steady as ever.', why: `No big swings since ${c.prevYear}. Same habits, same energy, one year wiser.` };
}
