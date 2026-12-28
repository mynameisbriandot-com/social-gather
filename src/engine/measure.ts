// Part 2: turns the records of one export into the numbers for one year.
// Pure functions, no UI. Later parts (personality, insights, story) only read what this returns.
// Every block says how much data backs it, so later parts can stay quiet when evidence is thin.

import type { ExportData, Thread } from '../ingest/types';
import { makeClock, MONTHS, WEEKDAYS, type Clock } from './clock';
import { TOPICS, TOPIC_IDS, topicsOf, topicsOfWord, wordsOf, type TopicId } from './topics';

const DAY = 864e5;
const GAP = 6 * 36e5; // 6 quiet hours: the next message starts a new conversation
const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};
const round = (x: number, d = 3) => Math.round(x * 10 ** d) / 10 ** d;

// ---------- years ----------
/** years with activity, newest first, from logs that cover the whole export range */
export function yearsIn(d: ExportData, tz: string) {
  const clock = makeClock(tz);
  const c = new Map<number, number>();
  const add = (t: number) => t && c.set(clock(t).y, (c.get(clock(t).y) || 0) + 1);
  for (const list of [d.likes, d.saves, d.comments, d.posts, d.stories, d.reels]) for (const x of list) add(x.t);
  for (const th of d.threads) for (const m of th.messages) add(m.t);
  return [...c].sort((a, b) => b[0] - a[0]).map(([year, n]) => ({ year, n }));
}

/** the year to show first: the latest one, unless the export was made in its first 45 days */
export function defaultYear(d: ExportData, tz: string) {
  const ys = yearsIn(d, tz).filter((y) => y.n >= 20);
  const ex = makeClock(tz)(d.meta.exportedAt);
  if (!ys.length) return ex.y;
  const [a, b] = ys;
  const dayOfYear = (Date.UTC(ex.y, ex.mo, ex.d) - Date.UTC(ex.y, 0, 1)) / DAY;
  if (a.year === ex.y && dayOfYear < 45 && b?.year === a.year - 1) return b.year;
  return a.year;
}

// ---------- the result ----------
export interface Chronotype {
  kind: 'night_owl' | 'early_bird' | 'evening' | 'daytime';
  label: string;
  peakHour: number;
  quietHour: number;
  /** share of activity between 10 PM and 4 AM */
  nightShare: number;
  /** share of activity between 5 AM and 9 AM */
  morningShare: number;
  n: number;
}

export interface TopicScore { id: TopicId; label: string; score: number; share: number; sources: Record<string, number> }

export interface YearMeasures {
  year: number;
  tz: string;
  /** days the year covers in this export (a partial year when the export starts or ends inside it) */
  days: number;
  activeDays: number;
  totals: {
    likes: number; saves: number; comments: number; posts: number; stories: number; reels: number;
    messagesSent: number; messagesReceived: number; reelsSent: number; reelsReceived: number;
    searches: number; storyLikes: number; newFollowing: number; newFollowers: number; unfollowed: number;
    /** everything the owner made or wrote: posts, stories, reels, comments, messages sent */
    created: number;
    /** everything the owner took in: likes and saves */
    consumed: number;
  };
  hourly: number[];
  weekday: Array<{ d: string; n: number }>;
  monthly: Array<{ m: string; likes: number; saves: number; sent: number; received: number; made: number; all: number }>;
  peakMonth: { m: string; n: number } | null;
  /** the quietest full month; a month cut short by the export date or by joining halfway doesn't count */
  quietMonth: { m: string; n: number } | null;
  /** the month the export was made in, when it wasn't over yet */
  partialMonth: string | null;
  busiestDay: { day: string; n: number } | null;
  longestStreak: number;
  chronotype: Chronotype | null;
  creators: {
    unique: number;
    top: Array<{ handle: string; likes: number; saves: number; months: number }>;
    /** share of likes that went to the top 5 creators */
    top5Share: number;
    /** creators liked in the most different months */
    loyal: { handle: string; months: number } | null;
    /** creators liked or saved for the first time this year */
    discovered: number;
    discoveredByMonth: number[];
    /** false when the export starts too close to this year to know who is really new */
    discoveryReliable: boolean;
  };
  saveRatio: number;
  folders: {
    count: number;
    /** share of this year's saves that are in a folder */
    sortedShare: number;
    sortedAllTime: number;
    biggest: { name: string; items: number } | null;
    list: Array<{ name: string; items: number; reels: number; posts: number; topic: string | null; named: boolean; addedThisYear: number; lastAdded: number; active: boolean }>;
    abandoned: number;
    fileFound: boolean;
  };
  chats: {
    active: number;
    groups: number;
    groupShare: number;
    top: Array<{ name: string; group: boolean; total: number; share: number; mine: number }>;
    /** conversations started after 6 quiet hours, and how many the owner started */
    starts: { all: number; mine: number };
    replyMinutes: { me: number | null; them: number | null };
  };
  oldestFriend: { name: string; since: number; years: number; messagesThisYear: number; total: number } | null;
  soundtrack: { songs: Array<{ title: string; artist: string; t: number }>; topArtist: { name: string; n: number } | null; datedThisYear: boolean } | null;
  topics: {
    top: TopicScore[];
    /** spread across topics, 0 (one topic) to 1 (all topics equal) */
    diversity: number;
    distinct: number;
    /** share of likes and saves we could put a topic on */
    coverage: number;
    byMonth: Array<TopicId | null>;
    /** the topic that grew most from the first half of the year to the second (likes and saves only) */
    rising: { id: TopicId; label: string; from: number; to: number } | null;
    /** the top 3 interests in each quarter (likes and saves), empty when a quarter has too little */
    byQuarter: Array<Array<{ id: TopicId; label: string; share: number }>>;
    evidence: number;
  };
  searches: { count: number; top: Array<{ text: string; n: number }> };
  /**
   * What Instagram itself has written down about them (ad interests and topics, an undated snapshot).
   * Only labels that fit our own topic list are named; the rest are counted, never shown, as some can be sensitive.
   */
  labels: { count: number; topics: Array<{ id: TopicId; label: string }>; /** a label nothing they did this year supports */ odd: string | null };
  /**
   * How much they scrolled past. Instagram keeps "videos watched" and "posts viewed" for a few weeks only,
   * so when that window is long enough we take the daily rate there and apply it to this year's active days.
   */
  scroll: { counted: number; perDay: number | null; estimated: number | null; windowDays: number; reels: number | null; posts: number | null };
  /** the busiest group chat this year, with a small award for each member */
  group: { title: string; members: number; messages: number; mineShare: number; myRank: number;
    awards: Array<{ id: 'talker' | 'night_owl' | 'reels' | 'starter' | 'ghost'; name: string; value: number }> } | null;
  /** every message in the export, not just this year */
  messagesAllTime: { sent: number; received: number; since: number };
  /**
   * Time on Instagram, estimated from the moments the user did something (liked, saved, texted, posted,
   * commented, searched). Actions closer than 10 minutes form one session; each session gets 3 extra minutes
   * for the scrolling around it. Pure scrolling leaves no trace in the export, so this is a lower bound.
   */
  time: {
    hours: number; minutesPerActiveDay: number; sessions: number; longestMinutes: number; longestDay: string | null;
    /** 'viewing': scaled up with the viewing history; 'actions': likes, saves, messages and posts only */
    method: 'viewing' | 'actions';
    /** how many times longer sessions are once viewing is counted, learned from the viewing window */
    factor: number;
    windowDays: number;
    windowMinutesPerDay: number | null;
  } | null;
}

// ---------- measuring ----------
export function measure(d: ExportData, opts: { year: number; tz: string }): YearMeasures {
  const { year, tz } = opts;
  const clock = makeClock(tz);
  const inYear = (t: number) => t > 0 && clock(t).y === year;

  // the part of the year this export covers
  const first = earliest(d);
  const yStart = Date.UTC(year, 0, 1);
  const yEnd = Math.min(Date.UTC(year + 1, 0, 1), d.meta.exportedAt || Infinity);
  const days = Math.max(1, Math.round((yEnd - Math.max(yStart, first || yStart)) / DAY));

  const hourly = new Array(24).fill(0);
  const wd = new Array(7).fill(0);
  const monthly = MONTHS.map((m) => ({ m, likes: 0, saves: 0, sent: 0, received: 0, made: 0, all: 0 }));
  const daily = new Map<string, number>();
  const tickAt = (t: number, kind: 'likes' | 'saves' | 'sent' | 'received' | 'made') => {
    const c = clock(t);
    hourly[c.h]++;
    wd[c.wd]++;
    monthly[c.mo][kind]++;
    monthly[c.mo].all++;
    daily.set(c.day, (daily.get(c.day) || 0) + 1);
  };

  const likes = d.likes.filter((x) => inYear(x.t));
  const saves = d.saves.filter((x) => inYear(x.t));
  for (const x of likes) tickAt(x.t, 'likes');
  for (const x of saves) tickAt(x.t, 'saves');
  const comments = d.comments.filter((x) => inYear(x.t));
  const posts = d.posts.filter((x) => inYear(x.t));
  const stories = d.stories.filter((x) => inYear(x.t));
  const reels = d.reels.filter((x) => inYear(x.t));
  for (const x of [...comments, ...posts, ...stories, ...reels]) tickAt(x.t, 'made');

  const me = d.meta.me;
  let sent = 0, received = 0, reelsSent = 0, reelsReceived = 0;
  for (const th of d.threads) for (const m of th.messages) {
    if (!inYear(m.t)) continue;
    const mine = m.sender === me;
    if (mine) { sent++; if (m.share?.reel) reelsSent++; } else { received++; if (m.share?.reel) reelsReceived++; }
    tickAt(m.t, mine ? 'sent' : 'received');
  }

  // time spent: sessions built from the user's own actions
  const own: number[] = [...likes, ...saves, ...comments, ...posts, ...stories, ...reels].map((x) => x.t);
  for (const x of d.searches) if (inYear(x.t)) own.push(x.t);
  for (const x of d.storyLikes) if (inYear(x.t)) own.push(x.t);
  let allSent = 0, allReceived = 0, since = Infinity;
  for (const th of d.threads) for (const m of th.messages) {
    if (m.sender === me) { allSent++; if (inYear(m.t)) own.push(m.t); } else allReceived++;
    if (m.t && m.t < since) since = m.t;
  }
  // scrolling: the short logs give a daily rate
  // Instagram keeps only recent viewing; take the last 60 days of it, so an odd export can't stretch the window
  const seenAll = [...d.short.videosWatched, ...d.short.postsViewed].map((x) => x.t).filter((x) => x > 0);
  const lastSeen = seenAll.reduce((a, b) => (b > a ? b : a), 0);
  const seen = seenAll.filter((x) => x >= lastSeen - 60 * DAY);
  const seenDays = new Set(seen.map((x) => clock(x).day)).size;
  const time = timeSpent(own, seen, seenDays, d, me, clock);
  const counted = likes.length + saves.length + reelsSent + reelsReceived;
  const perDay = seenDays >= 7 ? seen.length / seenDays : null;
  // whole year = the daily rate × the days they opened Instagram this year, split into reels and posts
  const lo = lastSeen - 60 * DAY;
  const reelsSeen = d.short.videosWatched.filter((x) => x.t >= lo).length;
  const reelShare = seen.length ? reelsSeen / seen.length : 0;
  const estimated = perDay === null ? null : Math.round(Math.round(perDay) * daily.size);
  const scroll = {
    counted, perDay: perDay === null ? null : Math.round(perDay), estimated, windowDays: seenDays,
    reels: estimated === null ? null : Math.round(estimated * reelShare),
    posts: estimated === null ? null : estimated - Math.round(estimated * reelShare),
  };

  const all = hourly.reduce((a, b) => a + b, 0);
  const sortedDays = [...daily].sort((a, b) => b[1] - a[1]);
  const monthsWithData = monthly.filter((m) => m.all > 0);
  const end = d.meta.exportedAt ? clock(d.meta.exportedAt) : null;
  const begin = first ? clock(first) : null;
  const partialMonth = end && end.y === year && new Date(Date.UTC(year, end.mo + 1, 0)).getUTCDate() - Number(end.day.slice(8)) > 2 ? MONTHS[end.mo] : null;
  const joinedIn = begin && begin.y === year && Number(begin.day.slice(8)) > 3 ? MONTHS[begin.mo] : null;
  const fullMonths = monthsWithData.filter((m) => m.m !== partialMonth && m.m !== joinedIn);

  const T = topics(d, likes, saves, posts, clock, inYear);
  return {
    year,
    tz,
    days,
    activeDays: daily.size,
    totals: {
      likes: likes.length, saves: saves.length, comments: comments.length, posts: posts.length, stories: stories.length, reels: reels.length,
      messagesSent: sent, messagesReceived: received, reelsSent, reelsReceived,
      searches: d.searches.filter((x) => inYear(x.t)).length,
      storyLikes: d.storyLikes.filter((x) => inYear(x.t)).length,
      newFollowing: d.following.filter((x) => inYear(x.t)).length,
      newFollowers: d.followers.filter((x) => inYear(x.t)).length,
      unfollowed: d.unfollowed.filter((x) => inYear(x.t)).length,
      created: posts.length + stories.length + reels.length + comments.length + sent,
      consumed: likes.length + saves.length,
    },
    hourly,
    weekday: WEEKDAYS.map((x, i) => ({ d: x, n: wd[i] })),
    monthly,
    peakMonth: monthsWithData.length ? pickBy(monthsWithData, (m) => m.all, 'max', (m) => ({ m: m.m, n: m.all })) : null,
    quietMonth: fullMonths.length > 2 ? pickBy(fullMonths, (m) => m.all, 'min', (m) => ({ m: m.m, n: m.all })) : null,
    partialMonth,
    busiestDay: sortedDays[0] ? { day: sortedDays[0][0], n: sortedDays[0][1] } : null,
    longestStreak: streak([...daily.keys()]),
    chronotype: chronotype(hourly, all),
    creators: creators(d, likes, saves, clock, inYear, year, first),
    saveRatio: likes.length ? round(saves.length / likes.length) : 0,
    folders: folders(d, saves, inYear),
    chats: chats(d.threads, me, inYear),
    oldestFriend: oldestFriend(d.threads, me, inYear, d.meta.exportedAt || Date.now()),
    soundtrack: soundtrack(d, inYear),
    topics: T,
    labels: labelsOf(d, T),
    searches: searchesOf(d, inYear),
    scroll,
    group: groupWrapped(d.threads, me, inYear, clock),
    messagesAllTime: { sent: allSent, received: allReceived, since: since === Infinity ? 0 : since },
    time,
  };
}

function labelsOf(d: ExportData, T: YearMeasures['topics']): YearMeasures['labels'] {
  const all = [...new Set([...d.adInterests, ...d.yourTopics])];
  const by = new Map<TopicId, number>();
  for (const l of all) for (const id of topicsOf(l)) by.set(id, (by.get(id) || 0) + 1);
  const ranked = [...by].sort((a, b) => b[1] - a[1]).map(([id]) => ({ id, label: TOPICS[id].label }));
  const did = (id: TopicId) => Object.entries(T.top.find((t) => t.id === id)?.sources ?? {}).some(([src, k]) => src !== "Instagram's labels" && k > 0);
  const odd = T.evidence >= 100 ? ranked.find((x) => !did(x.id)) : undefined;
  return { count: all.length, topics: ranked.slice(0, 5), odd: odd?.label ?? null };
}

function groupWrapped(threads: Thread[], me: string, inYear: (t: number) => boolean, clock: Clock): YearMeasures['group'] {
  let best: Thread | null = null, bestN = 0;
  for (const th of threads) {
    if (!th.group || th.participants.length < 3) continue;
    const n = th.messages.reduce((a, m) => a + (inYear(m.t) ? 1 : 0), 0);
    if (n > bestN) { best = th; bestN = n; }
  }
  if (!best || bestN < 150) return null;
  const by = new Map<string, { n: number; night: number; reels: number; starts: number }>();
  for (const p of best.participants) by.set(p, { n: 0, night: 0, reels: 0, starts: 0 });
  let prev = 0;
  for (const m of best.messages) {
    if (!inYear(m.t)) continue;
    const s = by.get(m.sender) ?? by.set(m.sender, { n: 0, night: 0, reels: 0, starts: 0 }).get(m.sender)!;
    s.n++;
    const h = clock(m.t).h;
    if (h >= 23 || h < 4) s.night++;
    if (m.share) s.reels++;
    if (!prev || m.t - prev > GAP) s.starts++;
    prev = m.t;
  }
  const rows = [...by].map(([name, s]) => ({ name, ...s }));
  const talkers = [...rows].sort((a, b) => b.n - a.n);
  const awards: NonNullable<YearMeasures['group']>['awards'] = [];
  const give = (id: (typeof awards)[number]['id'], pickRow: typeof rows[number] | undefined, value: number) => {
    if (pickRow) awards.push({ id, name: pickRow.name === me ? 'You' : pickRow.name, value });
  };
  give('talker', talkers[0], talkers[0].n);
  // spread the awards around: each goes to the best person who doesn't have one yet, when that person is close enough
  const taken = new Set([talkers[0].name]);
  const spread = (list: typeof rows, score: (r: typeof rows[number]) => number) => {
    const sorted = [...list].sort((a, b) => score(b) - score(a));
    const top = sorted[0];
    const other = sorted.find((r) => !taken.has(r.name));
    const pickRow = other && score(other) >= score(top) * 0.6 ? other : top;
    if (pickRow) taken.add(pickRow.name);
    return pickRow;
  };
  const active = rows.filter((r) => r.n >= 20);
  const owl = spread(active, (r) => r.night / r.n);
  if (owl && owl.night / owl.n >= 0.1) give('night_owl', owl, round(owl.night / owl.n, 2));
  const reel = spread(rows, (r) => r.reels);
  if (reel && reel.reels >= 5) give('reels', reel, reel.reels);
  const starter = spread(rows, (r) => r.starts);
  if (starter && starter.starts >= 5) give('starter', starter, starter.starts);
  const ghost = talkers.at(-1);
  if (ghost && ghost !== talkers[0] && ghost.n < bestN * 0.05) give('ghost', ghost, ghost.n);
  const mine = by.get(me)?.n ?? 0;
  return {
    title: best.title || 'Your group',
    members: rows.length,
    messages: bestN,
    mineShare: round(mine / bestN),
    myRank: talkers.findIndex((r) => r.name === me) + 1,
    awards,
  };
}

const SESSION_GAP = 10 * 60e3;
const SESSION_EXTRA = 3;
const MINUTES_PER_EVENT = 1;

/**
 * Time spent, in three steps:
 * 1. Sessions from the user's own actions this year: actions under 10 minutes apart are one session,
 *    and each session gets 3 extra minutes for the scrolling around it.
 * 2. In the last few weeks Instagram also keeps every reel watched and post viewed. There we build the
 *    sessions twice: from actions only, and from actions plus viewing. The ratio says how much time
 *    the actions alone miss for this person (clamped to 1 to 8).
 * 3. The year's action sessions times that ratio. Without a viewing window of 7+ days the ratio is 1,
 *    and the card says the number is a lower bound.
 */
function timeSpent(own: number[], seen: number[], seenDays: number, d: ExportData, me: string, clock: Clock): YearMeasures['time'] {
  const year = sessionsOf(own, clock);
  if (!year) return null;
  let factor = 1, windowMinutesPerDay: number | null = null;
  if (seenDays >= 7 && seen.length >= 50) {
    const from = seen.reduce((a, b) => (b < a ? b : a), Infinity), to = seen.reduce((a, b) => (b > a ? b : a), 0);
    const inWin = (t: number) => t >= from && t <= to;
    const acts: number[] = [];
    for (const list of [d.likes, d.saves, d.comments, d.posts, d.stories, d.reels, d.searches, d.storyLikes]) for (const x of list) if (inWin(x.t)) acts.push(x.t);
    for (const th of d.threads) for (const m of th.messages) if (m.sender === me && inWin(m.t)) acts.push(m.t);
    const withViews = sessionsOf([...acts, ...seen], clock, 1);
    const onlyActs = sessionsOf(acts, clock, 1);
    if (withViews) windowMinutesPerDay = Math.round(withViews.minutes / Math.max(1, withViews.days));
    if (withViews && onlyActs && onlyActs.minutes > 0) factor = Math.round(Math.min(8, Math.max(1, withViews.minutes / onlyActs.minutes)) * 10) / 10;
  }
  // never more per day than the viewing window itself shows (plus a little), and never past 12 hours a day
  const capPerDay = Math.min(720, windowMinutesPerDay ? windowMinutesPerDay * 1.25 : 720);
  const minutes = Math.min(year.minutes * factor, capPerDay * Math.max(1, year.days));
  return {
    hours: Math.round(minutes / 60),
    minutesPerActiveDay: Math.round(minutes / Math.max(1, year.days)),
    sessions: year.sessions,
    longestMinutes: Math.round(year.longest),
    longestDay: year.longestDay,
    method: factor > 1 ? 'viewing' : 'actions',
    factor,
    windowDays: seenDays,
    windowMinutesPerDay,
  };
}

function sessionsOf(ts: number[], clock: Clock, min = 30) {
  if (ts.length < min) return null;
  const t = ts.filter((x) => x > 0).sort((a, b) => a - b);
  if (!t.length) return null;
  let minutes = 0, sessions = 0, longest = 0, longestAt = 0, start = t[0], last = t[0], count = 1;
  const perDay = new Map<string, number>();
  const close = () => {
    // A session is never longer than a minute per thing done or seen: 30 posts spread thinly over
    // two hours is 30 minutes of Instagram, not two hours. And one sitting counts for at most 4 hours.
    const m = Math.min(240, (last - start) / 60e3 + SESSION_EXTRA, count * MINUTES_PER_EVENT + SESSION_EXTRA);
    minutes += m;
    sessions++;
    const day = clock(start).day;
    perDay.set(day, (perDay.get(day) || 0) + m);
    if (m > longest) { longest = m; longestAt = start; }
  };
  for (let k = 1; k < t.length; k++) {
    if (t[k] - last > SESSION_GAP) { close(); start = t[k]; count = 0; }
    last = t[k];
    count++;
  }
  close();
  return { minutes, days: perDay.size, sessions, longest, longestDay: longestAt ? clock(longestAt).day : null };
}

/** top interests for every year in the export, oldest first: the long view for "how your interests changed" */
export interface InterestYear { year: number; top: Array<{ id: TopicId; label: string; share: number }>; evidence: number }
export function interestTimeline(d: ExportData, tz: string): InterestYear[] {
  const clock = makeClock(tz);
  const out: InterestYear[] = [];
  for (const { year } of yearsIn(d, tz).slice().reverse()) {
    const inYear = (t: number) => t > 0 && clock(t).y === year;
    const t = topics(d, d.likes.filter((x) => inYear(x.t)), d.saves.filter((x) => inYear(x.t)), d.posts.filter((x) => inYear(x.t)), clock, inYear);
    if (t.evidence < 30 || !t.top.length) continue;
    out.push({ year, top: t.top.slice(0, 3).map((x) => ({ id: x.id, label: x.label, share: x.share })), evidence: t.evidence });
  }
  return out;
}

function earliest(d: ExportData) {
  let min = Infinity;
  for (const list of [d.likes, d.saves, d.comments, d.posts, d.stories]) for (const x of list) if (x.t && x.t < min) min = x.t;
  for (const th of d.threads) for (const m of th.messages) if (m.t && m.t < min) min = m.t;
  return min === Infinity ? 0 : min;
}

function pickBy<T, R>(xs: T[], f: (x: T) => number, dir: 'max' | 'min', out: (x: T) => R): R {
  let best = xs[0];
  for (const x of xs) if (dir === 'max' ? f(x) > f(best) : f(x) < f(best)) best = x;
  return out(best);
}

function streak(days: string[]) {
  const s = days.map((k) => Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)) / DAY).sort((a, b) => a - b);
  let best = s.length ? 1 : 0, run = 1;
  for (let i = 1; i < s.length; i++) {
    run = s[i] - s[i - 1] === 1 ? run + 1 : 1;
    if (run > best) best = run;
  }
  return best;
}

export function chronotype(hourly: number[], n: number): Chronotype | null {
  if (n < 50) return null;
  const sum = (hs: number[]) => hs.reduce((a, h) => a + hourly[h], 0) / n;
  const nightShare = sum([22, 23, 0, 1, 2, 3]);
  const morningShare = sum([5, 6, 7, 8]);
  const eveningShare = sum([18, 19, 20, 21]);
  // peak = the busiest 3-hour window, named by its middle hour
  let peakHour = 0, best = -1, quietHour = 0, worst = Infinity;
  for (let h = 0; h < 24; h++) {
    const w = hourly[(h + 23) % 24] + hourly[h] + hourly[(h + 1) % 24];
    if (w > best) { best = w; peakHour = h; }
    if (w < worst) { worst = w; quietHour = h; }
  }
  // named mainly by the busiest window; the shares catch people whose peak is spread out.
  // (6 of 24 hours is 25% of an even day, so 40% at night is clearly a night person)
  const kind: Chronotype['kind'] =
    peakHour >= 23 || peakHour <= 3 || nightShare >= 0.4 ? 'night_owl'
      : (peakHour >= 5 && peakHour <= 9) || morningShare >= 0.3 ? 'early_bird'
        : peakHour >= 18 || eveningShare >= 0.4 ? 'evening'
          : 'daytime';
  const label = { night_owl: 'Night owl', early_bird: 'Early bird', evening: 'Evening person', daytime: 'Daytime scroller' }[kind];
  return { kind, label, peakHour, quietHour, nightShare: round(nightShare), morningShare: round(morningShare), n };
}

function creators(d: ExportData, likes: ExportData['likes'], saves: ExportData['saves'], clock: Clock, inYear: (t: number) => boolean, year: number, first: number) {
  const byCreator = new Map<string, { likes: number; saves: number; months: Set<number> }>();
  const get = (h: string) => byCreator.get(h) ?? byCreator.set(h, { likes: 0, saves: 0, months: new Set() }).get(h)!;
  for (const x of likes) if (x.owner) { const c = get(x.owner); c.likes++; c.months.add(clock(x.t).mo); }
  for (const x of saves) if (x.owner) { const c = get(x.owner); c.saves++; c.months.add(clock(x.t).mo); }

  // first time each creator was liked or saved, across the whole export
  const firstSeen = new Map<string, number>();
  for (const x of [...d.likes, ...d.saves]) if (x.owner && x.t && (!firstSeen.has(x.owner) || x.t < firstSeen.get(x.owner)!)) firstSeen.set(x.owner, x.t);
  const discoveredByMonth = new Array(12).fill(0);
  let discovered = 0;
  for (const [, t] of firstSeen) if (inYear(t)) { discovered++; discoveredByMonth[clock(t).mo]++; }

  const ranked = [...byCreator].sort((a, b) => b[1].likes + b[1].saves - (a[1].likes + a[1].saves));
  const top5 = ranked.slice(0, 5).reduce((a, [, c]) => a + c.likes, 0);
  const loyal = [...byCreator].sort((a, b) => b[1].months.size - a[1].months.size || b[1].likes - a[1].likes)[0];
  return {
    unique: byCreator.size,
    top: ranked.slice(0, 10).map(([handle, c]) => ({ handle, likes: c.likes, saves: c.saves, months: c.months.size })),
    top5Share: likes.length ? round(top5 / likes.length) : 0,
    loyal: loyal && loyal[1].months.size >= 3 ? { handle: loyal[0], months: loyal[1].months.size } : null,
    discovered,
    discoveredByMonth,
    // we need about 6 months of history before the year to tell "new" from "first time in this export"
    discoveryReliable: first > 0 && first < Date.UTC(year, 0, 1) - 180 * DAY,
  };
}

function folders(d: ExportData, saves: ExportData['saves'], inYear: (t: number) => boolean) {
  const inFolder = new Set<string>();
  for (const c of d.collections) for (const it of c.items) if (it.href) inFolder.add(it.href);
  const sortedThisYear = saves.filter((s) => s.href && inFolder.has(s.href)).length;
  const sortedAll = d.saves.filter((s) => s.href && inFolder.has(s.href)).length;
  const latestAny = Math.max(0, ...d.collections.flatMap((c) => c.items.map((i) => i.t)));
  const list = d.collections.map((c) => {
    const lastAdded = Math.max(c.updated, 0, ...c.items.map((i) => i.t));
    const reels = c.items.filter((i) => /\/reels?\//.test(i.href)).length;
    // what the collection is about: its name first ("Recipes"), else the handles of who's inside
    let topic: TopicId | null = topicsOf(c.name)[0] ?? null;
    const named = topic !== null;
    if (!topic) {
      const votes = new Map<TopicId, number>();
      for (const i of c.items) if (i.owner) for (const id of new Set(wordsOf(i.owner.replace(/[._]/g, ' ')).flatMap(topicsOfWord))) votes.set(id, (votes.get(id) || 0) + 1);
      const best = [...votes].sort((a, b) => b[1] - a[1])[0];
      if (best && best[1] >= Math.max(3, c.items.length * 0.2)) topic = best[0];
    }
    return {
      name: c.name,
      items: c.items.length,
      reels,
      posts: c.items.length - reels,
      topic: topic ? TOPICS[topic].label : null,
      /** true when the name already says the topic ("Recipes"), so it needn't be repeated */
      named,
      addedThisYear: c.items.filter((i) => inYear(i.t)).length,
      lastAdded,
      // a folder is "kept up" if something went in within a year of the newest addition anywhere
      active: lastAdded > 0 && latestAny - lastAdded < 365 * DAY,
    };
  }).sort((a, b) => b.items - a.items);
  return {
    count: list.length,
    sortedShare: saves.length ? round(sortedThisYear / saves.length) : 0,
    sortedAllTime: d.saves.length ? round(sortedAll / d.saves.length) : 0,
    biggest: list[0] ? { name: list[0].name, items: list[0].items } : null,
    list,
    abandoned: list.filter((f) => !f.active).length,
    /** false when the export has no collections file at all (so "zero collections" would be a guess) */
    fileFound: (d.meta.collectionsShape?.files ?? 1) > 0,
  };
}

function chats(threads: Thread[], me: string, inYear: (t: number) => boolean) {
  let total = 0, groupMsgs = 0, startsAll = 0, startsMine = 0;
  const replyMe: number[] = [], replyThem: number[] = [];
  const rows: Array<{ name: string; group: boolean; total: number; mine: number }> = [];
  for (const th of threads) {
    const ms = th.messages.filter((m) => inYear(m.t));
    if (!ms.length) continue;
    let mine = 0;
    for (let i = 0; i < ms.length; i++) {
      const m = ms[i], prev = ms[i - 1];
      const isMine = m.sender === me;
      if (isMine) mine++;
      if (!prev || m.t - prev.t > GAP) { startsAll++; if (isMine) startsMine++; }
      else if (!th.group && m.sender !== prev.sender) (isMine ? replyMe : replyThem).push((m.t - prev.t) / 6e4);
    }
    total += ms.length;
    if (th.group) groupMsgs += ms.length;
    const others = th.participants.filter((p) => p !== me);
    rows.push({ name: th.group ? th.title || others.join(', ') : others[0] || th.title, group: th.group, total: ms.length, mine });
  }
  rows.sort((a, b) => b.total - a.total);
  return {
    active: rows.length,
    groups: rows.filter((r) => r.group).length,
    groupShare: total ? round(groupMsgs / total) : 0,
    top: rows.slice(0, 5).map((r) => ({ ...r, share: round(r.total / total) })),
    starts: { all: startsAll, mine: startsMine },
    replyMinutes: { me: median(replyMe), them: median(replyThem) },
  };
}

/** the one-to-one chat that has been going the longest and is still active this year */
function oldestFriend(threads: Thread[], me: string, inYear: (t: number) => boolean, now: number) {
  let best: YearMeasures['oldestFriend'] = null;
  for (const th of threads) {
    if (th.group || th.messages.length < 20) continue;
    const thisYear = th.messages.filter((m) => inYear(m.t));
    // both sides must have talked this year, a little
    if (thisYear.length < 5 || !thisYear.some((m) => m.sender === me) || !thisYear.some((m) => m.sender !== me)) continue;
    const since = th.messages[0].t;
    if (!best || since < best.since) {
      best = {
        name: th.participants.find((p) => p !== me) || th.title,
        since,
        years: Math.floor(((now - since) / (365.25 * DAY)) * 10) / 10,
        messagesThisYear: thisYear.length,
        total: th.messages.length,
      };
    }
  }
  return best;
}

function soundtrack(d: ExportData, inYear: (t: number) => boolean) {
  if (!d.savedMusic.length) return null;
  const dated = d.savedMusic.filter((s) => inYear(s.t));
  const songs = (dated.length ? dated : d.savedMusic).slice().sort((a, b) => b.t - a.t);
  const artists = new Map<string, number>();
  for (const s of songs) if (s.artist) artists.set(s.artist, (artists.get(s.artist) || 0) + 1);
  const top = [...artists].sort((a, b) => b[1] - a[1])[0];
  return { songs: songs.slice(0, 12), topArtist: top && top[1] >= 2 ? { name: top[0], n: top[1] } : null, datedThisYear: dated.length > 0 };
}

function searchesOf(d: ExportData, inYear: (t: number) => boolean) {
  const c = new Map<string, number>();
  for (const s of d.searches) if (inYear(s.t)) c.set(s.text.toLowerCase(), (c.get(s.text.toLowerCase()) || 0) + 1);
  return { count: [...c.values()].reduce((a, b) => a + b, 0), top: [...c].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([text, n]) => ({ text, n })) };
}

/**
 * Topics, from every place the export gives a clue, weighted by how much the clue says about the person:
 * folder names they typed > their own posts and what they share > searches > saves > likes > Instagram's labels.
 */
function topics(d: ExportData, likes: ExportData['likes'], saves: ExportData['saves'], posts: ExportData['posts'], clock: Clock, inYear: (t: number) => boolean) {
  const score = new Map<TopicId, { score: number; sources: Record<string, number> }>();
  const add = (ids: TopicId[], w: number, source: string) => {
    for (const id of ids) {
      const s = score.get(id) ?? score.set(id, { score: 0, sources: {} }).get(id)!;
      s.score += w / ids.length;
      s.sources[source] = (s.sources[source] || 0) + 1;
    }
  };
  const tagTopics = (tags: string[]) => [...new Set(tags.flatMap(topicsOfWord))];

  // a creator's topics, learned from the hashtags on their posts (across all years) and from their handle
  const creatorTopics = new Map<string, Map<TopicId, number>>();
  const learn = (owner: string | null, ids: TopicId[]) => {
    if (!owner) return;
    const m = creatorTopics.get(owner) ?? creatorTopics.set(owner, new Map()).get(owner)!;
    for (const id of ids) m.set(id, (m.get(id) || 0) + 1);
  };
  for (const x of [...d.likes, ...d.saves]) learn(x.owner, tagTopics(x.tags));
  for (const th of d.threads) for (const m of th.messages) if (m.share?.owner) learn(m.share.owner, topicsOf(m.share.caption));
  const ofCreator = (owner: string | null): TopicId[] => {
    if (!owner) return [];
    const m = creatorTopics.get(owner);
    if (m?.size) return [[...m].sort((a, b) => b[1] - a[1])[0][0]];
    return [...new Set(wordsOf(owner.replace(/[._]/g, ' ')).flatMap(topicsOfWord))];
  };

  // a saved post inside a named collection ("Recipes") takes that collection's topic: the user labelled it
  const inCollection = new Map<string, TopicId[]>();
  for (const c of d.collections) {
    const ids = topicsOf(c.name);
    if (ids.length) for (const it of c.items) if (it.href) inCollection.set(it.href, ids);
  }
  // one creator liked 500 times shouldn't decide someone's whole personality: after 15, each counts less
  const perCreator = new Map<string, number>();

  const byMonth = MONTHS.map(() => new Map<TopicId, number>());
  let covered = 0;
  const item = (x: { t: number; owner: string | null; tags: string[]; href?: string; caption?: string }, w: number, source: string) => {
    let ids = tagTopics(x.tags);
    let weight = w;
    if (!ids.length && x.caption) ids = topicsOf(x.caption);
    if (!ids.length && x.href && inCollection.has(x.href)) ids = inCollection.get(x.href)!;
    if (!ids.length) { ids = ofCreator(x.owner); weight = w * (source === 'likes' ? 0.8 : 0.5); }
    if (!ids.length) return;
    if (x.owner) {
      const k = (perCreator.get(x.owner) || 0) + 1;
      perCreator.set(x.owner, k);
      if (k > 15) weight *= 0.3;
    }
    covered++;
    add(ids, weight, source);
    const mo = byMonth[clock(x.t).mo];
    for (const id of ids) mo.set(id, (mo.get(id) || 0) + weight);
  };
  for (const x of likes) item(x, 1, 'likes');
  const fromLikes = new Map([...score].map(([id, s]) => [id, s.score]));
  for (const x of saves) item(x, 1.5, 'saves');
  for (const p of posts) add(topicsOf(p.caption), 3, 'your posts');
  for (const th of d.threads) for (const m of th.messages) {
    if (!m.share || !inYear(m.t)) continue;
    add(topicsOf(m.share.caption), m.sender === d.meta.me ? 2 : 0.5, m.sender === d.meta.me ? 'reels you shared' : 'reels sent to you');
  }
  for (const s of d.searches) if (inYear(s.t)) add(topicsOf(s.text), 2, 'searches');
  for (const c of d.collections) {
    const n = c.items.filter((i) => inYear(i.t)).length || (c.items.length ? 0 : 1);
    if (n) add(topicsOf(c.name), Math.min(50, 3 * n), 'saved collections');
  }
  // likes lead: when we can read enough of them, everything else together counts at most as much
  const likeSum = [...fromLikes.values()].reduce((a, x) => a + x, 0);
  const restSum = [...score.values()].reduce((a, x) => a + x.score, 0) - likeSum;
  if (likeSum >= 50 && restSum > likeSum) {
    for (const [id, s] of score) { const l = fromLikes.get(id) ?? 0; s.score = l + (s.score - l) * (likeSum / restSum); }
  }
  // Instagram's own labels are an undated snapshot (often hundreds of ad labels): a nudge, not proof.
  // Together they may add at most 15% on top of what the person actually did.
  const labelIds = [...d.adInterests, ...d.yourTopics].map((l) => topicsOf(l)).filter((ids) => ids.length);
  if (labelIds.length) {
    const done = [...score.values()].reduce((a, x) => a + x.score, 0);
    const w = done > 0 ? Math.min(4, (done * 0.15) / labelIds.length) : 4;
    for (const ids of labelIds) add(ids, w, "Instagram's labels");
  }

  const total = [...score.values()].reduce((a, s) => a + s.score, 0);
  const top = [...score]
    .sort((a, b) => b[1].score - a[1].score)
    .map(([id, s]) => ({ id, label: TOPICS[id].label, score: round(s.score, 1), share: total ? round(s.score / total) : 0, sources: s.sources }));
  // first half vs second half of the year
  const half = (a: number, b: number) => {
    const c = new Map<TopicId, number>();
    for (const mo of byMonth.slice(a, b)) for (const [id, w] of mo) c.set(id, (c.get(id) || 0) + w);
    return { c, sum: [...c.values()].reduce((x, y) => x + y, 0) };
  };
  const h1 = half(0, 6), h2 = half(6, 12);
  let rising: { id: TopicId; label: string; from: number; to: number } | null = null;
  if (h1.sum >= 40 && h2.sum >= 40) {
    for (const [id, w] of h2.c) {
      const from = (h1.c.get(id) || 0) / h1.sum, to = w / h2.sum;
      if (to >= 0.08 && to - from >= 0.05 && to >= from * 1.6 && (!rising || to - from > rising.to - rising.from)) {
        rising = { id, label: TOPICS[id].label, from: round(from), to: round(to) };
      }
    }
  }
  const shares = top.map((t) => t.share).filter((x) => x > 0);
  const entropy = -shares.reduce((a, p) => a + p * Math.log(p), 0);
  return {
    top: top.filter((t) => t.share >= 0.01).slice(0, 8),
    diversity: shares.length > 1 ? round(entropy / Math.log(TOPIC_IDS.length)) : 0,
    distinct: top.filter((t) => t.share >= 0.03).length,
    coverage: likes.length + saves.length ? round(covered / (likes.length + saves.length)) : 0,
    byMonth: byMonth.map((m) => ([...m].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null)),
    rising,
    byQuarter: [0, 3, 6, 9].map((q) => {
      const h = half(q, q + 3);
      if (h.sum < 20) return [];
      return [...h.c].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, w]) => ({ id, label: TOPICS[id].label, share: round(w / h.sum) }));
    }),
    evidence: Math.round(total),
  };
}
