import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { buildExport, garble } from '../dev/fakeExport';
import { personas } from '../dev/personas';
import { readExport } from './read';
import { reportOf } from './report';
import { memorySource, zipSource } from './source';
import { fix } from './text';
import { IngestError } from './types';

describe('text repair', () => {
  it('re-reads garbled UTF-8', () => {
    for (const s of ['अर्जुन शर्मा', 'haha 😂', 'Café', 'plain']) expect(fix(garble(s))).toBe(s);
  });
});

describe('every persona parses with the right counts', () => {
  for (const p of personas) {
    it(`${p.id}: ${p.about}`, async () => {
      const fake = buildExport(p);
      const data = await readExport(memorySource(fake.files, `instagram-${p.username}-2026-12-22`));
      const { counts } = reportOf(data, 0);
      const e = fake.expected;
      expect(counts.likes).toBe(e.likes);
      expect(counts.saves).toBe(e.saves);
      expect(counts.collections).toBe(e.collections);
      expect(data.collections.reduce((a, c) => a + c.items.length, 0)).toBe(e.sortedSaves);
      expect(counts.comments).toBe(e.comments);
      expect(counts.posts).toBe(e.posts);
      expect(counts.stories).toBe(e.stories);
      expect(counts.reels).toBe(e.reels);
      expect(counts.chats).toBe(e.chats);
      expect(counts.messages).toBe(e.messages);
      expect(counts.followers).toBe(e.followers);
      expect(counts.following).toBe(e.following);
      expect(counts.searches).toBe(e.searches);
      expect(counts.savedSongs).toBe(e.savedSongs);
      expect(data.meta.username).toBe(p.username);
      expect(data.meta.fullName).toBe(p.fullName);
      if (e.chats) expect(data.meta.me).toBe(p.fullName);
      // every like has an owner and a time
      expect(data.likes.every((l) => l.owner && l.t > 0)).toBe(true);
      // export date comes from the name
      expect(new Date(data.meta.exportedAt).toISOString().slice(0, 10)).toBe('2026-12-22');
    });
  }

  it('repairs Hindi text in chats and names', async () => {
    const data = await readExport(memorySource(buildExport(personas.find((p) => p.id === 'hinglish')!).files));
    expect(data.meta.fullName).toBe('अर्जुन शर्मा');
    expect(data.threads.some((t) => t.messages.some((m) => m.text === 'अरे यार'))).toBe(true);
  });

  it('reads folder names and hashtags', async () => {
    const curator = await readExport(memorySource(buildExport(personas.find((p) => p.id === 'curator')!).files));
    expect(curator.collections.map((c) => c.name)).toEqual(['Recipes', 'Goa trip', 'Outfits', 'Study notes', 'Home decor']);
    const allTime = await readExport(memorySource(buildExport(personas.find((p) => p.id === 'all_time')!).files));
    expect(allTime.likes.every((l) => l.tags.length === 1)).toBe(true);
    expect(reportOf(allTime, 0).years.map((y) => y.year)).toEqual([2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018]);
  });

  it('keeps shared reels with their caption and owner', async () => {
    const data = await readExport(memorySource(buildExport(personas.find((p) => p.id === 'texter')!).files));
    const shares = data.threads.flatMap((t) => t.messages).filter((m) => m.share);
    expect(shares.length).toBeGreaterThan(0);
    expect(shares.every((m) => m.share!.reel && m.share!.caption.startsWith('best') && m.share!.owner)).toBe(true);
  });
});

describe('clear errors', () => {
  const code = async (files: Map<string, string>) => {
    try {
      await readExport(memorySource(files));
      return 'ok';
    } catch (e) {
      return e instanceof IngestError ? e.code : 'other';
    }
  };
  it('HTML export asks for JSON', async () => expect(await code(new Map([['your_instagram_activity/likes/liked_posts.html', '<html>']]))).toBe('html'));
  it('photos only', async () => expect(await code(new Map([['media/posts/1.jpg', 'x']]))).toBe('media_only'));
  it('not Instagram', async () => expect(await code(new Map([['notes/todo.json', '{}']]))).toBe('unknown'));
  it('empty', async () => expect(await code(new Map([['readme.txt', 'hi']]))).toBe('empty'));
});

// Klaus's sample export. Run with SAMPLE_ZIP=path/to/export.zip npm test
const sample = process.env.SAMPLE_ZIP;
describe.skipIf(!sample)('sample export zip', () => {
  it('reads every part', async () => {
    const buf = await readFile(sample!);
    const data = await readExport(await zipSource([new Blob([buf])], [sample!.split(/[\\/]/).pop()!]));
    const r = reportOf(data, 0);
    console.log(JSON.stringify({ meta: { ...r.meta, bio: '(hidden)' }, counts: r.counts, years: r.years }, null, 1));
    expect(r.counts.likes).toBeGreaterThan(0);
    expect(r.counts.messages).toBeGreaterThan(0);
  }, 120_000);
});
