// Reads an Instagram data export (JSON format) into clean records. Nothing is counted or judged here:
// that is the engine's job. Runs in a Web Worker in the browser, and in Node for tests.
//
// Exports differ by account age, region, settings and the month Instagram made them. So files are found by
// name wherever they sit, each reader tolerates every record shape we know, and anything missing becomes an
// empty list instead of an error.
//
// Adapted from afterscroll's src/ingest/extract.js (MIT, see THIRD_PARTY_NOTICES.md). Added here: saved
// collections, your topics, profile changes, reels, more search files, and a typed record format.

import { clean, fix, tagsIn } from './text';
import type { Source } from './source';
import {
  IngestError,
  type Collection,
  type ExportData,
  type Message,
  type Progress,
  type Search,
  type Seen,
  type Thread,
} from './types';

type Json = any; // export files are untyped; every access below is defensive

// Threads (the app) ships files with the same names; requests, broadcast channels and old insights aren't "your" activity
const NOT_HERE = /(^|\/)(threads|message_requests|broadcast|past_instagram_insights)\//;
const F = (...names: string[]) => names.map((n) => new RegExp(`(^|/)${n}$`));
const FILES = {
  profile: F('personal_information/personal_information\\.json', 'personal_information\\.json'),
  signup: F('signup_(details|information)\\.json'),
  profileChanges: F('profile_changes\\.json'),
  followers: F('followers_\\d+\\.json', 'followers\\.json'),
  following: F('following\\.json'),
  unfollowed: F('recently_unfollowed_(profiles|accounts)\\.json'),
  closeFriends: F('close_friends\\.json'),
  likes: F('liked_posts(_\\d+)?\\.json'),
  likedComments: F('liked_comments\\.json'),
  saves: F('saved_posts\\.json'),
  collections: F('saved_collections\\.json'),
  savedMusic: F('saved_music\\.json'),
  videosWatched: F('videos_watched\\.json'),
  postsViewed: F('posts_viewed(_\\d+)?\\.json'),
  adsViewed: F('ads_viewed\\.json'),
  storiesViewed: F('stories_viewed\\.json'),
  storyLikes: F('story_likes\\.json'),
  polls: F('polls\\.json'),
  comments: F('(post_comments(_\\d+)?|reels_comments|comments)\\.json'),
  stories: F('media/stories\\.json', 'stories\\.json'),
  posts: F('media/posts(_\\d+)?\\.json', 'posts_\\d+\\.json'),
  reels: F('media/reels\\.json', 'reels\\.json'),
  adInterests: F('other_categories_used_to_reach_you\\.json', 'ads_interests\\.json'),
  yourTopics: F('your_topics\\.json', 'recommended_topics\\.json'),
} satisfies Record<string, RegExp[]>;
type FileKey = keyof typeof FILES;

/** when the account was made: the sign-up file, or "Date Joined" in the profile. Only a plausible time counts. */
function joinedOf(signup: Json, profileUser: Json): number {
  const reg = signup?.account_history_registration_info?.[0]?.string_map_data;
  const s = Number(reg?.Time?.timestamp || profileUser?.string_map_data?.['Date Joined']?.timestamp || 0);
  return s > 1286000000 && s * 1000 < Date.now() ? s * 1000 : 0; // Instagram opened in October 2010
}

const SEARCH_FILES: Array<[RegExp, Search['kind']]> = [
  [/(^|\/)(word_or_phrase_searches|keyword_searches)\.json$/, 'keyword'],
  [/(^|\/)(account_searches|profile_searches)\.json$/, 'account'],
  [/(^|\/)(tag_searches|hashtag_searches)\.json$/, 'tag'],
  [/(^|\/)recent_searches\.json$/, 'unknown'],
];
const MESSAGE_FILE = /(^|\/)inbox\/[^/]+\/message_\d+\.json$/;

// ---------- shape helpers ----------
const ms = (t: number) => (t > 1e11 ? t : t * 1000);

function asList(j: Json): Json[] {
  if (Array.isArray(j)) return j;
  if (j && typeof j === 'object') {
    if ('timestamp' in j || 'string_map_data' in j) return [j]; // a file holding one record
    const arr = Object.values(j).find(Array.isArray);
    if (arr) return arr as Json[];
  }
  return [];
}

function tsOf(x: Json): number {
  if (!x || typeof x !== 'object') return 0;
  for (const k of ['timestamp', 'creation_timestamp', 'timestamp_ms']) if (typeof x[k] === 'number' && x[k] > 0) return ms(x[k]);
  const sl = x.string_list_data?.[0]?.timestamp;
  if (sl) return ms(sl);
  if (x.string_map_data) for (const v of Object.values<Json>(x.string_map_data)) if (v?.timestamp) return ms(v.timestamp);
  const m = x.media?.[0]?.creation_timestamp;
  return m ? ms(m) : 0;
}
const lv = (x: Json, label: string) => {
  for (const it of x?.label_values || []) if (it.label === label) return fix(it.value ?? '');
  return '';
};
const smd = (x: Json, key: string) => fix(x?.string_map_data?.[key]?.value ?? '');

function hrefOf(x: Json): string {
  const u = lv(x, 'URL') || x?.string_list_data?.[0]?.href || x?.href;
  if (u) return u;
  for (const v of Object.values<Json>(x?.string_map_data || {})) if (v?.href) return v.href;
  return '';
}

const USER_RE = /^[A-Za-z0-9._]{1,30}$/;
const RESERVED = new Set(['p', 'reel', 'reels', 'stories', 'tv', 'explore', 'accounts', 'direct', 'music', 'audio']);
function owner(x: Json): string | null {
  for (const it of x?.label_values || []) {
    if (it.title !== 'Owner') continue;
    for (const d of it.dict || []) for (const y of d.dict || []) if (y.label === 'Username' && y.value) return fix(y.value);
  }
  for (const k of ['Author', 'Media Owner', 'Owner', 'Username']) {
    const v = smd(x, k);
    if (v && USER_RE.test(v)) return v;
  }
  if (typeof x?.title === 'string' && USER_RE.test(x.title)) return x.title;
  const m = /instagram\.com\/(?:_u\/|stories\/)?([A-Za-z0-9._]{1,30})(?:[/?#]|$)/.exec(hrefOf(x));
  return m && !RESERVED.has(m[1].toLowerCase()) ? m[1] : null;
}

function tagsOf(x: Json): string[] {
  const out = new Set<string>();
  for (const it of x?.label_values || []) {
    if (it.title !== 'Hashtags') continue;
    for (const d of it.dict || []) for (const y of d?.dict || [d]) {
      const v = fix(y?.value || '');
      if (v) out.add(v.replace(/^#/, '').toLowerCase());
    }
  }
  for (const t of tagsIn(lv(x, 'Caption'))) out.add(t);
  return [...out];
}

/** a person in a followers/following-style list */
function personOf(x: Json) {
  const s = x?.string_list_data?.[0];
  const handle = fix(s?.value || '') || (typeof x?.title === 'string' ? fix(x.title) : '') || owner(x) || '';
  return handle ? { t: tsOf(x), handle } : null;
}

/** flat string values in a snapshot file (ad interests, your topics) */
function vecValues(j: Json): string[] {
  if (!j) return [];
  if (j.label_values) return j.label_values.flatMap((x: Json) => (x.vec || []).map((v: Json) => fix(v.value))).filter(Boolean);
  return asList(j)
    .map((x) => fix(Object.values<Json>(x?.string_map_data || {})[0]?.value || x?.value || ''))
    .filter(Boolean);
}

const seen = (x: Json): Seen => ({ t: tsOf(x), owner: owner(x) });

/**
 * Saved collections. Known layout: a flat list where a "Collection" record (Name, Creation Time, Update Time)
 * is followed by its items (Name = the post's owner with its link, Added Time). Read loosely, because
 * we haven't confirmed it on a real export yet: anything that names a collection starts one,
 * anything with a link or owner after it is an item.
 */
/** key names of the first few records, e.g. "title,string_map_data{Name,Creation Time}". No values. */
function shapeOf(files: number, list: Json[]) {
  const keys = (x: Json): string =>
    x && typeof x === 'object' && !Array.isArray(x)
      ? Object.keys(x).slice(0, 8).map((k) => (k === 'string_map_data' || k === 'label_values' ? `${k}{${(k === 'label_values' ? (x[k] || []).map((l: Json) => l?.label) : Object.keys(x[k] || {})).slice(0, 6).join(',')}}` : k)).join(',')
      : typeof x;
  return { files, records: list.length, shape: [...new Set(list.slice(0, 6).map(keys))].join(' | ').slice(0, 300) };
}

function collectionsOf(list: Json[]): Collection[] {
  const out: Collection[] = [];
  let cur: Collection | null = null;
  for (const x of list) {
    const m = x?.string_map_data || {};
    const hasLink = !!(m.Name?.href || hrefOf(x));
    const isHeader =
      x?.title === 'Collection' || 'Creation Time' in m || 'Update Time' in m ||
      !!lv(x, 'Collection name') || !!lv(x, 'Collection Name') ||
      // a name with no link and no "added" time can only be a collection
      (!hasLink && !('Added Time' in m) && !!(m.Name?.value || lv(x, 'Name')));
    if (isHeader) {
      cur = {
        name: clean(m.Name?.value || lv(x, 'Name') || lv(x, 'Collection name') || lv(x, 'Collection Name') || x?.title_name || 'Untitled'),
        created: m['Creation Time']?.timestamp ? ms(m['Creation Time'].timestamp) : tsOf(x),
        updated: m['Update Time']?.timestamp ? ms(m['Update Time'].timestamp) : 0,
        items: [],
      };
      out.push(cur);
      continue;
    }
    // items before any collection name: keep them in an unnamed one rather than dropping them
    if (!cur) { cur = { name: 'Untitled', created: 0, updated: 0, items: [] }; out.push(cur); }
    const href = m.Name?.href || hrefOf(x);
    const who = fix(m.Name?.value || '') || owner(x);
    const t = m['Added Time']?.timestamp ? ms(m['Added Time'].timestamp) : tsOf(x);
    if (href || who) cur.items.push({ t, owner: who && USER_RE.test(who) ? who : owner(x), href });
  }
  return out;
}

const tick = () => new Promise((r) => setTimeout(r, 0));

// ---------- read ----------
export async function readExport(src: Source, progress: (p: Progress) => void = () => {}): Promise<ExportData> {
  const json = src.paths.filter((p) => p.endsWith('.json'));
  if (!json.length) {
    if (src.paths.some((p) => p.endsWith('.html'))) {
      throw new IngestError('html', 'This export is in HTML format. Please export again and choose JSON as the format.');
    }
    if (src.paths.some((p) => /\.(jpe?g|png|webp|heic|mp4|m4a|srt)$/i.test(p))) {
      throw new IngestError('media_only', 'This part of the export only has photos and videos. Add the other parts too.');
    }
    throw new IngestError('empty', 'No Instagram data found in this file.');
  }
  const known =
    (Object.values(FILES) as RegExp[][]).some((pats) => src.find(pats, NOT_HERE).length) || json.some((p) => MESSAGE_FILE.test(p));
  if (!known) throw new IngestError('unknown', "This doesn't look like an Instagram export.");

  const keys = Object.keys(FILES) as FileKey[];
  const raw = {} as Record<FileKey, Json[]>;
  const found = new Set<string>();
  let k = 0;
  for (const key of keys) {
    progress({ step: 'files', done: k++, total: keys.length });
    const items: Json[] = [];
    for (const p of src.find(FILES[key], NOT_HERE)) {
      const j = await src.json(p);
      // snapshot files are kept whole; lists are flattened with a loop (spreading 300k records overflows the stack)
      if (key === 'profile' || key === 'signup' || key === 'adInterests' || key === 'yourTopics') items.push(j);
      else for (const x of asList(j)) items.push(x);
    }
    raw[key] = items;
    if (items.length) found.add(key);
    await tick();
  }

  // searches come from several files whose kind we know from the name
  const searches: Search[] = [];
  for (const [re, kind] of SEARCH_FILES) {
    for (const p of src.paths.filter((x) => re.test(x) && !NOT_HERE.test(x))) {
      for (const x of asList(await src.json(p))) {
        const text = smd(x, 'Search') || fix(x?.string_list_data?.[0]?.value || x?.value || '');
        if (text) searches.push({ t: tsOf(x), text, kind });
      }
    }
  }
  if (searches.length) found.add('searches');

  // messages: one folder per conversation, split into message_1.json, message_2.json…
  const byThread = new Map<string, string[]>();
  for (const p of json) {
    if (!MESSAGE_FILE.test(p) || NOT_HERE.test(p)) continue;
    const dir = p.slice(0, p.lastIndexOf('/'));
    if (!byThread.has(dir)) byThread.set(dir, []);
    byThread.get(dir)!.push(p);
  }
  const threads: Thread[] = [];
  let n = 0;
  for (const [dir, files] of byThread) {
    if (n % 8 === 0) {
      progress({ step: 'messages', done: n, total: byThread.size });
      await tick();
    }
    n++;
    const th: Thread = { id: dir.slice(dir.lastIndexOf('/') + 1), title: '', participants: [], group: false, messages: [] };
    for (const p of files.sort()) {
      const d: Json = await src.json(p);
      if (!d) continue;
      th.title = clean(d.title) || th.title;
      if (d.participants?.length) th.participants = d.participants.map((x: Json) => clean(x.name));
      for (const m of d.messages || []) {
        const link: string = m.share?.link || '';
        const msg: Message = {
          t: ms(m.timestamp_ms || m.timestamp || 0),
          sender: clean(m.sender_name),
          text: fix(m.content || ''),
          share: m.share
            ? { href: link, owner: fix(m.share.original_content_owner || ''), caption: fix(m.share.share_text || ''), reel: link.includes('/reel') }
            : null,
          photo: !!m.photos?.length,
          video: !!m.videos?.length,
          audio: !!m.audio_files?.length,
          reactions: (m.reactions || []).map((x: Json) => ({ actor: clean(x.actor), emoji: fix(x.reaction || '') })),
        };
        th.messages.push(msg);
      }
    }
    th.group = th.participants.length > 2;
    th.messages.sort((a, b) => a.t - b.t);
    if (th.messages.length) threads.push(th);
  }
  if (threads.length) found.add('messages');
  progress({ step: 'messages', done: byThread.size, total: byThread.size });

  // who "you" are: the profile name if it shows up in chats, otherwise whoever is in the most chats
  const pu = raw.profile[0]?.profile_user?.[0];
  const username =
    fix(pu?.string_map_data?.Username?.value || '') || (/instagram-([^/]+?)-\d{4}-\d{2}-\d{2}/.exec(src.root || src.names[0] || '')?.[1] ?? '');
  const fullName = clean(pu?.string_map_data?.Name?.value);
  const inChats = new Map<string, number>();
  for (const th of threads) for (const p of new Set(th.participants)) inChats.set(p, (inChats.get(p) || 0) + 1);
  const most = [...inChats].sort((a, b) => b[1] - a[1])[0];
  const pick = [fullName, username].find((x) => x && (inChats.get(x) || 0) >= (most?.[1] || 0) * 0.5);
  const me = pick || most?.[0] || fullName || username;

  const posts = raw.posts.map((x) => {
    const media: Json[] = x.media || [x];
    const caption = fix(x.title || media[0]?.title || '');
    const ex = media[0]?.media_metadata?.photo_metadata?.exif_data?.find((e: Json) => typeof e?.latitude === 'number');
    return { t: tsOf(x), caption, media: media.length, tags: tagsIn(caption), geo: ex ? { lat: ex.latitude, lon: ex.longitude } : null };
  });

  const data: ExportData = {
    meta: { username, fullName, me, bio: fix(pu?.string_map_data?.Bio?.value || ''), exportedAt: 0, joined: joinedOf(raw.signup[0], pu), format: 'json', skipped: src.skipped, found: [], collectionsShape: shapeOf(src.find(FILES.collections, NOT_HERE).length, raw.collections) },
    likes: raw.likes.map((x) => ({ t: tsOf(x), owner: owner(x), href: hrefOf(x), tags: tagsOf(x), caption: lv(x, 'Caption') })),
    likedComments: raw.likedComments.map(seen),
    saves: raw.saves.map((x) => ({ t: tsOf(x), owner: owner(x), href: hrefOf(x), tags: tagsOf(x) })),
    collections: collectionsOf(raw.collections),
    comments: raw.comments.map((x) => ({ t: tsOf(x), text: smd(x, 'Comment') || fix(x?.string_list_data?.[0]?.value || ''), owner: owner(x) })),
    posts,
    stories: raw.stories.map((x) => ({ t: tsOf(x) })),
    reels: raw.reels.map((x) => ({ t: tsOf(x), caption: fix(x.title || x.media?.[0]?.title || '') })),
    followers: raw.followers.map(personOf).filter((x) => x !== null),
    following: raw.following.map(personOf).filter((x) => x !== null),
    unfollowed: raw.unfollowed.map(personOf).filter((x) => x !== null),
    closeFriends: raw.closeFriends.map(personOf).filter((x) => x !== null),
    searches,
    savedMusic: raw.savedMusic.map((x) => ({
      t: tsOf(x),
      title: lv(x, 'Title') || smd(x, 'Title') || smd(x, 'Song') || fix(x.title || ''),
      artist: lv(x, 'Artist') || smd(x, 'Artist'),
    })),
    storyLikes: raw.storyLikes.map(seen),
    polls: raw.polls.map(seen),
    adInterests: raw.adInterests.flatMap(vecValues),
    yourTopics: raw.yourTopics.flatMap(vecValues),
    profileChanges: raw.profileChanges.map((x) => ({
      t: tsOf(x),
      field: smd(x, 'Changed'),
      from: smd(x, 'Previous Value'),
      to: smd(x, 'New Value'),
    })),
    short: {
      postsViewed: raw.postsViewed.map(seen),
      videosWatched: raw.videosWatched.map(seen),
      adsViewed: raw.adsViewed.map(seen),
      storiesViewed: raw.storiesViewed.map(seen),
    },
    threads,
  };

  // when the export was made: from the folder or file name, else the newest thing in it
  // (the last date in the name, since some names carry a date range)
  const named = [...`${src.root} ${src.names.join(' ')}`.matchAll(/(\d{4})-(\d{2})-(\d{2})/g)].at(-1);
  data.meta.exportedAt = named ? Date.UTC(+named[1], +named[2] - 1, +named[3], 12) : latest(data) + 864e5;
  data.meta.found = [...found].filter((f) => f !== 'profile' && f !== 'signup').sort();
  progress({ step: 'done', done: 1, total: 1 });
  return data;
}

/** the newest timestamp in the export, from logs that cover the whole range */
function latest(d: ExportData): number {
  let max = 0;
  for (const list of [d.likes, d.saves, d.stories, d.comments, d.posts]) for (const x of list) if (x.t > max) max = x.t;
  for (const th of d.threads) for (const m of th.messages) if (m.t > max) max = m.t;
  return max || Date.now();
}
