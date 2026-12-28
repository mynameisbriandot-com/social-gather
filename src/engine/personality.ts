// Part 3: the personality engine. Behaviour-based and inspired by the Big Five, but not a psychology test:
// it describes how someone used Instagram this year, from their own numbers, and says why.
//
//  1. SIGNALS     each dimension mixes a few measured habits. A habit's level is 50 + 25·log2(value / bar),
//                 where `bar` is our line for "clearly a lot" (so 50 = right at the line, 75 = twice it).
//                 Logs stop one huge number from drowning the rest. Each habit carries a confidence from how
//                 much data backs it.
//  2. DIMENSIONS  six scores from 0 to 100, with confidence. Low-confidence dimensions are hidden in the story.
//  3. ARCHETYPE   the closest pattern of highs and lows, plus a modifier from the next strongest dimension.
//
// The bars are our judgement, not population statistics, so the copy never compares people to others.

import type { YearMeasures } from './measure';

export const DIMENSIONS = {
  curiosity: { label: 'Curiosity', about: 'How many different topics you explored' },
  creativity: { label: 'Creativity', about: 'How much original content you made' },
  social: { label: 'Social', about: 'How much you talked with people' },
  exploration: { label: 'Exploration', about: 'How many new creators and accounts you found' },
  consistency: { label: 'Consistency', about: 'How steady your habits and interests were' },
  expression: { label: 'Expression', about: 'How much you shared versus took in' },
} as const;
export type Dim = keyof typeof DIMENSIONS;
export const DIMS = Object.keys(DIMENSIONS) as Dim[];

export interface Signal { id: string; label: string; value: number; level: number; confidence: number }
export interface DimScore { dim: Dim; label: string; score: number; confidence: number; signals: Signal[] }
export type Profile = Record<Dim, number>;

const clamp = (x: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, x));
const level = (value: number, bar: number) => (value > 0 ? clamp(50 + 25 * Math.log2(value / bar)) : 0);
const sure = (n: number, enough: number) => Math.min(1, n / enough);
const round = (x: number) => Math.round(x);

/** turn a share (0..1) into a level where `mid` is 50 and 0 or 1 sit at the ends */
const shareLevel = (x: number, mid: number) => clamp(x <= mid ? (x / mid) * 50 : 50 + ((x - mid) / (1 - mid)) * 50);

export function dimensions(m: YearMeasures): DimScore[] {
  const t = m.totals;
  const days = Math.max(1, m.days), weeks = days / 7, months = days / 30.4;
  const msgs = t.messagesSent + t.messagesReceived;
  const monthAll = m.monthly.map((x) => x.all).filter((x) => x > 0);
  const mean = monthAll.reduce((a, b) => a + b, 0) / Math.max(1, monthAll.length);
  const cv = monthAll.length > 2 ? Math.sqrt(monthAll.reduce((a, b) => a + (b - mean) ** 2, 0) / monthAll.length) / Math.max(1, mean) : 1;
  const sig = (id: string, label: string, value: number, lvl: number, confidence: number): Signal => ({ id, label, value: Math.round(value * 1000) / 1000, level: round(lvl), confidence: Math.round(confidence * 100) / 100 });

  const S: Record<Dim, Signal[]> = {
    curiosity: [
      sig('topic_spread', 'Spread across topics', m.topics.diversity, shareLevel(m.topics.diversity, 0.35), sure(m.topics.evidence, 200)),
      sig('topics', 'Topics with a real share', m.topics.distinct, level(m.topics.distinct, 4), sure(m.topics.evidence, 200)),
      sig('searches', 'Searches per week', m.searches.count / weeks, level(m.searches.count / weeks, 1), sure(m.searches.count, 40)),
    ],
    creativity: [
      sig('posts', 'Posts and reels per month', (t.posts + t.reels) / months, level((t.posts + t.reels) / months, 2), sure(t.posts + t.reels, 6)),
      sig('stories', 'Stories per week', t.stories / weeks, level(t.stories / weeks, 4), sure(t.stories, 15)),
      sig('original', 'Made rather than forwarded', (t.posts + t.reels + t.stories) / Math.max(1, t.posts + t.reels + t.stories + t.reelsSent), shareLevel((t.posts + t.reels + t.stories) / Math.max(1, t.posts + t.reels + t.stories + t.reelsSent), 0.3), sure(t.posts + t.reels + t.stories + t.reelsSent, 30)),
    ],
    social: [
      sig('messages', 'Messages per day', msgs / days, level(msgs / days, 25), sure(msgs, 300)),
      sig('chats', 'Active chats', m.chats.active, level(m.chats.active, 12), sure(msgs, 200)),
      sig('starts', 'Conversations started per week', m.chats.starts.mine / weeks, level(m.chats.starts.mine / weeks, 5), sure(m.chats.starts.all, 30)),
    ],
    exploration: [
      sig('creators', 'Different creators liked', m.creators.unique, level(m.creators.unique, 150), sure(t.likes + t.saves, 300)),
      sig('spread', 'Likes spread beyond the top 5', 1 - m.creators.top5Share, shareLevel(1 - m.creators.top5Share, 0.75), sure(t.likes, 300)),
      m.creators.discoveryReliable
        ? sig('discovered', 'New creators per month', m.creators.discovered / months, level(m.creators.discovered / months, 10), sure(m.creators.discovered + t.likes / 10, 100))
        : sig('follows', 'New accounts followed per month', t.newFollowing / months, level(t.newFollowing / months, 8), sure(t.newFollowing, 20)),
    ],
    consistency: [
      sig('active_days', 'Share of days active', m.activeDays / days, shareLevel(m.activeDays / days, 0.8), sure(m.activeDays, 60)),
      sig('steady', 'Steady month to month', 1 - Math.min(1, cv), shareLevel(1 - Math.min(1, cv), 0.75), sure(monthAll.length, 8)),
      sig('loyal', 'Months with your most loyal creator', m.creators.loyal?.months ?? 0, level(m.creators.loyal?.months ?? 0, 9), sure(t.likes, 200)),
      sig('focus', 'Share of your top topic', m.topics.top[0]?.share ?? 0, shareLevel(m.topics.top[0]?.share ?? 0, 0.45), sure(m.topics.evidence, 200)),
      ...(m.folders.count ? [sig('sorted', 'Saves sorted into folders', m.folders.sortedShare, shareLevel(m.folders.sortedShare, 0.4), sure(t.saves, 40))] : []),
    ],
    expression: [
      sig('made_share', 'Made versus took in', t.created / Math.max(1, t.created + t.consumed), shareLevel(t.created / Math.max(1, t.created + t.consumed), 0.3), sure(t.created + t.consumed, 300)),
      sig('comments', 'Comments per week', t.comments / weeks, level(t.comments / weeks, 3), sure(t.comments, 20)),
      sig('stories', 'Stories per week', t.stories / weeks, level(t.stories / weeks, 4), sure(t.stories, 15)),
      sig('talk_share', 'Your share of the talking', t.messagesSent / Math.max(1, msgs), shareLevel(t.messagesSent / Math.max(1, msgs), 0.5), sure(msgs, 300)),
    ],
  };

  return DIMS.map((dim) => {
    const s = S[dim];
    // a habit with no data at all says "probably not much of this": it pulls the score down a little, with low weight
    const w = s.map((x) => 0.25 + x.confidence);
    const score = s.reduce((a, x, k) => a + x.level * w[k], 0) / w.reduce((a, b) => a + b, 0);
    const confidence = s.reduce((a, x) => a + x.confidence, 0) / s.length;
    return { dim, label: DIMENSIONS[dim].label, score: round(score), confidence: Math.round(confidence * 100) / 100, signals: s };
  });
}

// ---------- archetypes ----------
interface ArchetypeDef {
  id: string;
  name: string;
  aka: string;
  line: string;
  /** H = high, L = low; dimensions not listed don't matter */
  pattern: Partial<Record<Dim, 'H' | 'L'>>;
  /** extra pull from a specific habit (0..1) */
  bonus?: (m: YearMeasures) => number;
}

export const ARCHETYPES: ArchetypeDef[] = [
  { id: 'curious_explorer', name: 'The Curious Explorer', aka: 'Rabbit Hole Diver', line: 'One reel leads to a whole new obsession. You go wide and you go deep.', pattern: { curiosity: 'H', exploration: 'H' } },
  { id: 'silent_observer', name: 'The Silent Observer', aka: 'Sees Everything', line: 'You see everything and say very little. Nothing gets past you.', pattern: { expression: 'L', social: 'L', creativity: 'L' },
    bonus: (m) => (m.totals.created / Math.max(1, m.totals.created + m.totals.consumed) < 0.1 ? 0.3 : 0) },
  { id: 'creative_mind', name: 'The Creative Mind', aka: 'Main Character', line: "You don't just watch the year, you publish it.", pattern: { creativity: 'H', expression: 'H' } },
  { id: 'social_connector', name: 'The Social Connector', aka: 'Group Chat CEO', line: 'Your inbox is where things happen. People orbit around you.', pattern: { social: 'H' },
    bonus: (m) => (m.chats.groupShare >= 0.3 ? 0.2 : 0) },
  { id: 'knowledge_collector', name: 'The Knowledge Collector', aka: 'Saved for Later Scholar', line: 'You save to learn, not to scroll. Future you has a library.', pattern: { curiosity: 'H', expression: 'L' },
    bonus: (m) => (m.saveRatio >= 0.15 ? 0.3 + ((m.topics.top.find((x) => x.id === 'study' || x.id === 'space' || x.id === 'tech')?.share ?? 0) >= 0.2 ? 0.4 : 0) : -0.5) },
  { id: 'digital_nomad', name: 'The Digital Nomad', aka: 'Never Bored', line: 'A new interest every season. You never stay in one place for long.', pattern: { exploration: 'H', consistency: 'L' } },
  { id: 'loyal_fan', name: 'The Loyal Fan', aka: 'Ride or Die', line: 'You know what you love and you show up for it, every single month.', pattern: { consistency: 'H', exploration: 'L' },
    bonus: (m) => (m.creators.top5Share >= 0.6 ? 0.15 : 0) },
  { id: 'curator', name: 'The Curator', aka: 'Pinterest Brain', line: 'Everything has a folder. Your saves are better organised than most offices.', pattern: { consistency: 'H' },
    bonus: (m) => (m.folders.count >= 2 && m.folders.sortedShare >= 0.6 ? 1.2 : -2) },
  { id: 'hoarder', name: 'The Treasure Keeper', aka: 'Never Loses a Good Idea', line: 'You save everything, sort nothing, and somehow find it anyway.', pattern: { expression: 'L' },
    bonus: (m) => (m.totals.saves >= 500 && m.folders.sortedShare < 0.15 && m.saveRatio >= 0.25 ? 0.5 : -2) },
  { id: 'steady_scroller', name: 'The Steady One', aka: 'Rock Solid', line: 'Same time, same vibe, every day. Your routine is your superpower.', pattern: { consistency: 'H', curiosity: 'L' } },
];

const MODIFIER: Record<Dim, string> = {
  curiosity: 'with a curious streak',
  creativity: 'with a creative streak',
  social: 'with a social streak',
  exploration: 'with a wandering streak',
  consistency: 'with a steady streak',
  expression: 'with a loud streak',
};

export interface Personality {
  dims: DimScore[];
  profile: Profile;
  archetype: { id: string; name: string; aka: string; line: string; fit: number };
  runnerUp: { id: string; name: string } | null;
  modifier: string | null;
  /** the evidence the story shows under the archetype */
  stamps: string[];
  confidence: number;
}

export function personality(m: YearMeasures): Personality {
  const dims = dimensions(m);
  const profile = Object.fromEntries(dims.map((d) => [d.dim, d.score])) as Profile;
  const conf = Object.fromEntries(dims.map((d) => [d.dim, d.confidence])) as Record<Dim, number>;

  // how well each archetype fits: highs should be high, lows low, weighted by how sure we are.
  // "High" is judged both against the midpoint and against the person's own average, so what stands out
  // for this person counts more than a dimension that is a bit high for everyone.
  const mean = dims.reduce((a, d) => a + d.score, 0) / dims.length;
  const fits = ARCHETYPES.map((a) => {
    let sum = 0, w = 0;
    for (const [dim, want] of Object.entries(a.pattern) as Array<[Dim, 'H' | 'L']>) {
      const s = profile[dim];
      const rel = ((s - 50) + (s - mean)) / 100; // about -1..1
      const ok = want === 'H' ? rel : -rel;
      const weight = 0.3 + conf[dim];
      sum += ok * weight;
      w += weight;
    }
    return { a, fit: sum / w + (a.bonus?.(m) ?? 0) };
  }).sort((x, y) => y.fit - x.fit);

  const best = fits[0];
  const used = new Set(Object.keys(best.a.pattern));
  const extra = dims.filter((d) => !used.has(d.dim) && d.confidence >= 0.4 && d.score >= 65).sort((a, b) => b.score - a.score)[0];

  return {
    dims,
    profile,
    archetype: { id: best.a.id, name: best.a.name, aka: best.a.aka, line: best.a.line, fit: Math.round(best.fit * 100) / 100 },
    runnerUp: fits[1] ? { id: fits[1].a.id, name: fits[1].a.name } : null,
    modifier: extra ? MODIFIER[extra.dim] : null,
    stamps: stampsFor(best.a, m, dims),
    confidence: Math.round((dims.reduce((a, d) => a + d.confidence, 0) / dims.length) * 100) / 100,
  };
}

/** three pieces of evidence, from the habits behind the archetype's strongest dimensions */
function stampsFor(a: ArchetypeDef, m: YearMeasures, dims: DimScore[]): string[] {
  const t = m.totals;
  const n = (x: number) => Math.round(x).toLocaleString('en-IN');
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const pool: Record<string, string | null> = {
    curiosity: m.topics.distinct >= 2 ? `${m.topics.distinct} different interests` : null,
    exploration: m.creators.unique >= 50 ? `${n(m.creators.unique)} different creators` : null,
    creativity: t.posts + t.reels + t.stories > 0 ? `${n(t.posts + t.reels)} posts and reels, ${n(t.stories)} stories` : null,
    social: t.messagesSent + t.messagesReceived > 0 ? `${n(t.messagesSent + t.messagesReceived)} messages` : null,
    consistency: `active ${pct(m.activeDays / Math.max(1, m.days))} of days`,
    expression: t.created + t.consumed > 0 ? `${pct(t.created / Math.max(1, t.created + t.consumed))} made, ${pct(t.consumed / Math.max(1, t.created + t.consumed))} taken in` : null,
  };
  const special: string[] = [];
  if (a.id === 'curator' && m.folders.count) special.push(`${pct(m.folders.sortedShare)} of saves in collections`);
  if (a.id === 'hoarder') special.push(`${n(t.saves)} saves, ${m.folders.count} collections`);
  if (a.id === 'knowledge_collector') special.push(`1 save for every ${Math.max(1, Math.round(1 / Math.max(0.01, m.saveRatio)))} likes`);
  if (a.id === 'silent_observer') special.push(`${n(t.likes)} likes, ${n(t.comments)} comments`);
  if (a.id === 'loyal_fan' && m.creators.loyal) special.push(`@${m.creators.loyal.handle}, ${m.creators.loyal.months} months running`);
  const order = (Object.keys(a.pattern) as Dim[]).concat([...dims].sort((x, y) => y.score - x.score).map((d) => d.dim));
  const out = [...special];
  for (const d of order) {
    const s = pool[d];
    if (s && !out.includes(s)) out.push(s);
    if (out.length >= 3) break;
  }
  return out;
}
