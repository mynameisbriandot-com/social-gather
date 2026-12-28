import type { YearMeasures } from './measure';

/** a steady number from someone's own year: the same person always gets the same lines, friends get others */
export function seedOf(m: YearMeasures, salt: string): number {
  let h = m.totals.likes * 7 + m.totals.messagesSent * 3 + m.activeDays * 11 + m.year;
  for (const ch of salt) h = (h * 31 + ch.charCodeAt(0)) % 1_000_003;
  return h;
}
export const pickOne = <T,>(xs: readonly T[], m: YearMeasures, salt: string): T => xs[seedOf(m, salt) % xs.length];
/** k different ones, starting at a personal spot in the list */
export function pickSome<T>(xs: readonly T[], k: number, m: YearMeasures, salt: string): T[] {
  const s = seedOf(m, salt), step = xs.length > 2 ? 1 + (s % (xs.length - 1)) : 1;
  const out: T[] = [];
  for (let i = 0; out.length < Math.min(k, xs.length); i++) {
    const x = xs[(s + i * step) % xs.length];
    out.push(out.includes(x) ? xs.find((y) => !out.includes(y))! : x);
  }
  return out;
}
