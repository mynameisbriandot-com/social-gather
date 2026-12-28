// What the export says about how someone lives on Instagram, as habits a film character can share.
// characters.ts gives every character a few of these; a habit in common pulls the two together, and the twin
// slide then says so with the person's own number. A habit only counts when the year clearly shows it.
import { n, pct } from './format';
import type { YearMeasures } from './measure';
import { pickOne } from './pick';

export const HABITS = ['night', 'early', 'group', 'loyal', 'starter', 'reply', 'listener', 'tidy', 'saver', 'maker', 'stories', 'commenter', 'quiet', 'devoted', 'explorer', 'streak', 'comeback', 'reinvent', 'sharer'] as const;
export type Habit = (typeof HABITS)[number];
/** strength is 0..1: 0.4 is just past the line, 1 is four times past it */
export interface HabitHit { id: Habit; strength: number; proof: string }

const past = (value: number, line: number) => (value >= line ? Math.min(1, 0.4 + 0.3 * Math.log2(value / line)) : 0);

export function habits(m: YearMeasures): HabitHit[] {
  const t = m.totals, out: HabitHit[] = [];
  const add = (id: Habit, strength: number, proof: () => string) => { if (strength > 0) out.push({ id, strength: Math.round(strength * 100) / 100, proof: proof() }); };

  const all = m.hourly.reduce((a, b) => a + b, 0);
  const night = all ? [22, 23, 0, 1, 2, 3].reduce((a, h) => a + m.hourly[h], 0) / all : 0;
  add('night', m.chronotype?.kind === 'night_owl' || night >= 0.4 ? Math.min(1, 0.3 + night) : 0, () => `${pct(night)} of your year happened between 10 PM and 4 AM.`);
  const hr = m.chronotype?.peakHour ?? 0;
  add('early', m.chronotype?.kind === 'early_bird' ? 1 : 0, () => `Your busiest hour is ${hr === 0 ? '12 AM' : hr < 12 ? `${hr} AM` : hr === 12 ? '12 PM' : `${hr - 12} PM`}.`);

  const msgs = t.messagesSent + t.messagesReceived;
  add('group', msgs >= 300 && m.chats.groups >= 2 ? past(m.chats.groupShare, 0.35) * 1.3 : 0, () => `${pct(m.chats.groupShare)} of your messages were in group chats.`);
  const yrs = m.oldestFriend ? Math.floor(m.oldestFriend.years) : 0;
  add('loyal', yrs >= 3 && m.oldestFriend!.messagesThisYear >= 30 ? past(yrs, 3) : 0, () => `${yrs} years of chats with the same friend, and still talking.`);
  const s = m.chats.starts, start = s.mine / Math.max(1, s.all);
  add('starter', s.all >= 30 && start >= 0.55 ? Math.min(1, 0.5 + (start - 0.55) * 2) : 0, () => `You started ${pct(start)} of your conversations.`);
  const r = m.chats.replyMinutes;
  add('reply', r.me !== null && r.them !== null && r.me <= 20 && r.me * 1.5 < r.them && t.messagesSent >= 200 ? 0.8 : 0, () => `You reply in about ${Math.max(1, Math.round(r.me!))} minute${Math.max(1, Math.round(r.me!)) === 1 ? '' : 's'}.`);
  add('listener', msgs >= 200 && t.messagesReceived >= t.messagesSent * 1.3 ? Math.min(1, 0.4 + 0.4 * Math.log2(t.messagesReceived / Math.max(1, t.messagesSent) / 1.3)) : 0, () => `${n(t.messagesReceived)} messages received, ${n(t.messagesSent)} sent.`);
  add('sharer', past(t.reelsSent, 200), () => `You sent ${n(t.reelsSent)} reels and posts to friends.`);

  add('tidy', m.folders.count >= 2 && t.saves >= 30 && m.folders.sortedShare >= 0.5 ? 0.3 + m.folders.sortedShare * 0.7 : 0, () => `${pct(m.folders.sortedShare)} of your saves are sorted into collections.`);
  add('saver', m.saveRatio >= 0.1 ? past(t.saves, 250) : 0, () => `You kept ${n(t.saves)} posts to come back to.`);
  const made = t.posts + t.reels;
  add('maker', past(made, 12), () => `You made ${n(made)} posts and reels this year.`);
  add('stories', past(t.stories, 120), () => `You shared ${n(t.stories)} stories this year.`);
  add('commenter', past(t.comments, 100), () => `You left ${n(t.comments)} comments this year.`);
  add('quiet', t.likes >= 300 && t.comments <= t.likes / 100 && made + t.stories <= 15 ? 0.8 : 0, () => `${n(t.likes)} likes, only ${n(t.comments)} comment${t.comments === 1 ? '' : 's'}.`);

  const top = m.topics.top[0];
  add('devoted', top && m.topics.evidence >= 60 && top.share >= 0.55 ? Math.min(1, top.share) : 0, () => `${top!.label}: ${pct(top!.share)} of your interests.`);
  add('explorer', past(m.creators.unique, 500), () => `You liked posts from ${n(m.creators.unique)} different accounts.`);
  add('streak', past(m.longestStreak, 75), () => `You showed up ${n(m.longestStreak)} days in a row.`);
  const h1 = m.monthly.slice(0, 6).reduce((a, x) => a + x.all, 0), h2 = m.monthly.slice(6).reduce((a, x) => a + x.all, 0);
  add('comeback', h1 >= 100 ? past(h2 / h1, 1.5) : 0, () => `Your second half of the year was ${h2 >= h1 * 3 ? `${Math.round(h2 / h1)} times as active as` : `${Math.round((h2 / h1 - 1) * 100)}% busier than`} the first.`);
  const up = m.topics.rising;
  add('reinvent', up ? Math.min(1, 0.4 + (up.to - up.from) * 2) : 0, () => `${up!.label} grew from ${pct(up!.from)} to ${pct(up!.to)} of your interests.`);
  return out.sort((a, b) => b.strength - a.strength);
}

/** what the two have in common, always said as a strength; the person's number follows it */
export const HABIT_LINES: Record<Habit, readonly string[]> = {
  night: ['You both do your best thinking when the city sleeps.', 'You both come alive after dark.', 'The night belongs to people like you two.'],
  early: ['You both start before the world wakes up.', 'You both win the morning first.', 'You both have the day half done before others open their eyes.'],
  group: ['You both turn a group into a gang.', 'You both are the reason everyone stays together.', 'You both are happiest with the whole team around.'],
  loyal: ['You both keep your people for life.', 'You both stay, long after others move on.', 'You both know what a real friend is worth.'],
  starter: ['You both make the first move.', 'You both walk up and say hello first.', 'You both keep people close by reaching out.'],
  reply: ['You both show up when someone calls.', 'You both are there before anyone has to ask twice.', 'You both never leave a friend waiting.'],
  listener: ['You both listen first. It is why people trust you.', 'You both make others feel heard.', 'You both give people room to talk.'],
  tidy: ['You both like everything in its place.', 'You both have a system, and it works.', 'You both bring order to beautiful chaos.'],
  saver: ['You both spot a treasure and keep it safe.', 'You both never let a good idea slip away.', 'You both know what is worth keeping.'],
  maker: ['You both make things instead of only watching them.', 'You both leave something of your own behind.', 'You both turn ideas into something real.'],
  stories: ['You both live life out loud.', 'You both know how to hold a room.', 'You both make an ordinary day worth watching.'],
  commenter: ['You both say the thing others only think.', 'You both have a voice, and you use it.', 'You both make people smile with a single line.'],
  quiet: ['You both notice far more than you say.', 'You both have a calm that needs no spotlight.', 'You both let others talk, and miss nothing.'],
  devoted: ['You both go all in on what you love.', 'You both found your thing and gave it your heart.', 'You both have one great love, and it shows.'],
  explorer: ['You both keep finding new worlds.', 'You both follow curiosity wherever it goes.', 'You both see more of the map than most people.'],
  streak: ['You both keep going when others stop.', 'You both never skip a day.', 'You both have the discipline great things need.'],
  comeback: ['You both got stronger as the story went on.', 'You both save your best for the second half.', 'You both know how to come back bigger.'],
  reinvent: ['You both are brave enough to change.', 'You both keep growing into someone new.', 'You both let life surprise you.'],
  sharer: ['You both think of your friends first.', 'You both see something good and share it.', 'You both make sure nobody misses the fun.'],
};
export const habitLine = (h: HabitHit, m: YearMeasures) => `${pickOne(HABIT_LINES[h.id], m, `habit-${h.id}`)} ${h.proof}`;
