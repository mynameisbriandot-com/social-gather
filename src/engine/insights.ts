// Part 4: the "mentalist" library. Each rule looks at the numbers and, only when the evidence is strong,
// returns a short line that feels like we read their mind, plus the proof behind it.
// Rules never mention sensitive topics, never name a person who isn't the user's own chat partner,
// and never guess at things the export can't show.

import { MONTH_LONG, n, pct } from './format';
import type { YearMeasures } from './measure';
import { TOPICS, topicsOf } from './topics';

export interface Insight {
  id: string;
  line: string;
  why: string;
  /** 0 to 1: how striking and how well backed. Higher shows first. */
  strength: number;
}

type Rule = (m: YearMeasures) => Insight | null;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const sumOf = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** ten ways to tease someone who spends a lot of time here; which one they get depends on their own numbers */
export const ROASTS: Array<(x: { hours: number; days: number; perDay: number; films: number; books: number }) => { line: string; why: string }> = [
  (x) => ({ line: `${n(x.hours)} hours. Your thumb deserves a salary.`, why: `That's about ${x.perDay} minutes on an average day. Instagram should be paying you, not the other way round.` }),
  (x) => ({ line: 'Your screen-time report has filed a complaint.', why: `${x.perDay} minutes a day, ${n(x.hours)} hours this year. It would like to speak to your manager.` }),
  (x) => ({ line: `${x.days} full days on Instagram. Somewhere, a gym membership is crying.`, why: `${n(x.hours)} hours of scrolling, zero of them counted as cardio.` }),
  (x) => ({ line: `You could have watched DDLJ ${n(x.films)} times.`, why: `${n(x.hours)} hours on Instagram this year. Raj and Simran would be proud of the commitment, at least.` }),
  (x) => ({ line: `In ${n(x.hours)} hours you could have read ${n(x.books)} books.`, why: "But the reels were better, weren't they? Don't answer that." }),
  (x) => ({ line: 'The algorithm should be paying you rent.', why: `You've lived here for ${n(x.hours)} hours this year. That's not a habit, that's an address.` }),
  (x) => ({ line: 'Your phone knows you better than your mummy does.', why: `${x.perDay} minutes together every day will do that.` }),
  (x) => ({ line: 'If scrolling burned calories, you would be an athlete.', why: `${n(x.hours)} hours of thumb training this year. Olympic level. Unfortunately, not an Olympic sport.` }),
  (x) => ({ line: `${x.days} days on Instagram. Even your Wi-Fi needs a holiday.`, why: 'Your router has seen things. Maybe give it a weekend off in the new year.' }),
  (x) => ({ line: '"Just 5 more minutes," you said. Every day.', why: `Those 5 minutes added up to ${n(x.hours)} hours this year. Bold of you to call them minutes.` }),
];

export const RULES: Rule[] = [
  // a lot of time here: a friendly roast, different for different people
  (m) => {
    const T = m.time;
    if (!T || (T.minutesPerActiveDay < 90 && T.hours < 400)) return null;
    const x = { hours: T.hours, days: Math.floor(T.hours / 24), perDay: T.minutesPerActiveDay, films: Math.round(T.hours / 3.2), books: Math.round(T.hours / 6) };
    const pick = (T.hours * 7 + m.totals.likes * 3 + m.totals.messagesSent + m.year) % ROASTS.length;
    return { id: 'time_roast', ...ROASTS[pick](x), strength: 0.97 };
  },
  // you laugh at one thing and save another
  (m) => {
    if (m.topics.evidence < 60) return null;
    const by = (src: string) => [...m.topics.top].filter((t) => (t.sources[src] || 0) >= 15).sort((a, b) => (b.sources[src] || 0) - (a.sources[src] || 0))[0];
    const liked = by('likes'), saved = by('saves');
    if (!liked || !saved || liked.id === saved.id) return null;
    return {
      id: 'like_vs_save',
      line: `You like ${TOPICS[liked.id].label.toLowerCase()}, but you save ${TOPICS[saved.id].label.toLowerCase()}.`,
      why: 'Likes are who you are today. Saves are who you are planning to become.',
      strength: 0.85,
    };
  },
  // quiet appreciation
  (m) => {
    const t = m.totals;
    if (t.likes < 300 || t.comments >= t.likes / 100) return null;
    return {
      id: 'quiet',
      line: 'You enjoy things quietly.',
      why: `You liked ${n(t.likes)} posts but commented on ${n(t.comments)}. You'd rather appreciate than announce.`,
      strength: 0.55 + clamp(t.likes / 5000) * 0.2,
    };
  },
  // a collector
  (m) => {
    if (m.totals.saves < 100 || m.saveRatio < 0.2) return null;
    return {
      id: 'collector',
      line: 'You collect more than you scroll past.',
      why: `${m.saveRatio >= 0.5 ? `For every 10 posts you liked, you saved ${Math.min(10, Math.round(m.saveRatio * 10))}` : `You saved 1 in every ${Math.round(1 / m.saveRatio)} posts you liked`}. Future you has a lot of homework.`,
      strength: 0.5 + clamp(m.saveRatio) * 0.3,
    };
  },
  // loyal
  (m) => {
    if (m.totals.likes < 200 || m.creators.top5Share < 0.5) return null;
    return {
      id: 'loyal',
      line: "You're loyal, maybe more than you think.",
      why: `${pct(m.creators.top5Share)} of your likes went to just 5 accounts.`,
      strength: 0.45 + m.creators.top5Share * 0.4,
    };
  },
  // reply speed
  (m) => {
    const me = m.chats.replyMinutes.me, them = m.chats.replyMinutes.them;
    if (me === null || them === null || m.totals.messagesSent < 200) return null;
    if (me * 2 < them) return { id: 'fast_reply', line: 'You reply faster than people reply to you.', why: `About ${Math.max(1, Math.round(me))} minutes for you, ${Math.round(them)} for them. You show up.`, strength: 0.6 + clamp(them / me / 10) * 0.2 };
    if (them * 2 < me) return { id: 'slow_reply', line: 'People wait for you. You know it.', why: `They reply in about ${Math.max(1, Math.round(them))} minutes. You take about ${Math.round(me)}. Mysterious, or just busy?`, strength: 0.6 };
    return null;
  },
  // weekend vs workday
  (m) => {
    const days = m.weekday.map((d) => d.n);
    const total = sumOf(days);
    if (total < 500) return null;
    const week = sumOf(days.slice(0, 5)) / 5, end = sumOf(days.slice(5)) / 2;
    if (end >= week * 1.4) return { id: 'weekend', line: 'Weekends are your scroll time.', why: `You're ${Math.round((end / week - 1) * 100)}% more active on a Saturday or Sunday than on a workday.`, strength: 0.4 + clamp(end / week - 1.4) * 0.3 };
    if (week >= end * 1.35) return { id: 'workday', line: 'Instagram is your break, not your weekend.', why: `You're ${Math.round((week / end - 1) * 100)}% more active on workdays. Weekends belong to real life.`, strength: 0.5 + clamp(week / end - 1.35) * 0.3 };
    return null;
  },
  // a secret night shift
  (m) => {
    const c = m.chronotype;
    if (!c || c.n < 300 || (c.kind !== 'early_bird' && c.kind !== 'daytime') || c.nightShare < 0.2) return null;
    return { id: 'night_shift', line: 'Your thumb works a night shift you never talk about.', why: `You look like ${c.kind === 'early_bird' ? 'an early bird' : 'a daytime person'}, but ${pct(c.nightShare)} of your activity happens between 10 PM and 4 AM.`, strength: 0.6 };
  },
  // big plans for folders
  (m) => {
    const f = m.folders;
    if (f.count < 3 || f.abandoned < 2) return null;
    return { id: 'folders_abandoned', line: 'You start organising with big plans.', why: `${f.abandoned} of your ${f.count} saved folders got nothing new this year. We've all been there.`, strength: 0.5 + clamp(f.abandoned / f.count) * 0.2 };
  },
  // a month something happened
  (m) => {
    const b = m.creators.discoveredByMonth;
    if (!m.creators.discoveryReliable || sumOf(b) < 80) return null;
    const sorted = [...b].sort((x, y) => x - y);
    const med = Math.max(3, sorted[6]);
    const max = Math.max(...b), k = b.indexOf(max);
    if (max < 20 || max < med * 2.5) return null;
    const month = MONTH_LONG[['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][k]];
    return { id: 'discovery_burst', line: `Something happened in ${month}.`, why: `You found ${n(max)} new accounts that month, ${Math.round(max / med)}x your usual. A new obsession, maybe?`, strength: 0.6 + clamp(max / med / 10) * 0.25 };
  },
  // a month off
  (m) => {
    const all = m.monthly.map((x) => x.all);
    const total = sumOf(all), active = all.filter((x) => x > 0).length;
    if (total < 1000 || active < 11 || !m.quietMonth) return null;
    const mean = total / 12;
    if (m.quietMonth.n > mean * 0.3) return null;
    return { id: 'month_off', line: `You took a break in ${MONTH_LONG[m.quietMonth.m]}.`, why: `Only ${n(m.quietMonth.n)} things that month, against about ${n(mean)} in a normal one. Hope it was a good break.`, strength: 0.55 };
  },
  // group chat person
  (m) => {
    if (m.totals.messagesSent < 500 || m.chats.groupShare < 0.5) return null;
    return { id: 'group_chats', line: 'You live in the group chat.', why: `${pct(m.chats.groupShare)} of your messages go to groups. You're the reason it never goes quiet.`, strength: 0.45 + clamp(m.chats.groupShare - 0.5) * 0.5 };
  },
  // the thing you keep searching (only for topic searches, never people)
  (m) => {
    const s = m.searches.top.find((x) => x.n >= 4 && topicsOf(x.text).length > 0);
    if (!s) return null;
    return { id: 'search_again', line: `You searched "${s.text}" ${s.n} times.`, why: 'Some things you just keep coming back to.', strength: 0.35 + clamp(s.n / 30) * 0.2 };
  },
  // a long streak
  (m) => {
    if (m.longestStreak < 60) return null;
    return { id: 'streak', line: `${m.longestStreak} days in a row.`, why: "That's your longest run of opening Instagram and doing something. Discipline, just pointed somewhere fun.", strength: 0.35 + clamp(m.longestStreak / 365) * 0.3 };
  },
];

/** the strongest insights, at most `max`, never two from the same family */
export function insights(m: YearMeasures, max = 3): Insight[] {
  const out: Insight[] = [];
  const family = (id: string) => (id === 'fast_reply' || id === 'slow_reply' ? 'reply' : id === 'weekend' || id === 'workday' ? 'week' : id);
  for (const r of RULES) {
    const x = r(m);
    if (x && !out.some((o) => family(o.id) === family(x.id))) out.push(x);
  }
  return out.sort((a, b) => b.strength - a.strength).slice(0, max);
}

/**
 * A sarcastic line for the "Your rhythm" (streak) slide: five situations, four lines each.
 * Which of the four someone gets depends on their own numbers, so friends see different ones.
 */
export const RHYTHM_ROASTS: Record<'legend' | 'addict' | 'regular' | 'casual' | 'rare', Array<(d: number) => string>> = {
  legend: [
    (d) => `${d} days straight. Instagram should give you a long-service award.`,
    () => "Not one day off. Even Instagram's servers took a break more often than you.",
    () => 'Your streak has a better attendance record than you had in school.',
    () => 'At this point you are not using Instagram. You are employed by it.',
  ],
  addict: [
    (d) => `${d} days without a break. Your thumb has never heard of a weekend.`,
    () => 'Holidays, exams, weddings: none of them could stop you.',
    () => 'That is not a streak, that is a lifestyle.',
    (d) => `${d} days in a row. Your gym streak is jealous.`,
  ],
  regular: [
    () => "Consistent enough to worry your mummy, not enough to worry a doctor.",
    (d) => `${d} days, then life happened. Probably a phone charger issue.`,
    () => 'A solid streak. Then you remembered the outside world exists.',
    () => 'Disciplined, just pointed at the wrong app.',
  ],
  casual: [
    () => "You come, you scroll, you leave. Instagram can't figure you out.",
    () => 'Your longest streak is shorter than most people\'s chai breaks. Respect.',
    () => 'Some weeks you are here, some weeks you are a mystery.',
    () => 'Commitment issues, but make it social media.',
  ],
  rare: [
    () => 'Instagram sends you "we miss you" emails, doesn\'t it?',
    () => 'You open the app like it owes you money.',
    () => 'A part-time user. Your screen time must be the envy of your friends.',
    () => 'Touch grass? You live on the grass.',
  ],
};

export function rhythmRoast(m: YearMeasures): string | null {
  const d = m.longestStreak;
  if (!d) return null;
  const band = d >= 300 ? 'legend' : d >= 120 ? 'addict' : d >= 45 ? 'regular' : d >= 14 || m.activeDays >= 120 || (m.time?.minutesPerActiveDay ?? 0) >= 90 ? 'casual' : 'rare'; // short streaks, but here a lot: not a part-timer
  const pick = (d * 7 + m.activeDays * 3 + m.totals.likes) % 4;
  return RHYTHM_ROASTS[band][pick](d);
}

/**
 * Slide 2 ("What you took in"): a teasing-best-friend line. Five situations, four lines each,
 * picked from the person's own numbers so friends usually see different ones.
 */
type Took = { likes: number; saves: number; comments: number; perDay: number; peak: string };
export const TOOK_ROASTS: Record<'hoarder' | 'machine' | 'silent' | 'picky' | 'steady', Array<(x: Took) => string>> = {
  hoarder: [
    (x) => `${x.saves.toLocaleString('en-IN')} saves. That "I'll cook this later" recipe is still waiting for you.`,
    () => 'You save posts like you\'ll have free time someday. Cute.',
    () => 'Your saved folder is a museum. Nobody visits, including you.',
    () => '"Saving it for later." Later never came, did it?',
  ],
  machine: [
    (x) => `${x.perDay} likes a day. Your thumb deserves a salary.`,
    () => 'You like posts faster than people can upload them.',
    () => 'Generous with likes, stingy with replies. We\'ve all noticed.',
    () => 'At this point, a like from you means nothing. Sorry, someone had to say it.',
  ],
  silent: [
    (x) => `${x.likes.toLocaleString('en-IN')} likes and barely any comments. A silent supporter, or just lazy?`,
    () => 'You double tap, you vanish. Classic ghost behaviour.',
    () => 'You have opinions. You just keep them inside, like a true introvert.',
    () => 'Likes: plenty. Comments: missing. Typing is hard, we get it.',
  ],
  picky: [
    () => 'Getting a like from you is harder than getting a Tatkal ticket.',
    () => 'You like posts like they cost money.',
    () => 'Strict marking. Your likes are basically a board exam result.',
    () => 'Very selective. Creators have to earn your double tap.',
  ],
  steady: [
    (x) => `${x.peak} was your hungriest month. What happened? We won't ask.`,
    () => 'Not too much, not too little. Suspiciously balanced.',
    () => 'A healthy scroller. Are you sure you\'re on the right app?',
    (x) => `${x.perDay} likes a day, like clockwork. Very responsible. Very boring.`,
  ],
};

export function tookRoast(m: YearMeasures, peak: string): string | null {
  const t = m.totals;
  if (t.likes + t.saves === 0) return null;
  const perDay = Math.round(t.likes / Math.max(1, m.activeDays));
  const x: Took = { likes: t.likes, saves: t.saves, comments: t.comments, perDay, peak };
  const band = t.saves >= 100 && t.saves >= t.likes * 0.1 ? 'hoarder'
    : perDay >= 20 ? 'machine'
    : t.likes >= 300 && t.comments < t.likes / 50 ? 'silent'
    : perDay < 2 ? 'picky'
    : 'steady';
  const pick = (t.likes * 3 + t.saves * 7 + m.activeDays + m.year) % 4;
  return TOOK_ROASTS[band][pick](x);
}
