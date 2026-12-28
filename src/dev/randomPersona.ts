import type { Persona } from './fakeExport';

const TOPIC_POOL = ['travel', 'food', 'memes', 'cars', 'cricket', 'fitness', 'fashion', 'music', 'tech', 'gaming', 'photography', 'studytips', 'space', 'anime', 'movies', 'finance'];
const FOLDERS = ['Recipes', 'Travel', 'Outfits', 'Study', 'Cars', 'Workout', 'Memes', 'Later', 'Ideas', 'Music'];

/** A random but plausible person, for checking that archetypes spread sensibly across many people. */
export function randomPersona(i: number): Persona {
  let a = (i + 1) * 2654435761;
  const r = () => ((a = (a * 1103515245 + 12345) >>> 0) / 4294967296);
  const between = (lo: number, hi: number) => lo * Math.pow(hi / lo, r()); // spread on a log scale
  const pickN = <T,>(xs: T[], n: number) => [...xs].sort(() => r() - 0.5).slice(0, n);
  const topics = pickN(TOPIC_POOL, 1 + Math.floor(r() * 6));
  const foldersOn = r() < 0.4;
  return {
    id: `random_${i}`, about: 'random', username: `random.${i}`, fullName: `Random ${i}`,
    years: [2025, 2026],
    likesPerDay: between(0.5, 60),
    savesPerDay: between(0.05, 8),
    creators: Math.round(between(8, 3000)),
    topCreatorShare: r() * 0.8,
    topics,
    folders: foldersOn ? { names: pickN(FOLDERS, 1 + Math.floor(r() * 8)), sortedShare: r() } : undefined,
    chats: Math.floor(between(1, 40)),
    groupChats: Math.floor(r() * 10),
    messagesPerDay: r() < 0.15 ? 0 : between(1, 200),
    sentShare: 0.25 + r() * 0.5,
    peakHour: Math.floor(r() * 24),
    postsPerMonth: r() < 0.3 ? 0 : between(0.1, 15),
    storiesPerWeek: r() < 0.3 ? 0 : between(0.1, 25),
    reelsPerMonth: r() < 0.5 ? 0 : between(0.1, 8),
    commentsPerWeek: r() < 0.3 ? 0 : between(0.1, 30),
    searches: Math.floor(between(1, 200)),
    songs: Math.floor(r() * 20),
    followers: Math.floor(between(20, 3000)),
    following: Math.floor(between(20, 2000)),
    adInterests: [],
    activeShare: 0.25 + r() * 0.75,
    bursty: r() * 0.9,
  };
}
