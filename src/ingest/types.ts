// The clean record format every later part (measurement, personality, story) reads.
// All times are epoch milliseconds (UTC). Text is already repaired (see text.ts).
// Nothing here ever leaves the device.

export interface Like { t: number; owner: string | null; href: string; tags: string[]; caption: string }
export interface Save { t: number; owner: string | null; href: string; tags: string[] }
export interface CollectionItem { t: number; owner: string | null; href: string }
export interface Collection { name: string; created: number; updated: number; items: CollectionItem[] }
export interface Comment { t: number; text: string; owner: string | null }
export interface Post { t: number; caption: string; media: number; tags: string[]; geo: { lat: number; lon: number } | null }
export interface Story { t: number }
export interface Reel { t: number; caption: string }
export interface Person { t: number; handle: string }
export interface Search { t: number; text: string; kind: 'keyword' | 'account' | 'tag' | 'unknown' }
export interface Song { t: number; title: string; artist: string }
export interface Seen { t: number; owner: string | null }

export interface Message {
  t: number;
  sender: string;
  text: string;
  /** a shared post or reel, with its owner and caption when Instagram includes them */
  share: { href: string; owner: string; caption: string; reel: boolean } | null;
  photo: boolean;
  video: boolean;
  audio: boolean;
  reactions: Array<{ actor: string; emoji: string }>;
}
export interface Thread { id: string; title: string; participants: string[]; group: boolean; messages: Message[] }

export interface ExportData {
  meta: {
    username: string;
    fullName: string;
    /** the name the owner appears under in chats */
    me: string;
    bio: string;
    exportedAt: number;
    /** when the account was made, if the export says so (0 when it doesn't) */
    joined: number;
    format: 'json';
    /** zip parts that could not be opened */
    skipped: string[];
    /** which kinds of data were found, for "this card needs X" checks */
    found: string[];
    /** how the saved collections file looked (key names only, never values), to fix the reader for new layouts */
    collectionsShape?: { files: number; records: number; shape: string };
  };
  likes: Like[];
  likedComments: Seen[];
  saves: Save[];
  collections: Collection[];
  comments: Comment[];
  posts: Post[];
  stories: Story[];
  reels: Reel[];
  followers: Person[];
  following: Person[];
  unfollowed: Person[];
  closeFriends: Person[];
  searches: Search[];
  savedMusic: Song[];
  storyLikes: Seen[];
  polls: Seen[];
  /** Instagram's own labels for you; undated snapshots */
  adInterests: string[];
  yourTopics: string[];
  profileChanges: Array<{ t: number; field: string; from: string; to: string }>;
  /** short-retention logs: Instagram keeps only a few weeks of these */
  short: { postsViewed: Seen[]; videosWatched: Seen[]; adsViewed: Seen[]; storiesViewed: Seen[] };
  threads: Thread[];
}

export type IngestErrorCode = 'empty' | 'media_only' | 'unknown' | 'html' | 'zip';

export class IngestError extends Error {
  code: IngestErrorCode;
  constructor(code: IngestErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

export interface Progress { step: 'opening' | 'files' | 'messages' | 'done'; done: number; total: number }

/** what the worker sends back to the page: small, no records */
export interface IngestReport {
  meta: ExportData['meta'];
  counts: Record<string, number>;
  years: Array<{ year: number; n: number }>;
  range: { from: number; to: number } | null;
  ms: number;
}
