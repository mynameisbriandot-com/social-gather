// A "source" is the export as a flat list of paths, however it arrived: one or more zips (read lazily, so
// multi-GB exports never load whole), or a folder someone already unzipped.
// Adapted from afterscroll's src/ingest/source.js (MIT, see THIRD_PARTY_NOTICES.md).

import { BlobReader, TextWriter, ZipReader } from '@zip.js/zip.js';
import { IngestError } from './types';

export interface Entry { text(): Promise<string>; size: number }

export interface Source {
  names: string[];
  paths: string[];
  root: string;
  skipped: string[];
  json(path: string): Promise<unknown>;
  find(patterns: RegExp[], exclude?: RegExp): string[];
}

const ANCHORS = /(^|\/)(your_instagram_activity|personal_information|connections|ads_information|logged_information|preferences|media|content|messages|likes|comments|account_information)\//;

export function makeSource(entries: Map<string, Entry>, names: string[] = [], skipped: string[] = []): Source {
  const paths = [...entries.keys()].filter((p) => !/(^|\/)(__MACOSX|\.DS_Store)/.test(p));
  // where the export starts inside the archive ("instagram-name-2026-12-09/…" or nothing)
  const roots = new Map<string, number>();
  for (const p of paths) {
    const m = ANCHORS.exec(p);
    if (m) {
      const r = p.slice(0, m.index + m[1].length);
      roots.set(r, (roots.get(r) || 0) + 1);
    }
  }
  const root = [...roots].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';

  return {
    names,
    paths,
    root,
    skipped,
    async json(p) {
      const e = entries.get(p);
      if (!e) return null;
      try {
        return JSON.parse(await e.text());
      } catch {
        return null;
      }
    },
    find(patterns, exclude) {
      for (const re of patterns) {
        const hit = paths.filter((p) => re.test(p) && !(exclude && exclude.test(p)));
        if (hit.length) return hit.sort();
      }
      return [];
    },
  };
}

/** Only the zip's directory is read up front; each file is decompressed when asked for, and media never is. */
export async function zipSource(files: Blob[], names: string[]): Promise<Source> {
  const entries = new Map<string, Entry>();
  const skipped: string[] = [];
  let firstError: unknown = null;
  for (let i = 0; i < files.length; i++) {
    let list;
    try {
      list = await new ZipReader(new BlobReader(files[i])).getEntries();
    } catch (err) {
      firstError ??= err;
      skipped.push(names[i]);
      continue;
    }
    for (const e of list) {
      if (e.directory || !('getData' in e)) continue;
      const file = e;
      entries.set(file.filename, { size: file.uncompressedSize, text: () => file.getData(new TextWriter('utf-8')) });
    }
  }
  if (files.length && skipped.length === files.length) {
    throw new IngestError('zip', `This zip could not be opened (${String((firstError as Error)?.message || firstError)}). It may still be downloading or be cut short.`);
  }
  return makeSource(entries, names, skipped);
}

/** Some phones hand over a zip with no .zip name, so also check its first bytes ("PK\3\4"). */
export async function isZip(file: File): Promise<boolean> {
  if (/\.zip$/i.test(file.name) || /zip/.test(file.type)) return true;
  try {
    const b = new Uint8Array(await file.slice(0, 4).arrayBuffer());
    return b[0] === 0x50 && b[1] === 0x4b && b[2] === 3 && b[3] === 4;
  } catch {
    return false;
  }
}

/** loose files with their folder paths (a dropped or picked folder) */
export function fileSource(items: Array<{ path: string; file: Blob }>): Source {
  const entries = new Map<string, Entry>();
  for (const { path, file } of items) entries.set(path, { size: file.size, text: () => file.text() });
  return makeSource(entries, [items[0]?.path.split('/')[0] || 'folder']);
}

/** an in-memory export (tests and fake personas) */
export function memorySource(files: Map<string, string>, name = 'memory'): Source {
  const entries = new Map<string, Entry>();
  for (const [p, s] of files) entries.set(p, { size: s.length, text: async () => s });
  return makeSource(entries, [name]);
}
