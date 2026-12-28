// Part 4: "good news for next year". A hand-curated list shipped with the app, matched to the user's
// interests on their device. Dates are as announced when checked and can move, so cards say "expected".
// Update this list once a year (see README). Last checked: 22 Dec 2026, mainly against Wikipedia's
// "2027 in sports", "2027 in spaceflight" and "List of Hindi films of 2027".

import type { TopicId } from './topics';

export interface UpcomingEvent {
  topics: TopicId[];
  title: string;
  /** when, in plain words */
  when: string;
  /** one friendly line */
  note: string;
  /** a rough sort key, YYYY-MM */
  month: string;
}

export const EVENTS_YEAR = 2027;
export const EVENTS_CHECKED = '22 Dec 2026';

export const EVENTS: UpcomingEvent[] = [
  // cricket
  { topics: ['cricket'], title: 'ICC Men\'s Cricket World Cup', when: '4 Oct to 21 Nov', month: '2027-10', note: 'In South Africa, Zimbabwe and Namibia. Clear your evenings.' },
  { topics: ['cricket'], title: 'IPL 2027', when: 'expected March to May', month: '2027-03', note: 'Two months of arguments in the group chat.' },
  // other sports
  { topics: ['sports'], title: 'FIFA Women\'s World Cup', when: '24 Jun to 25 Jul', month: '2027-06', note: 'The first one in South America, in Brazil.' },
  { topics: ['sports'], title: 'UEFA Champions League final', when: '5 Jun', month: '2027-06', note: 'In Spain. One night, a whole season decided.' },
  { topics: ['sports'], title: 'Wimbledon', when: '28 Jun to 11 Jul', month: '2027-06', note: 'Grass, whites and late-night finals in India.' },
  { topics: ['sports'], title: 'All England Badminton', when: '4 to 14 Mar', month: '2027-03', note: 'The big one for badminton fans.' },
  { topics: ['sports', 'fitness'], title: 'World Athletics Championships', when: '10 to 19 Sep', month: '2027-09', note: 'In Beijing. Javelin night is the one to watch.' },
  { topics: ['sports'], title: 'AFC Asian Cup kicks off', when: 'from 23 Dec', month: '2027-12', note: 'Asia\'s football championship, in Saudi Arabia.' },
  // cars
  { topics: ['cars', 'sports'], title: 'Formula 1 2027 season', when: '12 Mar to 12 Dec', month: '2027-03', note: '24 races, from Bahrain to Abu Dhabi.' },
  // space
  { topics: ['space', 'travel', 'photography'], title: 'Total solar eclipse', when: '2 Aug', month: '2027-08', note: 'One of the longest of the century, across North Africa, southern Spain and the Middle East.' },
  { topics: ['space'], title: 'Gaganyaan: India\'s first crewed spaceflight', when: 'expected in 2027', month: '2027-06', note: 'Indian astronauts on an Indian rocket, if the schedule holds.' },
  { topics: ['space'], title: 'Chandrayaan-4 launches', when: 'expected from early 2027', month: '2027-02', note: 'ISRO\'s mission to bring Moon samples back to Earth.' },
  { topics: ['space'], title: 'NASA Artemis III', when: 'planned for mid-2027', month: '2027-07', note: 'Astronauts testing the Moon landers in orbit.' },
  // movies
  { topics: ['movies', 'anime'], title: 'Avengers: Secret Wars', when: '17 Dec', month: '2027-12', note: 'Plan your December now.' },
  { topics: ['movies', 'memes'], title: 'Golmaal 5', when: 'expected 8 Jan', month: '2027-01', note: 'The year starts with chaos, on purpose.' },
  { topics: ['movies', 'music'], title: 'Love & War', when: 'expected 21 Jan', month: '2027-01', note: 'Sanjay Leela Bhansali\'s next big one.' },
  { topics: ['movies'], title: 'The Oscars', when: '14 Mar', month: '2027-03', note: 'The 99th Academy Awards. Make your picks early.' },
  // music
  { topics: ['music'], title: 'The Grammys', when: '7 Feb', month: '2027-02', note: 'The 69th Grammy Awards, in Los Angeles.' },
];

/** up to `max` events for the user's interests, in order of how much they care, then by date */
export function goodNews(topics: Array<{ id: TopicId; share: number }>, max = 3): Array<UpcomingEvent & { because: TopicId }> {
  const out: Array<UpcomingEvent & { because: TopicId }> = [];
  for (const t of topics) {
    if (t.share < 0.05) continue;
    const mine = EVENTS.filter((e) => e.topics.includes(t.id) && !out.some((o) => o.title === e.title))
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(0, 2);
    for (const e of mine) if (out.length < max) out.push({ ...e, because: t.id });
    if (out.length >= max) break;
  }
  return out;
}
