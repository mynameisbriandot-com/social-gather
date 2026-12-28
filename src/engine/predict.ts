// Part 4: playful predictions for next year, each built from a trend we can actually see.
// Worded as "if the trend holds", never as fact.

import type { Comparison } from './compare';
import { n, pct } from './format';
import type { YearMeasures } from './measure';

export interface Prediction { id: string; line: string; why: string }

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export function predictions(m: YearMeasures, c: Comparison | null, max = 3): Prediction[] {
  const out: Prediction[] = [];
  const next = m.year + 1;

  // an interest on the rise
  const r = m.topics.rising;
  if (r) {
    const isTop = m.topics.top[0]?.id === r.id;
    out.push({
      id: 'rising_topic',
      line: isTop ? `${r.label} stays your number one.` : `${r.label} becomes your new obsession.`,
      why: `It went from ${pct(r.from)} of your interests in January to June to ${pct(r.to)} in July to December.`,
    });
  }

  // busier or calmer
  const months = m.monthly.map((x) => x.all);
  const active = months.map((x, i) => [x, i] as const).filter(([x]) => x > 0);
  if (c && c.changes.some((x) => x.key === 'likes' || x.key === 'sent')) {
    const ch = c.changes.find((x) => x.key === 'likes' || x.key === 'sent')!;
    out.push({
      id: 'trend_year',
      line: ch.up ? `${next} will be your busiest year yet.` : `${next} could be your calmest year on Instagram.`,
      why: `${ch.line[0].toUpperCase()}${ch.line.slice(1)} this year than in ${c.prevYear}. If that keeps going, ${next} ${ch.up ? 'tops it' : 'will be quieter still'}.`,
    });
  } else if (active.length >= 8) {
    const h1 = sum(months.slice(0, 6)), h2 = sum(months.slice(6));
    if (h1 > 200 && h2 > 200) {
      if (h2 >= h1 * 1.3) out.push({ id: 'trend_half', line: `${next} will be your busiest year yet.`, why: `You were ${h2 >= h1 * 3 ? `${Math.round(h2 / h1)} times as` : `${Math.round((h2 / h1 - 1) * 100)}% more`} active in the second half of ${m.year} ${h2 >= h1 * 3 ? 'as in' : 'than'} the first.` });
      else if (h1 >= h2 * 1.3) out.push({ id: 'trend_half', line: `You'll scroll less in ${next}.`, why: `You were already ${Math.round((1 - h2 / h1) * 100)}% less active in the second half of ${m.year}. Touch grass, champion.` });
    }
  }

  // likes forecast from the last three active months
  // (the month the export was made in isn't over, so it would pull the number down)
  const whole = active.filter(([, i]) => m.monthly[i].m !== m.partialMonth);
  if (m.totals.likes >= 300 && whole.length >= 3) {
    const last = whole.slice(-3).map(([, i]) => m.monthly[i].likes);
    const perMonth = sum(last) / 3;
    const guess = Math.round((perMonth * 12) / 100) * 100;
    const trend = out.find((x) => x.id.startsWith('trend'));
    const clash = trend && (trend.line.includes('busiest') ? guess < m.totals.likes : guess > m.totals.likes);
    if (guess >= 100 && !clash) out.push({ id: 'likes_forecast', line: `About ${n(guess)} likes in ${next}.`, why: `That's where your last three full months point. We'll check next year.` });
  }

  return out.slice(0, max);
}
