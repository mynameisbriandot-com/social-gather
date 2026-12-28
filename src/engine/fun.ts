// Turns plain counts into things people can picture: posts stacked like phone screens next to famous
// heights, and hours turned into films and train journeys. Idea: Klaus. All figures are approximate.

/** one post on a phone screen, top to bottom */
export const SCREEN_CM = 14.4;

export const HEIGHTS: Array<{ name: string; metres: number; plural: string }> = [
  { name: 'Qutub Minar', plural: 'Qutub Minars', metres: 73 },
  { name: 'the Statue of Unity', plural: 'Statues of Unity', metres: 182 },
  { name: 'the Burj Khalifa', plural: 'Burj Khalifas', metres: 828 },
  { name: 'Mount Everest', plural: 'Mount Everests', metres: 8849 },
  { name: 'the edge of space', plural: 'trips to the edge of space', metres: 100_000 },
  { name: 'the International Space Station', plural: 'International Space Stations up', metres: 408_000 },
];

const nice = (x: number) => (x >= 10 ? Math.round(x).toLocaleString('en-IN') : x >= 1 ? String(Math.round(x * 10) / 10) : String(Math.round(x * 100) / 100));

export function stack(items: number) {
  const metres = (items * SCREEN_CM) / 100;
  // the tallest landmark they pass, or the first one when they don't reach it
  const passed = [...HEIGHTS].reverse().find((h) => metres >= h.metres) ?? HEIGHTS[0];
  const times = metres / passed.metres;
  const km = metres / 1000;
  const label = metres >= 1000 ? `${km < 100 ? km.toFixed(1) : Math.round(km).toLocaleString('en-IN')} km` : `${Math.round(metres).toLocaleString('en-IN')} m`;
  const compare = times >= 1.95 ? `${nice(times)} ${passed.plural}` : times >= 1 ? `taller than ${passed.name}` : `${Math.round(times * 100)}% of ${passed.name}`;
  return { metres, label, landmark: passed.name, times, compare };
}

/** hours turned into things that take a known time */
export function timeLike(hours: number): string[] {
  const out: string[] = [];
  const films = hours / 2.6; // a typical Bollywood film, interval included
  if (films >= 2) out.push(`${nice(films)} Bollywood films back to back`);
  const rajdhani = hours / 16; // Mumbai to New Delhi on the Rajdhani, roughly
  if (rajdhani >= 1) out.push(`${nice(rajdhani)} Rajdhani rides from Mumbai to Delhi`);
  const odi = hours / 8; // a full one-day international, both innings
  if (out.length < 2 && odi >= 1) out.push(`${nice(odi)} full ODI matches`);
  return out.slice(0, 2);
}
