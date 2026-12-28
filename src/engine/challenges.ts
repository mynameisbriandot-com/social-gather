// Challenges for next year, made from this year's numbers, and the check a year later.
// Saved only in this browser (see src/story/local.ts).

import type { YearMeasures } from './measure';

type Metric = 'streak' | 'textFirst' | 'minutesPerDay' | 'made' | 'interests';
export interface Challenge { id: Metric; text: string; target: number; up: boolean; from: number }
export interface ChallengeResult extends Challenge { actual: number | null; done: boolean }

const value: Record<Metric, (m: YearMeasures) => number | null> = {
  streak: (m) => m.longestStreak,
  textFirst: (m) => (m.chats.starts.all >= 30 ? m.chats.starts.mine / m.chats.starts.all : null),
  minutesPerDay: (m) => m.time?.minutesPerActiveDay ?? null,
  made: (m) => m.totals.posts + m.totals.reels + m.totals.stories,
  interests: (m) => (m.topics.evidence >= 30 ? m.topics.distinct : null),
};

export function makeChallenges(m: YearMeasures, max = 3): Challenge[] {
  const out: Challenge[] = [];
  const add = (c: Challenge) => out.length < max && out.push(c);
  const next = m.year + 1;
  const tf = value.textFirst(m);
  if (tf !== null && tf < 0.45) add({ id: 'textFirst', text: `Text first more often: start ${Math.round((tf + 0.1) * 100)}% of your conversations in ${next}.`, target: tf + 0.1, up: true, from: tf });
  const mpd = value.minutesPerDay(m);
  if (mpd !== null && mpd >= 60) add({ id: 'minutesPerDay', text: `Give ${Math.round(mpd * 0.15)} minutes a day back to real life: stay under ${Math.round(mpd * 0.85)} minutes.`, target: mpd * 0.85, up: false, from: mpd });
  const made = value.made(m)!;
  if (made < 12) add({ id: 'made', text: `Post something once a month: 12 posts, reels or stories in ${next}.`, target: 12, up: true, from: made });
  const interests = value.interests(m);
  if (interests !== null && interests <= 3) add({ id: 'interests', text: `Find a new obsession: reach ${interests + 2} interests in ${next}.`, target: interests + 2, up: true, from: interests });
  if (m.longestStreak >= 7) add({ id: 'streak', text: `Beat your ${m.longestStreak}-day streak.`, target: m.longestStreak + 1, up: true, from: m.longestStreak });
  return out;
}

export function checkChallenges(list: Challenge[], m: YearMeasures): ChallengeResult[] {
  return list.map((c) => {
    const actual = value[c.id](m);
    return { ...c, actual, done: actual !== null && (c.up ? actual >= c.target : actual <= c.target) };
  });
}
