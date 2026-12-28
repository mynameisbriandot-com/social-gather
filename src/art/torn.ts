// Torn paper: jagged outlines drawn with clip-path. The same seed always gives the same tear.
// Lengths are written in --u, the slide's own unit (one 360th of its width; 1px on the web pages).

export const u = (n: number) => `calc(${+n.toFixed(2)} * var(--u))`;

function random(seed: number) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

/** n + 1 numbers that wander slowly and have a little fuzz on top, roughly between -amp and amp */
function wander(r: () => number, n: number, amp: number, fuzz: number): number[] {
  const v = [0];
  for (let k = 1; k <= n; k++) v.push(v[k - 1] + (r() - 0.5));
  const end = v[n];
  const flat = v.map((x, k) => x - (end * k) / n);
  const max = Math.max(0.01, ...flat.map(Math.abs));
  return flat.map((x) => (x / max) * amp + (r() - 0.5) * 2 * fuzz);
}

/** a piece of paper torn on all four sides */
export function tornPaper(seed: number, amp = 1.6, across = 30, down = 10): string {
  const r = random(seed);
  const side = (n: number) => wander(r, n, amp, 0.7).map((x) => x + amp + 0.8);
  const t = side(across), b = side(across), l = side(down), g = side(down);
  const pts: string[] = [];
  for (let k = 1; k < across; k++) pts.push(`${((k / across) * 100).toFixed(1)}% ${u(t[k])}`);
  for (let k = 1; k < down; k++) pts.push(`calc(100% - ${u(g[k])}) ${((k / down) * 100).toFixed(1)}%`);
  for (let k = across - 1; k > 0; k--) pts.push(`${((k / across) * 100).toFixed(1)}% calc(100% - ${u(b[k])})`);
  for (let k = down - 1; k > 0; k--) pts.push(`${u(l[k])} ${((k / down) * 100).toFixed(1)}%`);
  return `polygon(${pts.join(',')})`;
}

const poly = (pts: Array<[number, number]>) => `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}% ${y.toFixed(2)}%`).join(',')})`;

/** where the top layer is torn open: heights at the left and right end of the upper and lower edge, all in units of `h` */
export function tornWindow(seed: number, h: number, [tl, tr, bl, br]: [number, number, number, number]) {
  const n = 44;
  const r = random(seed);
  const top = wander(r, n, 6, 0.7), bot = wander(r, n, 6, 0.7);
  const rimT = wander(r, n, 1.4, 0.9), rimB = wander(r, n, 1.4, 0.9);
  const line = (a: number, b: number, k: number) => a + ((b - a) * k) / n;
  const make = (grow: number) => {
    const p: Array<[number, number]> = [];
    for (let k = 0; k <= n; k++) p.push([(k / n) * 100, ((line(tl, tr, k) + top[k] - (grow ? grow + rimT[k] : 0)) / h) * 100]);
    for (let k = n; k >= 0; k--) p.push([(k / n) * 100, ((line(bl, br, k) + bot[k] + (grow ? grow + rimB[k] : 0)) / h) * 100]);
    return p;
  };
  const inner = make(0);
  // the closed tear, for the opening animation: same number of points, all on the middle line
  const shut = inner.map(([x], k) => [x, ((line((tl + bl) / 2, (tr + br) / 2, k <= n ? k : 2 * n + 1 - k) + (k <= n ? -0.4 : 0.4)) / h) * 100] as [number, number]);
  return { open: poly(inner), rim: poly(make(4.2)), shut: poly(shut) };
}

/** a sheet whose lower edge is torn (or its right edge, for the two halves of a joined photo) */
export function tornEdge(seed: number, a: number, b: number, h: number, vertical = false): string {
  const n = vertical ? 30 : 44;
  const w = wander(random(seed), n, vertical ? 3.4 : 6, 0.8);
  const pts: Array<[number, number]> = vertical ? [[0, 0]] : [[0, 0], [100, 0]];
  if (vertical) for (let k = 0; k <= n; k++) pts.push([((a + ((b - a) * k) / n + w[k]) / h) * 100, (k / n) * 100]);
  else for (let k = n; k >= 0; k--) pts.push([(k / n) * 100, ((a + ((b - a) * k) / n + w[k]) / h) * 100]);
  if (vertical) pts.push([0, 100]);
  return poly(pts);
}

// widths of the letters of Rozha One (space to ~), in hundredths of the font size
const ROZHA = [22, 31, 26, 50, 55, 63, 86, 18, 32, 32, 33, 48, 29, 25, 26, 26, 57, 38, 53, 53, 53, 52, 55, 47, 53, 55, 26, 26, 48, 46, 48, 45, 100, 64, 60, 56, 62, 55, 53, 61, 66, 33, 50, 64, 52, 78, 60, 62, 56, 68, 63, 56, 57, 60, 63, 92, 62, 62, 53, 27, 26, 27, 34, 52, 54, 55, 56, 50, 59, 52, 43, 55, 64, 32, 33, 62, 32, 96, 64, 56, 58, 58, 48, 48, 36, 62, 54, 83, 58, 56, 50, 29, 14, 29, 48];
/** the largest size (up to max) at which the text fits on one line of this width */
export function fitSize(text: string, width: number, max: number, min = 14): number {
  let w = 0;
  for (const c of text) w += ROZHA[c.charCodeAt(0) - 32] ?? 62;
  return Math.max(min, Math.min(max, (width / Math.max(1, w)) * 100));
}
