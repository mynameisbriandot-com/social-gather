// One funny line for every slide. Each slide always has one: the situation decides the group,
// and the person's own numbers decide which line of the group, so friends see different ones.
// A line may tease, but it may only state things the export really shows.

import { discover } from './discover';
import { n } from './format';
import type { YearMeasures } from './measure';
import { pickOne } from './pick';

export interface QuipContext { m: YearMeasures; /** height of the stack of posts, in metres */ stackMetres: number; /** the export covers about a year or less */ short: boolean }

type Group = readonly string[];

const GROUPS: Record<string, (c: QuipContext) => Group> = {
  intro: () => [
    'Your thumb may want a lawyer for this.',
    'Everything you scroll can and will be used against you.',
    'Take a deep breath. We already did.',
    'You were there for all of it. You just forgot.',
  ],
  stack: ({ stackMetres: h }) => h >= 828 ? [
    "We double-checked this number. Twice. It's real. We're sorry.",
    'Yes, Burj Khalifa is a unit of measurement now. You did this.',
    'Architects need years to go this high. You needed one thumb.',
    'Planes should be warned.',
  ] : [
    "Not quite space. But your thumb didn't take the lift either.",
    'Tourists pay to see something this tall. You built it lying down.',
    'All that climbing, and not one step on your fitness app.',
    'A monument to "just one more reel".',
  ],
  interests: ({ m }) => discover(m).behind ? [
    'You came for the memes. You stayed for this.',
    'Your secret is out. It was never only the memes.',
    'The memes were a cover story.',
    'Everyone likes memes. This part is just you.',
  ] : (m.topics.top[0]?.share ?? 0) >= 0.6 ? [
    "That's not an interest. That's a personality.",
    'Your friends already knew. Now there is evidence.',
    'The algorithm has stopped trying to suggest anything else.',
    'You have a type, and you are not even hiding it.',
  ] : [
    'Your Explore page has no idea who you are. Neither do we.',
    'So many interests, so little finishing anything.',
    'A little of everything. Like a thali, but for reels.',
    'The algorithm needs a whiteboard to keep up with you.',
  ],
  folders: () => [
    'You will get to them. Right after the gym.',
    'Somewhere in there is a recipe you promised to cook.',
    'Out of sight, out of mind, still in saved.',
    'Your saved tab would like to be opened. Once.',
  ],
  soundtrack: () => [
    'Your neighbours probably know these too.',
    "You didn't choose the reel audio. The reel audio chose you.",
    'Now try reading the titles without humming.',
    'Main character music, for walking to the fridge.',
  ],
  messages: ({ m }) => m.totals.messagesSent + m.totals.messagesReceived >= 10000 ? [
    'We counted every single one. Our fingers hurt. Yours must too.',
    'People have written whole novels with fewer words.',
    'And half of them were probably "haha".',
    'Your keyboard has asked for a day off.',
  ] : m.totals.messagesSent + m.totals.messagesReceived >= 1500 ? [
    'Busy enough to be popular, quiet enough to still have a life.',
    'Somewhere in there is a "we should meet soon" from March.',
    'Not one of them was urgent. You opened them all anyway.',
    'A healthy inbox. Your thumb calls this cardio.',
  ] : [
    'Short and sweet. Or you left them on seen.',
    'Quality over quantity. That is what we are calling it.',
    'You use the inbox like a landline: only when needed.',
    'Your "will reply later" list must be historic.',
  ],
  group: ({ m }) => m.group?.myRank === 1 ? [
    'You are the group chat. Everyone else is just visiting.',
    'If you go quiet, someone will call the police.',
    'The mute button was invented for you. With love.',
    'You talk, they react with a thumbs up. Beautiful system.',
  ] : [
    'You read everything and say little. We see you.',
    "You're not the loudest one. You're the one with the screenshots.",
    'Every group needs an audience. Thank you for your service.',
    'Most of this chat was "who is coming?" Nobody came.',
  ],
  oldest: () => [
    "That's longer than most celebrity marriages. We're not crying, you are.",
    'They know too much. You have to stay friends now.',
    'Send them this. Let them deal with the feelings.',
    'They survived all your phases. Give them a medal.',
  ],
  // same bands as the headline on the slide, so the two never disagree
  starter: ({ m }) => startShare(m) > 0.4 && startShare(m) < 0.55 ? [
    'You text first, they text first. Is this what healthy looks like?',
    'Perfectly balanced. Nobody owes anybody a "hi".',
    'Half you, half them. Even your calculator is impressed.',
    'No ego, no waiting games. We had jokes ready for both. Rude.',
  ] : startShare(m) >= 0.55 ? [
    'Without you, most of these chats would be archaeology.',
    "Try not texting first for a week. Actually, don't. It'll hurt.",
    'You carry these conversations. Lift with your legs.',
    'First to text, first to say "you there?"',
  ] : [
    'You rarely text first. You are basically customer support.',
    'They call it playing hard to get. You call it forgetting.',
    'Your friends deserve a "hi" once in a while. Just saying.',
    'You wait for the text like royalty waits for breakfast.',
  ],
  clock: ({ m }) => m.chronotype?.kind === 'night_owl' ? [
    'Your phone has seen more 3 AMs than your pillow.',
    '"Sleeping now, good night." Sure.',
    'Your alarm clock has given up on you.',
    'Even the ghosts want you to put the phone down.',
  ] : m.chronotype?.kind === 'early_bird' ? [
    'You check Instagram before you check if you are awake.',
    'Up before the sun, already behind on stories.',
    'The early bird gets the worm. You got reels.',
    'Your chai is still boiling and you are already scrolling.',
  ] : m.chronotype?.kind === 'evening' ? [
    'Dinner is getting cold, by the way.',
    'The day ends. Your second shift begins.',
    '"I am just relaxing," said the busiest thumb in the house.',
    'Prime time used to be a TV thing. Now it is you.',
  ] : [
    'In broad daylight. During working hours. Bold.',
    'Your boss should not see this slide.',
    'We will not ask what you were supposed to be doing.',
    'Lunch break? That was a long lunch.',
  ],
  time: ({ m }) => (m.time?.minutesPerActiveDay ?? 0) >= 60 ? [
    'We checked our maths. Then we checked yours. Still true.',
    'And you said you had no time for a hobby.',
    'Your thumb needs a lawyer. We know a guy.',
    'Read that number again. Slowly. Now put the kettle on.',
  ] : [
    'Honestly? Reasonable. We are a little disappointed.',
    'You have a life outside this app. Show-off.',
    'Your screen time report sleeps peacefully at night.',
    'Under an hour a day. Who hurt the algorithm?',
  ],
  bigday: () => [
    'We are not asking what happened that day. But we want to.',
    'Your thumb went to bed with a fever.',
    'Your charger was the real hero.',
    'Somebody had an exam the next morning.',
  ],
  vs_headline: () => [
    'Growth? Damage? We only do the counting.',
    'Last year you would like a word with this year you.',
    'Same person, new software update.',
    'Your therapist can have this slide for free.',
  ],
  dimensions: () => [
    'No quiz needed. You already answered with your thumb.',
    'Horoscopes guess. We counted.',
    'You can argue with it, but it has receipts.',
    'Six sides. All of them on their phone.',
  ],
  insta_file: () => [
    'Instagram has been watching you for years. Time to return the favour.',
    'And you thought you were being mysterious.',
    'Somewhere, an advertiser is nodding.',
    'Even your mummy does not keep this many notes on you.',
  ],
  predictions: () => [
    'If we are wrong, blame the stars. If we are right, tell everyone.',
    'You could prove us wrong. But you will not. We have the data.',
    'No crystal ball. Just your own bad habits.',
    'Screenshot this. Come back angry next year.',
  ],
  good_news: () => [
    'You will watch it as a reel anyway.',
    'Put it in your calendar. You will not, but we tried.',
    'See? The future is not all notifications.',
    'A reason to look up from your phone. Briefly.',
  ],
  the_end: ({ m, short }) => short ? ['We see you chose the short version. Coward. (Respectfully.)'] : [
    `${n(m.activeDays)} days of evidence, and you made it to the last slide. Brave.`,
    'You gave us your whole history. No fear, no shame. Respect.',
    'We never see your data. Which is good, because honestly? Yikes.',
    'Your lawyer has advised you to stop scrolling. Your thumb disagrees.',
  ],
};

const startShare = (m: YearMeasures) => m.chats.starts.mine / Math.max(1, m.chats.starts.all);

/** which slides have a line, for the tests */
export const QUIP_IDS = Object.keys(GROUPS);
export const quipGroup = (id: string, c: QuipContext) => GROUPS[id]?.(c) ?? null;

/** the line for one slide; each slide mixes its own name in, so they don't all pick the same position */
export function quip(id: string, c: QuipContext): string | null {
  const g = quipGroup(id, c);
  return g ? pickOne(g, c.m, id) : null;
}
