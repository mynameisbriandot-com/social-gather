import type { ExportData, IngestReport } from './types';

/** A small summary of what was read: counts per kind and the years covered. No records leave the worker. */
export function reportOf(d: ExportData, msTaken: number): IngestReport {
  const messages = d.threads.reduce((a, t) => a + t.messages.length, 0);
  const counts: Record<string, number> = {
    likes: d.likes.length,
    saves: d.saves.length,
    collections: d.collections.length,
    comments: d.comments.length,
    posts: d.posts.length,
    stories: d.stories.length,
    reels: d.reels.length,
    chats: d.threads.length,
    messages,
    followers: d.followers.length,
    following: d.following.length,
    searches: d.searches.length,
    savedSongs: d.savedMusic.length,
    adInterests: d.adInterests.length,
    yourTopics: d.yourTopics.length,
  };
  // activity per year, from logs that cover the whole range (not the few-weeks logs)
  const byYear = new Map<number, number>();
  let from = Infinity;
  let to = 0;
  const add = (t: number) => {
    if (!t) return;
    const y = new Date(t).getFullYear(); // the visitor's own time zone
    byYear.set(y, (byYear.get(y) || 0) + 1);
    if (t < from) from = t;
    if (t > to) to = t;
  };
  for (const list of [d.likes, d.saves, d.comments, d.posts, d.stories, d.reels]) for (const x of list) add(x.t);
  for (const th of d.threads) for (const m of th.messages) add(m.t);
  const years = [...byYear].sort((a, b) => b[0] - a[0]).map(([year, n]) => ({ year, n }));
  return { meta: d.meta, counts, years, range: to ? { from, to } : null, ms: Math.round(msTaken) };
}
