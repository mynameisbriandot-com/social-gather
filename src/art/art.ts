// The pictures behind "the mix" look. Every object comes in up to three versions:
//   -w  black-and-white, like a photocopy     -c  full colour, shown where the paper is torn     -s  cross-stitched
// Where they come from and who took them: src/art/credits.ts
import type { TopicId } from '../engine/topics';
import { SIZES } from './sizes';

const files = import.meta.glob('./img/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
/** the address of a picture in src/art/img */
export const art = (name: string): string => files[`./img/${name}.webp`] ?? '';

export type Photo = TopicId | 'cabinet' | 'cassette' | 'chest' | 'clock' | 'hourglass' | 'mic' | 'owl' | 'padlock' | 'parrot' | 'postbox' | 'rooster';
export type Stitched = TopicId | 'heart' | 'owl' | 'ghost' | 'wave' | 'clapper' | 'talk' | 'qutub' | 'unity' | 'burj' | 'everest' | 'iss' | 'calendar' | 'trophy' | 'thumb' | 'kite' | 'lock' | 'bookmark' | 'up' | 'down' | 'bang' | 'eye' | 'plane' | 'cloud' | 'star' | 'rosette' | 'flame';

const size = (name: string) => (SIZES as Record<string, readonly [number, number]>)[name] ?? [1, 1];
/** height divided by width */
export const tallness = (p: Photo) => { const [w, h] = size(`${p}-c`); return h / w; };
export const stitchTallness = (s: Stitched) => { const [w, h] = size(`${s}-s`); return h / w; };

/** thread colours for stitched bars; the first eight stay easy to tell apart on dark blue */
export const THREADS = ['red', 'yellow', 'cream', 'blue', 'green', 'pink', 'violet', 'orange', 'mint'] as const;
export type Thread = (typeof THREADS)[number] | 'ink';
export const thread = (t: Thread) => `url("${art(`t-${t}`)}")`;
