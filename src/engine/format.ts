// Small wording helpers shared by the engine's sentence builders and the story cards.
export const n = (x: number) => Math.round(x).toLocaleString('en-IN');
export const pct = (x: number) => `${Math.round(x * 100)}%`;
export const first = (name: string) => name.split(/\s+/)[0];
export const MONTH_LONG: Record<string, string> = { Jan: 'January', Feb: 'February', Mar: 'March', Apr: 'April', May: 'May', Jun: 'June', Jul: 'July', Aug: 'August', Sep: 'September', Oct: 'October', Nov: 'November', Dec: 'December' };
/** "2.4x more", "40% more", "half as many", "30% fewer" wording for a change in a count */
export function times(r: number) {
  if (r >= 1.95) return `${r >= 9.5 ? Math.round(r) : Math.round(r * 10) / 10}x more`;
  if (r >= 1) return `${Math.round((r - 1) * 100)}% more`;
  if (r > 0.45 && r < 0.55) return 'half as many';
  return `${Math.round((1 - r) * 100)}% fewer`;
}
