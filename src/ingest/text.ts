// Text repair. Adapted from afterscroll's src/ingest/text.js (MIT, see THIRD_PARTY_NOTICES.md).

const utf8 = new TextDecoder('utf-8', { fatal: true });

/** Instagram writes UTF-8 bytes as if each byte were a character ("Ã°ÂŸÂ˜Â‚" instead of 😂). Re-read them. */
export function fix(s: unknown): string {
  if (typeof s !== 'string' || !s) return '';
  let high = false;
  for (let k = 0; k < s.length; k++) {
    const c = s.charCodeAt(k);
    if (c > 255) return s;
    if (c > 127) high = true;
  }
  if (!high) return s;
  try {
    return utf8.decode(Uint8Array.from(s, (ch) => ch.charCodeAt(0)));
  } catch {
    return s;
  }
}

/** names can carry invisible text-direction marks that break matching and layout */
export const clean = (s: unknown) => fix(s).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim();

export const TAG_RE = /#([\p{L}\p{N}_]+)/gu;

export function tagsIn(s: string): string[] {
  const out = new Set<string>();
  for (const m of s.matchAll(TAG_RE)) out.add(m[1].toLowerCase());
  return [...out];
}
