// Builds fake Instagram exports in Instagram's real file shapes, from a persona description.
// Used by the tests and by `npm run fake` (which writes a zip you can drop into the app).
// Deterministic: the same persona always gives the same export.

export interface Persona {
  id: string;
  about: string;
  username: string;
  fullName: string;
  bio?: string;
  /** first and last year covered */
  years: [number, number];
  likesPerDay: number;
  savesPerDay: number;
  /** number of different creators the likes and saves go to */
  creators: number;
  /** share of likes going to the top 5 creators (0..1) */
  topCreatorShare?: number;
  topics: string[];
  /** saved folders: names, and the share of saves sorted into them */
  folders?: { names: string[]; sortedShare: number };
  chats: number;
  groupChats: number;
  messagesPerDay: number;
  /** share of messages the owner sends */
  sentShare: number;
  /** hour of day most activity happens around (0..23) */
  peakHour: number;
  postsPerMonth: number;
  storiesPerWeek: number;
  reelsPerMonth: number;
  commentsPerWeek: number;
  searches: number;
  songs: number;
  followers: number;
  following: number;
  adInterests: string[];
  hinglish?: boolean;
  /** use Instagram's newer label_values shape for likes */
  newLikeShape?: boolean;
  /** interests that take over in later years (new creators lean towards these) */
  laterTopics?: string[];
  /** how many times busier the last year is than earlier ones (default 1) */
  lastYearBoost?: number;
  /** share of days with any activity (default: nearly every day) */
  activeShare?: number;
  /** how uneven the months are: 0 = even, 1 = some months much busier than others */
  bursty?: number;
}

export interface FakeExport {
  files: Map<string, string>;
  expected: {
    likes: number;
    saves: number;
    collections: number;
    sortedSaves: number;
    comments: number;
    posts: number;
    stories: number;
    reels: number;
    chats: number;
    messages: number;
    followers: number;
    following: number;
    searches: number;
    savedSongs: number;
  };
}

// ---------- randomness ----------
function rng(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Instagram stores UTF-8 bytes as if each were a character. Reproduce that. */
export const garble = (s: string) => Array.from(new TextEncoder().encode(s), (b) => String.fromCharCode(b)).join('');

const IST = 5.5 * 3600e3;

export function buildExport(p: Persona): FakeExport {
  const r = rng(p.id);
  const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)];
  const int = (n: number) => Math.max(0, Math.round(n));
  const start = Date.UTC(p.years[0], 0, 1);
  const end = Date.UTC(p.years[1], 11, 20);
  const days = (end - start) / 864e5;

  // which days this person is active on: a share of days, weighted towards busier months
  const monthWeight = Array.from({ length: 12 }, () => 1 - (p.bursty ?? 0) * r());
  const activeDays: number[] = [];
  for (let d = Math.floor(start / 864e5); d < end / 864e5; d++) {
    if (r() < (p.activeShare ?? 0.97) * monthWeight[new Date(d * 864e5).getUTCMonth()]) activeDays.push(d);
  }
  if (!activeDays.length) activeDays.push(Math.floor(start / 864e5));
  if (p.lastYearBoost && p.lastYearBoost !== 1) {
    const lastStart = Date.UTC(p.years[1], 0, 1) / 864e5;
    const extra: number[] = [];
    for (const d of activeDays) if (d >= lastStart) for (let k = 1; k < p.lastYearBoost; k++) extra.push(d);
    activeDays.push(...extra);
  }

  /** a moment in the range, on an active day, its hour (India time) clustered around the persona's peak hour */
  const when = (from = start, to = end) => {
    let day = activeDays[Math.floor(r() * activeDays.length)];
    if (day * 864e5 < from - 864e5 || day * 864e5 > to) day = Math.floor(from / 864e5 + r() * ((to - from) / 864e5));
    const spread = (r() + r() + r() - 1.5) * 8; // roughly bell-shaped, ±12 h
    const hour = (((p.peakHour + spread) % 24) + 24) % 24;
    return day * 864e5 + hour * 3600e3 - IST;
  };
  const sec = (t: number) => Math.floor(t / 1000);
  const text = (s: string) => garble(s);

  const creators = Array.from({ length: p.creators }, (_, i) => `${pick(p.laterTopics && i > p.creators * 0.55 ? p.laterTopics : p.topics).replace(/\W/g, '')}_${i}`);
  const top = creators.slice(0, 5);
  // new creators keep appearing over time, as in real feeds: by a given date only some are known
  const creatorAt = (t: number) => {
    if (r() < (p.topCreatorShare ?? 0)) return pick(top);
    const known = Math.max(5, Math.ceil(creators.length * (0.3 + 0.7 * Math.min(1, Math.max(0, (t - start) / (end - start))))));
    // with laterTopics, people follow their newest finds more (draws stay the same in number)
    const x = r();
    return creators[p.laterTopics ? known - 1 - Math.floor(x * x * x * known) : Math.floor(x * known)];
  };
  const creator = () => creatorAt(end);
  const files = new Map<string, string>();
  const put = (path: string, v: unknown) => files.set(`your_instagram_activity/${path}`, JSON.stringify(v));
  const putRoot = (path: string, v: unknown) => files.set(path, JSON.stringify(v));

  // profile
  putRoot('personal_information/personal_information/personal_information.json', {
    profile_user: [{ string_map_data: { Username: { value: p.username }, Name: { value: text(p.fullName) }, Bio: { value: text(p.bio || '') } } }],
  });

  // likes
  const nLikes = int(p.likesPerDay * days);
  const likes = Array.from({ length: nLikes }, (_, i) => {
    const ms = when();
    const who = creatorAt(ms);
    const t = sec(ms);
    const href = `https://www.instagram.com/p/L${p.id}${i}/`;
    if (!p.newLikeShape) return { title: who, string_list_data: [{ href, value: '👍', timestamp: t }] };
    return {
      timestamp: t,
      media: [],
      label_values: [
        { label: 'URL', value: href, href },
        { title: 'Owner', dict: [{ dict: [{ label: 'Username', value: who }] }] },
        { title: 'Hashtags', dict: [{ dict: [{ label: 'Hashtag', value: `#${pick(p.topics)}` }] }] },
      ],
    };
  });
  for (let i = 0; i * 4000 < likes.length; i++) {
    const part = likes.slice(i * 4000, (i + 1) * 4000);
    put(`likes/liked_posts${likes.length > 4000 ? `_${i + 1}` : ''}.json`, p.newLikeShape ? part : { likes_media_likes: part });
  }

  // saves and folders
  const nSaves = int(p.savesPerDay * days);
  const saves = Array.from({ length: nSaves }, (_, i) => {
    const ms = when();
    return { who: creatorAt(ms), t: sec(ms), href: `https://www.instagram.com/p/S${p.id}${i}/` };
  });
  if (nSaves) put('saved/saved_posts.json', { saved_saved_media: saves.map((s) => ({ title: s.who, string_map_data: { 'Saved on': { href: s.href, timestamp: s.t } } })) });
  let sortedSaves = 0;
  if (p.folders?.names.length && nSaves) {
    const rows: unknown[] = [];
    const sorted = saves.filter(() => r() < p.folders!.sortedShare);
    sortedSaves = sorted.length;
    const byFolder = new Map<string, typeof saves>();
    for (const s of sorted) {
      const name = pick(p.folders.names);
      byFolder.set(name, [...(byFolder.get(name) || []), s]);
    }
    for (const name of p.folders.names) {
      const items = byFolder.get(name) || [];
      rows.push({
        title: 'Collection',
        string_map_data: { Name: { value: text(name) }, 'Creation Time': { timestamp: sec(start) }, 'Update Time': { timestamp: items.at(-1)?.t || sec(start) } },
      });
      for (const s of items) rows.push({ string_map_data: { Name: { href: s.href, value: s.who }, 'Added Time': { timestamp: s.t + 60 } } });
    }
    put('saved/saved_collections.json', { saved_saved_collections: rows });
  }

  // comments
  const nComments = int((p.commentsPerWeek * days) / 7);
  const commentLines = p.hinglish ? ['kya baat hai 🔥', 'bhai mast 😂', 'ekdum sahi', 'वाह क्या बात है'] : ['love this 😍', 'so good', 'need this', 'haha 😂'];
  if (nComments) {
    put(
      'comments/post_comments_1.json',
      Array.from({ length: nComments }, () => ({
        string_map_data: { Comment: { value: text(pick(commentLines)) }, 'Media Owner': { value: creator() }, Time: { timestamp: sec(when()) } },
      })),
    );
  }

  // own posts, stories, reels
  const nPosts = int((p.postsPerMonth * days) / 30.4);
  if (nPosts) {
    put(
      'media/posts_1.json',
      Array.from({ length: nPosts }, (_, i) => {
        const t = sec(when());
        const caption = text(`${pick(['Golden hour', 'Weekend', 'New drop', 'Memories'])} #${pick(p.topics)}`);
        return { media: [{ uri: `media/posts/${i}.jpg`, creation_timestamp: t, title: caption }], title: caption, creation_timestamp: t };
      }),
    );
  }
  const nStories = int((p.storiesPerWeek * days) / 7);
  if (nStories) put('media/stories.json', { ig_stories: Array.from({ length: nStories }, (_, i) => ({ uri: `media/stories/${i}.jpg`, creation_timestamp: sec(when()), title: '' })) });
  const nReels = int((p.reelsPerMonth * days) / 30.4);
  if (nReels) put('media/reels.json', { ig_reels_media: Array.from({ length: nReels }, (_, i) => ({ media: [{ uri: `media/reels/${i}.mp4`, creation_timestamp: sec(when()), title: text('reel time 🎬') }] })) });

  // followers and following
  const people = (n: number, prefix: string) =>
    Array.from({ length: n }, (_, i) => ({ title: '', string_list_data: [{ href: `https://www.instagram.com/${prefix}${i}`, value: `${prefix}${i}`, timestamp: sec(when()) }] }));
  if (p.followers) putRoot('connections/followers_and_following/followers_1.json', people(p.followers, 'fan_'));
  if (p.following) putRoot('connections/followers_and_following/following.json', { relationships_following: people(p.following, 'acct_') });

  // searches, music, interests, topics
  if (p.searches) {
    putRoot('logged_information/recent_searches/word_or_phrase_searches.json', {
      searches_keyword: Array.from({ length: p.searches }, () => ({ string_map_data: { Search: { value: pick(p.topics), timestamp: sec(when(end - 90 * 864e5)) } } })),
    });
  }
  if (p.songs) {
    put('saved/saved_music.json', Array.from({ length: p.songs }, (_, i) => ({ timestamp: sec(when()), media: [], label_values: [{ label: 'Title', value: `Song ${i + 1}` }, { label: 'Artist', value: `Artist ${(i % 7) + 1}` }] })));
  }
  if (p.adInterests.length) putRoot('ads_information/instagram_ads_and_businesses/ads_interests.json', { inferred_data_ig_interest: p.adInterests.map((v) => ({ string_map_data: { Interest: { value: v } } })) });
  putRoot('preferences/your_topics/your_topics.json', { topics_your_topics: p.topics.map((v) => ({ string_map_data: { Name: { value: v } } })) });

  // short-retention logs: only the last few weeks, as Instagram keeps them
  const recent = end - 28 * 864e5;
  put('ads_and_content/posts_viewed.json', { impressions_history_posts_seen: Array.from({ length: int(p.likesPerDay * 28 * 6) }, () => ({ string_map_data: { Author: { value: creator() }, Time: { timestamp: sec(when(recent)) } } })) });

  // messages
  let messages = 0;
  const friendNames = ['Aarav', 'Diya', 'Kabir', 'Meera', 'Rohan', 'Ananya', 'Vihaan', 'Isha', 'Arjun', 'Sara', 'Neel', 'Tara'];
  const lines = p.hinglish
    ? ['kal milte hai', 'haan bhai 😂', 'kya scene hai aaj', 'chal theek hai', 'अरे यार', 'ok done 👍']
    : ['see you tomorrow', 'haha yes 😂', 'what are you up to', 'ok sounds good', 'omg', 'done 👍'];
  const totalChats = p.chats + p.groupChats;
  const perChat = (p.messagesPerDay * days) / Math.max(1, totalChats);
  for (let c = 0; c < totalChats; c++) {
    const group = c >= p.chats;
    const others = group ? [pick(friendNames), pick(friendNames), pick(friendNames)] : [friendNames[c % friendNames.length] + (c >= friendNames.length ? ` ${c}` : '')];
    const participants = [...new Set(others)].map((n) => ({ name: text(n) }));
    participants.push({ name: text(p.fullName) });
    // the first chats are the busiest, as in real inboxes
    const n = int(perChat * (2.2 / (1 + c * 0.5)));
    if (!n) continue;
    const msgs = Array.from({ length: n }, () => {
      const mine = r() < p.sentShare;
      const m: Record<string, unknown> = {
        sender_name: mine ? text(p.fullName) : participants[Math.floor(r() * (participants.length - 1))].name,
        timestamp_ms: when(),
        content: text(pick(lines)),
      };
      if (r() < 0.08) {
        m.content = '';
        {
          // same order of random draws as before, so other personas don't change
          const link = `https://www.instagram.com/reel/R${c}${Math.floor(r() * 1e6)}/`;
          const tp = pick(p.topics);
          const owner = creator();
          // with laterTopics, a reel's caption matches its creator's topic, so interests can shift over the years
          m.share = { link, share_text: text(`best ${p.laterTopics ? owner.split('_')[0] : tp} ever`), original_content_owner: owner };
        }
      }
      return m;
    }).sort((a, b) => (b.timestamp_ms as number) - (a.timestamp_ms as number));
    messages += msgs.length;
    const id = `${others[0].toLowerCase().replace(/\W/g, '')}_${1000 + c}`;
    for (let part = 0; part * 10000 < msgs.length; part++) {
      put(`messages/inbox/${id}/message_${part + 1}.json`, {
        participants,
        messages: msgs.slice(part * 10000, (part + 1) * 10000),
        title: group ? text(`Squad ${c}`) : participants[0].name,
        is_still_participant: true,
      });
    }
  }
  const chats = new Set([...files.keys()].filter((k) => k.includes('/inbox/')).map((k) => k.split('/').at(-2))).size;

  // added later; generated last so the other data of each persona stays the same
  {
    // real viewing comes in sittings: a few sessions a day, a reel every 15 to 40 seconds
    const watched: unknown[] = [];
    const from = Math.floor((end - 28 * 864e5) / 864e5);
    const busy = Math.min(1, 0.3 + p.likesPerDay / 30);
    for (let day = from; day < end / 864e5; day++) {
      const sessions = Math.floor(r() * 3 * busy + (r() < busy ? 1 : 0));
      for (let s = 0; s < sessions; s++) {
        let t = day * 864e5 + (((p.peakHour + (r() - 0.5) * 8) % 24 + 24) % 24) * 3600e3 - IST;
        const stop = t + (5 + r() * 35 * busy) * 60e3;
        while (t < stop) {
          watched.push({ string_map_data: { Author: { value: creator() }, Time: { timestamp: sec(t) } } });
          t += (15 + r() * 25) * 1000;
        }
      }
    }
    put('ads_and_content/videos_watched.json', { impressions_history_videos_watched: watched });
  }
  return {
    files,
    expected: {
      likes: nLikes,
      saves: nSaves,
      collections: p.folders?.names.length && nSaves ? p.folders.names.length : 0,
      sortedSaves,
      comments: nComments,
      posts: nPosts,
      stories: nStories,
      reels: nReels,
      chats,
      messages,
      followers: p.followers,
      following: p.following,
      searches: p.searches,
      savedSongs: p.songs,
    },
  };
}
