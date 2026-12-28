import type { TopicId } from './topics';
import { n } from './format';

/**
 * "In your N years here, you could have…": small habits tied to someone's top interest,
 * worked out over the years they have been on Instagram. Each line is real arithmetic on N.
 * Every interest has several, so people with the same interest and years still see different pairs.
 */
type Line = (y: number, since: number) => string | null;

const r1 = (x: number) => (Math.round(x * 10) / 10).toString();
const sipValue = (monthly: number, years: number) => {
  const i = 0.01; // 12% a year, monthly
  const k = years * 12;
  return monthly * ((Math.pow(1 + i, k) - 1) / i) * (1 + i);
};
const tenK = (label: string, perDay: number, what: string): Line => (y) => {
  const h = y * 365 * perDay;
  return `${perDay === 1 ? 'One hour' : `${perDay * 60} minutes`} of ${what} a day for ${y} years is ${n(h)} hours. That's ${Math.round((h / 10000) * 100)}% of the 10,000 hours people say it takes to master ${label}.`;
};

export const COULD_HAVE: Partial<Record<TopicId, Line[]>> = {
  travel: [
    (y) => {
      const per = Math.ceil(36 / y);
      if (per > 12) return null;
      const months = 12 / per;
      return `Visit just ${per} state${per === 1 ? '' : 's'} or union territor${per === 1 ? 'y' : 'ies'} a year (one trip every ${Number.isInteger(months) ? months : r1(months)} months) and in ${y} years you'd have seen all 36 regions of India.`;
    },
    (y) => `${y} years is ${n(y * 52)} weekends. One road trip a month would be ${n(y * 12)} trips by now.`,
    (y) => `One new country a year since you joined would be ${y} passport stamps by now.`,
    (y) => (y >= 3 ? `Visit one new hill station every 3 months and you'd have ${y * 4} mountain views by now.` : null),
  ],
  food: [
    (y) => `One new recipe a week for ${y} years is ${n(y * 52)} dishes. Enough to cook something different every day for ${r1((y * 52) / 30)} months.`,
    (y) => (y >= 3 ? `Try one dish from a different state or UT every month and you'd have eaten your way across all 36 in 3 years. You've had ${y}.` : null),
    (y) => `One new café a month since you joined would be ${n(y * 12)} cafés. You'd be the friend everyone asks.`,
  ],
  fitness: [
    (y) => {
      const km = y * 365 * 7.5;
      return `10,000 steps a day for ${y} years is about ${n(km)} km. That's Kashmir to Kanyakumari ${r1(km / 3700)} times.`;
    },
    (y) => `20 push-ups a day for ${y} years is ${n(y * 365 * 20)} push-ups.`,
    (y) => `One 5 km run a week for ${y} years is ${n(y * 52 * 5)} km. That's ${r1((y * 52 * 5) / 42.2)} marathons.`,
  ],
  photography: [
    (y, since) => `One photo a day for ${y} years is ${n(y * 365)} photos: a diary of every single day since ${since}.`,
    (y) => `One photo walk a month for ${y} years is ${y * 12} walks. Enough to shoot every state and UT ${r1((y * 12) / 36)} times.`,
    tenK('photography', 1, 'shooting'),
  ],
  cricket: [
    (y) => `${y} IPL seasons is about ${n(y * 70)} matches. Watching every ball would take about ${n(y * 70 * 3.5)} hours.`,
    tenK('cricket', 0.5, 'nets practice'),
    (y) => `Bowling 6 balls a day for ${y} years is ${n(y * 365)} overs. That's ${n((y * 365) / 50)} full ODI innings.`,
  ],
  sports: [
    (y) => `One match a week for ${y} years is ${n(y * 52)} matches. That's a whole career in a local league.`,
    tenK('a sport', 1, 'practice'),
  ],
  space: [
    (y, since) => `Since ${since}, the space station has gone around the Earth about ${n(y * 365 * 15.5)} times.`,
    (y) => {
      const km = y * 365 * 7.5;
      return `10,000 steps a day for ${y} years is ${n(km)} km. That's ${r1((km / 384400) * 100)}% of the way to the Moon.`;
    },
    (y) => `Look up on one clear night a month and you'd have watched ${y * 12} night skies since you joined.`,
  ],
  tech: [
    tenK('coding', 1, 'coding'),
    (y) => `Learning one new skill every 6 months would be ${y * 2} skills by now.`,
    (y) => `One small side project every 3 months is ${y * 4} projects. That's a portfolio.`,
  ],
  study: [
    (y) => `One book a month for ${y} years is ${y * 12} books.`,
    (y) => `10 new words a day for ${y} years is ${n(y * 3650)} words. That's a whole new language.`,
    tenK('a subject', 1, 'study'),
  ],
  gaming: [
    (y) => `Finishing one game a month for ${y} years is ${y * 12} games completed.`,
    tenK('gaming', 1, 'ranked games'),
  ],
  music: [
    (y) => `Learning one song a week on guitar for ${y} years is ${n(y * 52)} songs. Enough for ${Math.floor((y * 52) / 15)} full concerts.`,
    tenK('music', 0.5, 'riyaz'),
    (y) => `Writing one song a month for ${y} years is ${y * 12} songs, or ${Math.floor((y * 12) / 10)} albums.`,
  ],
  movies: [
    (y) => `One movie every weekend for ${y} years is ${n(y * 52)} movies, about ${n(y * 52 * 2.6)} hours of cinema.`,
    (y) => `Writing one short film script a month for ${y} years is ${y * 12} scripts.`,
  ],
  memes: [
    (y) => `One meme a day to your best friend for ${y} years is ${n(y * 365)} memes. A friendship built on reels.`,
    (y) => `Writing one joke a day for ${y} years is ${n(y * 365)} jokes. A stand-up special needs about 60.`,
  ],
  cars: [
    (y) => `Driving the Golden Quadrilateral once a year for ${y} years is about ${n(y * 5850)} km.`,
    (y) => `Saving ₹2,000 a month for ${y} years is ₹${n(y * 24000)}. That's a real down payment.`,
  ],
  fashion: [
    (y) => `One thrifted piece a month for ${y} years is ${y * 12} pieces. A whole new wardrobe.`,
    (y) => `Learning one new outfit idea a week for ${y} years is ${n(y * 52)} looks. No repeats for a year.`,
  ],
  money: [
    (y) => `A ₹500 SIP every month for ${y} years is ₹${n(y * 6000)} put in. At 12% a year it could be about ₹${n(sipValue(500, y))}.`,
    (y) => `Saving ₹100 a day for ${y} years is ₹${n(y * 36500)}.`,
    (y) => `One finance book a month for ${y} years is ${y * 12} books.`,
  ],
  pets: [
    (y) => `Feeding one street dog every day for ${y} years is ${n(y * 365)} meals.`,
    (y) => `One volunteer day at a shelter each month would be ${y * 12} days of very happy dogs.`,
  ],
  art: [
    (y) => `One sketch a day for ${y} years is ${n(y * 365)} sketches, or ${Math.floor((y * 365) / 100)} full sketchbooks.`,
    tenK('art', 1, 'drawing'),
  ],
  dance: [
    (y) => `Learning one routine a month for ${y} years is ${y * 12} routines.`,
    tenK('dance', 0.5, 'practice'),
  ],
  home: [
    (y) => `One new plant a month for ${y} years is ${y * 12} plants. That's a jungle.`,
    (y) => `Fixing one small thing at home every month for ${y} years is ${y * 12} fixes.`,
  ],
  anime: [
    (y) => `One episode a day for ${y} years is ${n(y * 365)} episodes. That's One Piece about ${r1((y * 365) / 1100)} times over.`,
    (y) => `Drawing one manga page a week for ${y} years is ${n(y * 52)} pages, about ${Math.floor((y * 52) / 20)} chapters.`,
  ],
  quotes: [
    (y) => `One page of journaling a day for ${y} years is ${n(y * 365)} pages, or ${Math.floor((y * 365) / 200)} full diaries.`,
    (y) => `One book a month for ${y} years is ${y * 12} books.`,
  ],
};

const GENERAL: Line[] = [
  (y) => `One book a month for ${y} years is ${y * 12} books.`,
  (y) => `${y} years is ${n(y * 52)} weekends. One new place a month would be ${y * 12} places.`,
  (y) => `10,000 steps a day for ${y} years is about ${n(y * 365 * 7.5)} km.`,
];

/** two "you could have" lines for someone's top interest over `years` years since `since`, varied by `seed` */
export function couldHave(topic: TopicId | undefined, years: number, since: number, seed: number): string[] {
  const make = (ls: Line[]) => ls.map((l, i) => ({ t: l(years, since), k: (seed * 31 + i * 17) % 97 })).filter((x) => x.t).sort((a, b) => a.k - b.k).map((x) => x.t!);
  const out = make(topic ? COULD_HAVE[topic] ?? [] : []).slice(0, 2);
  for (const g of make(GENERAL)) if (out.length < 2 && !out.includes(g)) out.push(g);
  return out;
}
