// "The case against your thumb": the year written up as a joke charge sheet. Every charge is a real number.
import { n, pct } from './format';
import { stack } from './fun';
import type { YearMeasures } from './measure';

export interface Charge { id: string; title: string; proof: string; weight: number }

export function charges(m: YearMeasures, max = 4): Charge[] {
  const t = m.totals, out: Charge[] = [];
  const add = (id: string, title: string, proof: string, weight: number) => out.push({ id, title, proof, weight });
  if (m.time && m.time.hours >= 20) add('time', 'Loitering', `${n(m.time.hours)} hours on Instagram in one year`, 0.6 + Math.min(0.4, m.time.hours / 1500));
  if (t.saves >= 50) add('saves', 'Hoarding', `${n(t.saves)} posts saved "for later"`, 0.5 + Math.min(0.4, t.saves / 2000));
  if (m.chronotype && m.chronotype.nightShare >= 0.2) add('night', 'Night duty without a licence', `${pct(m.chronotype.nightShare)} of it between 10 PM and 4 AM`, 0.5 + m.chronotype.nightShare * 0.5);
  if (m.longestStreak >= 14) add('streak', 'Refusing to take leave', `${n(m.longestStreak)} days in a row`, 0.4 + Math.min(0.5, m.longestStreak / 400));
  const seen = m.scroll.estimated ?? 0;
  if (seen >= 1000) add('stack', 'Illegal construction', `A pile of posts ${stack(seen).label} tall`, 0.55);
  if (t.likes >= 300 && t.comments < t.likes / 50) add('silent', 'Leaving without a word', `${n(t.likes)} likes, ${n(t.comments)} comment${t.comments === 1 ? '' : 's'}`, 0.5);
  if (t.reelsSent >= 50) add('reels', 'Reel trafficking', `${n(t.reelsSent)} posts and reels sent to friends`, 0.6);
  const r = m.chats.replyMinutes;
  if (r.me !== null && r.them !== null && r.them * 2 < r.me && t.messagesSent >= 200) add('seen', 'Leaving people on seen', `They reply in ${Math.max(1, Math.round(r.them))} min. You take ${Math.round(r.me)}`, 0.6);
  return out.sort((a, b) => b.weight - a.weight).slice(0, max);
}

const SENTENCES = [
  'one full day without Reels. Appeal expected.',
  'community service: reply to every "seen" message.',
  'eight hours of sleep, effective tonight.',
  'touching grass, supervised, for 30 minutes.',
  'opening the saved tab and actually using one thing.',
];
export const sentence = (m: YearMeasures) => SENTENCES[(m.totals.likes + m.activeDays * 3 + m.totals.messagesSent) % SENTENCES.length];
