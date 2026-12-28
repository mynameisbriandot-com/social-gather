// Local time in any time zone without a date library: one Intl lookup per 15 minutes of history.
// Adapted from afterscroll's makeClock (MIT, see THIRD_PARTY_NOTICES.md).

export interface Local { y: number; mo: number; d: number; h: number; wd: number; day: string }

export function makeClock(tz: string) {
  const f = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
  });
  const cache = new Map<number, number>();
  return (t: number): Local => {
    const b = Math.floor(t / 9e5);
    let off = cache.get(b);
    if (off === undefined) {
      const p: Record<string, string> = {};
      for (const x of f.formatToParts(new Date(b * 9e5))) p[x.type] = x.value;
      off = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute) - b * 9e5;
      cache.set(b, off);
    }
    const d = new Date(t + off);
    const y = d.getUTCFullYear(), mo = d.getUTCMonth(), dd = d.getUTCDate();
    return { y, mo, d: dd, h: d.getUTCHours(), wd: (d.getUTCDay() + 6) % 7, day: `${y}-${String(mo + 1).padStart(2, '0')}-${String(dd).padStart(2, '0')}` };
  };
}
export type Clock = ReturnType<typeof makeClock>;

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
