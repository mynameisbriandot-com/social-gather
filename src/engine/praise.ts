// The warm side of the story: lines for the twin and personality slides that people are proud to show.
// No teasing in here. Every "earned" line needs a real number behind it, so nobody gets empty flattery.
import { n, pct } from './format';
import { habits } from './habits';
import type { YearMeasures } from './measure';
import type { Dim } from './personality';
import { pickOne, seedOf } from './pick';

/** what someone and their twin have in common, always said as a strength (low scores too) */
export const SHARED: Record<Dim, { high: readonly string[]; low: readonly string[] }> = {
  curiosity: {
    high: ["You both ask one more question than everyone else. That's how good stories start.", 'You both stay curious long after others stop looking.', 'You both find something interesting in everything.', 'You both learn for the joy of it. That never goes out of style.'],
    low: ['You both know exactly what you love. That is rare.', "You both go deep, not wide. That's how people get great at things.", 'You both have a clear taste and trust it.', "You both don't need every trend. You already found your thing."],
  },
  creativity: {
    high: ['You both make things instead of only watching them.', 'You both see a picture where others see a wall.', 'You both leave the world a little more beautiful.', 'You both have an eye you cannot teach.'],
    low: ['You both know good work when you see it.', 'You both let others shine. That takes confidence.', 'You both have taste, and no need to prove it.', 'You both notice the details that others scroll past.'],
  },
  social: {
    high: ['You both make people feel included.', 'You both are the reason a group stays a group.', 'You both show up for your people.', 'You both turn strangers into friends.'],
    low: ['You both keep a small circle, and keep it well.', 'You both choose your people carefully. They are lucky.', 'You both are great company, even alone.', "You both listen more than you talk. It's why people trust you."],
  },
  exploration: {
    high: ['You both say yes to the new road.', 'You both are first to find what everyone loves later.', 'You both keep an open mind. It shows.', 'You both would rather discover than follow.'],
    low: ['You both are loyal to what you love.', 'You both know that favourites are favourites for a reason.', 'You both stay when others move on.', 'You both build on what you know. It adds up.'],
  },
  consistency: {
    high: ['You both keep showing up. That is most of what success is.', 'You both do quietly every day what others only plan.', 'You both can be counted on. Every single time.', 'You both have the patience great things need.'],
    low: ['You both follow the spark, not the schedule.', 'You both bring energy when it counts.', 'You both keep life interesting. No two weeks alike.', 'You both know when to drop everything and go.'],
  },
  expression: {
    high: ['You both say what others only think.', 'You both light up a room, or a comment section.', 'You both have a voice, and you use it.', 'You both are unforgettable. Ask anyone.'],
    low: ["You both don't need to be loud to be noticed.", 'You both let your work do the talking.', 'You both have a calm that people look for.', 'You both see more because you speak less.'],
  },
};

export const TWIN_OPENERS: readonly string[] = [
  "You'd get along from the first scene.",
  'If your life were a film, this is the role.',
  'Same spark, different screenplay.',
  'Some people are written as heroes. Some just live like it.',
];

export const TWIN_CLOSERS: readonly string[] = [
  "Know someone who'd agree? Show them.",
  "Now ask your best friend who they'd get.",
  'Tag along with your twin. Put it on your story.',
  'Send this to the friend who always said so.',
];

export interface Earned { id: string; /** the compliment */ line: string; /** the number behind it */ proof: string; strength: number }
/** good things about this person that their year really shows, best first. Ids match habits.ts where they say the same thing. */
export function earned(m: YearMeasures): Earned[] {
  const t = m.totals, out: Earned[] = [];
  // what stands out most in this person's year goes first, so friends don't all read the same two
  const clear = new Map(habits(m).map((h) => [h.id as string, h.strength]));
  const add = (ok: boolean, id: string, warmth: number, lines: readonly string[], proof: () => string) => { if (ok) out.push({ id, strength: (clear.get(id) ?? 0.35) + warmth * 0.3, line: pickOne(lines, m, `earned-${id}`), proof: proof() }); };
  const msgs = t.messagesSent + t.messagesReceived;
  const o = m.oldestFriend, yrs = o ? Math.floor(o.years) : 0;
  add(yrs >= 3, 'loyal', 0.95, ["You're the friend who stays", 'Your friendships last', 'You take care of old friendships'], () => `${yrs} years of chats with the same friend, still going`);
  const r = m.chats.replyMinutes;
  add(r.me !== null && r.them !== null && r.me * 1.3 < r.them && t.messagesSent >= 200, 'reply', 0.85, ['People can count on you', 'You show up when someone texts', 'You make people feel important'], () => `You reply in about ${mins(r.me!)}. They take ${mins(r.them!)}`);
  const s = m.chats.starts, start = s.mine / Math.max(1, s.all);
  add(s.all >= 30 && start >= 0.55, 'starter', 0.8, ['You keep friendships alive', 'You reach out first, and it matters', 'You check in on people'], () => `You start ${pct(start)} of your conversations`);
  add(msgs >= 200 && t.messagesReceived >= t.messagesSent * 1.3, 'listener', 0.72, ["You're a good listener", 'People open up to you', 'You give people room to talk'], () => `${n(t.messagesReceived)} messages received, ${n(t.messagesSent)} sent`);
  const made = t.posts + t.reels;
  add(made >= 12, 'maker', 0.78, ['You make things, not just watch them', "You're brave enough to share your work", 'You put something of your own into the world'], () => `${n(made)} posts and reels this year`);
  add(t.comments >= 100, 'commenter', 0.65, ['You make people feel seen', "You're generous with kind words", 'You say something when others scroll on'], () => `${n(t.comments)} comments this year`);
  add(t.reelsSent >= 60, 'sharer', 0.66, ['You think of your friends', 'You love making your friends smile', "You don't keep the good stuff to yourself"], () => `${n(t.reelsSent)} reels and posts sent to friends`);
  add(m.folders.sortedShare >= 0.5 && m.folders.count >= 2, 'tidy', 0.68, ['You have a clear, organised mind', 'You know exactly where your ideas are', 'You turn chaos into a collection'], () => `${pct(m.folders.sortedShare)} of your saves are sorted`);
  add(m.topics.distinct >= 5 && m.topics.evidence >= 30, 'range', 0.62, ['You can talk to anyone about anything', 'Your mind is always open', "You're never boring company"], () => `${m.topics.distinct} different interests this year`);
  add(m.creators.unique >= 500, 'explorer', 0.5, ['You support a lot of people', "You're generous with your likes", 'You give new creators a chance'], () => `Likes for ${n(m.creators.unique)} different accounts`);
  const top = m.topics.top[0];
  add(!!top && top.share >= 0.5 && m.topics.evidence >= 60, 'devoted', 0.6, ['You know what you love', 'When you love something, you mean it', 'You have a real passion'], () => `${top!.label}, ${pct(top!.share)} of your interests`);
  const up = m.topics.rising;
  add(!!up, 'reinvent', 0.58, ['You keep growing', "You're not afraid of new things", 'You let yourself change'], () => `${up!.label} went from ${pct(up!.from)} to ${pct(up!.to)} of your interests`);
  add(m.longestStreak >= 60, 'streak', 0.45, ['You have real staying power', 'When you start something, you stick with it', 'You have more discipline than you think'], () => `${n(m.longestStreak)} days in a row without a break`);
  const mpd = m.time?.minutesPerActiveDay ?? 0;
  add(mpd > 0 && mpd < 60 && m.activeDays >= 30, 'balance', 0.57, ['You have a life beyond the screen', 'You know when to put the phone down', 'You keep Instagram in its place'], () => `About ${mpd} minutes a day here`);
  add(msgs >= 100 && Math.abs(t.messagesSent / msgs - 0.5) <= 0.05, 'fair', 0.55, ['You give as much as you get', "You're easy to talk to", 'You listen as much as you talk'], () => `${n(t.messagesSent)} messages sent, ${n(t.messagesReceived)} received`);
  return out.sort((a, b) => b.strength - a.strength || (seedOf(m, a.id) - seedOf(m, b.id)));
}
const mins = (x: number) => { const k = Math.max(1, Math.round(x)); return k >= 90 ? `${Math.round(k / 60)} hours` : `${k} minute${k === 1 ? '' : 's'}`; };

/**
 * The two good things on the twin slide. Always two, always with a number, and never the habit the slide has
 * just mentioned. For a quiet year the gentlest true things fill in.
 */
export function twoGoodThings(m: YearMeasures, said?: string): Earned[] {
  const out = earned(m).filter((e) => e.id !== said).slice(0, 2);
  const t = m.totals;
  const rest: Array<[boolean, Omit<Earned, 'strength'>]> = [
    [t.likes > 0, { id: 'kind', line: pickOne(["You're quick to appreciate others", 'You give good moments their due', 'You make small moments count'], m, 'kind'), proof: `${n(t.likes)} like${t.likes === 1 ? '' : 's'} given this year` }],
    [t.saves > 0, { id: 'saver', line: pickOne(['You know a good idea when you see one', 'You have an eye for what matters', 'You plan ahead'], m, 'saver'), proof: `${n(t.saves)} post${t.saves === 1 ? '' : 's'} saved for later` }],
    [true, { id: 'choosy', line: pickOne(['You choose your moments', 'You keep your days for yourself', 'You come and go as you like'], m, 'choosy'), proof: `Here on ${n(m.activeDays)} day${m.activeDays === 1 ? '' : 's'} this year` }],
  ];
  for (const [ok, e] of rest) if (ok && out.length < 2 && e.id !== said) out.push({ ...e, strength: 0.1 });
  return out;
}

/** the personality slide: three ways to say each type, all of them good news */
export const TYPE_LINES: Record<string, readonly string[]> = {
  curious_explorer: ['One reel leads to a whole new obsession. You go wide and you go deep.', 'You find things before they are famous. People should follow you around.', 'Your mind has no closed doors. It makes you great company.'],
  silent_observer: ['You see everything and say very little. Nothing gets past you.', 'Quiet, sharp, and always one step ahead of the room.', "You don't need the spotlight. You're the one who notices who does."],
  creative_mind: ["You don't just watch the year, you publish it.", 'Where others scroll, you create. That takes courage.', 'You turn ordinary days into something worth looking at.'],
  social_connector: ['Your inbox is where things happen. People orbit around you.', "You're the thread that holds your friends together.", 'People feel closer because you are in the chat.'],
  knowledge_collector: ['You save to learn, not to scroll. Future you has a library.', 'You collect ideas the way others collect likes. Good trade.', 'Ask you anything. You probably saved the answer.'],
  digital_nomad: ['A new interest every season. You never stay in one place for long.', 'You are never bored, and never boring.', 'Life is a buffet and you actually try things.'],
  loyal_fan: ['You know what you love and you show up for it, every single month.', 'Trends come and go. You stay. That is rare.', 'Anyone would be lucky to have a fan like you.'],
  curator: ['Everything has a place. Your saves are better organised than most offices.', 'You have taste, and a system. A dangerous combination.', 'Give you chaos and you hand back a collection.'],
  hoarder: ['You spot a good idea instantly and never let it go.', 'Your saved tab is a treasure chest. One day it will pay off.', 'You see value where others scroll past.'],
  steady_scroller: ['Same time, same vibe, every day. Your routine is your superpower.', "Calm, reliable, always there. The world runs on people like you.", 'You keep your rhythm while everyone else loses theirs.'],
};
