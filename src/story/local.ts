// The few things Social Gather remembers between visits, kept only in this browser (localStorage).
// Keyed by Instagram username, so two people on one laptop don't mix. Never sent anywhere.

import type { Challenge } from '../engine/challenges';

const key = (user: string, what: string) => `sg:${user || 'me'}:${what}`;
function read<T>(k: string): T | null {
  try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : null; } catch { return null; }
}
function write(k: string, v: unknown) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode or full: nothing to do */ }
}

export interface Capsule { year: number; text: string; savedAt: number }
export const getCapsule = (user: string) => read<Capsule>(key(user, 'capsule'));
export const setCapsule = (user: string, c: Capsule) => write(key(user, 'capsule'), c);

/** challenges set for a given year */
export interface SavedChallenges { forYear: number; list: Challenge[] }
export const getChallenges = (user: string) => read<SavedChallenges>(key(user, 'challenges'));
export const setChallenges = (user: string, c: SavedChallenges) => write(key(user, 'challenges'), c);

/** the years someone has watched their story here; returns the updated list */
export function markYearSeen(user: string, year: number): number[] {
  const ys = new Set(read<number[]>(key(user, 'years')) ?? []);
  ys.add(year);
  const list = [...ys].sort();
  write(key(user, 'years'), list);
  return list;
}
export const yearsSeen = (user: string) => read<number[]>(key(user, 'years')) ?? [];
