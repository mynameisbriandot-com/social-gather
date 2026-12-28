// The building blocks of "the mix" look, used by the story slides and by the web pages.
import type { CSSProperties, ReactNode } from 'react';
import { art, stitchTallness, tallness, thread, type Photo, type Stitched, type Thread } from './art';
import { tornEdge, tornPaper, tornWindow, u } from './torn';
import './mix.css';

/** a cut-out photo placed by hand: left, top and width in slide units, r = degrees */
export interface Placed { p: Photo; x: number; y: number; w: number; r?: number; flip?: boolean; /** x counts from the middle: for pictures as wide as the page */ mid?: boolean }

const turn = (r = 0, flip = false) => `${r ? `rotate(${r}deg)` : ''}${flip ? ' scaleX(-1)' : ''}`.trim() || undefined;

function Cut({ p, x, y, w, r, flip, mid, kind }: Placed & { kind: 'w' | 'c' }) {
  return <img className="cut" src={art(`${p}-${kind}`)} alt="" draggable={false} style={{ left: mid ? `calc(50% + ${u(x)})` : u(x), top: u(y), width: u(w), height: u(w * tallness(p)), transform: turn(r, flip) }} />;
}

/** one cross-stitched thing */
export function Stitch({ s, w, r, className = '', style }: { s: Stitched; w: number; r?: number; className?: string; style?: CSSProperties }) {
  return <img className={`stitch ${className}`} src={art(`${s}-s`)} alt="" draggable={false} style={{ width: u(w), height: u(w * stitchTallness(s)), transform: turn(r), ...style }} />;
}
/** the same, inside a box of w × h whatever its shape */
export function StitchIn({ s, w, h, r, className }: { s: Stitched; w: number; h: number; r?: number; className?: string }) {
  return <Stitch s={s} w={Math.min(w, h / stitchTallness(s))} r={r} className={className} />;
}

/** jokes are always handwritten on torn paper */
export function Note({ children, seed = 3, r = -1.5, yellow = false, className = '', style }: { children: ReactNode; seed?: number; r?: number; yellow?: boolean; className?: string; style?: CSSProperties }) {
  return (
    <div className={`note reveal ${yellow ? 'is-yellow' : ''} ${className}`} style={{ rotate: `${r}deg`, ...style }}>
      <div className="note-paper" style={{ clipPath: tornPaper(seed) }} />
      <p className="note-text roast">{children}</p>
    </div>
  );
}

/** a plain torn slip for facts and lists */
export function Slip({ children, seed = 5, r = 0, className = '', as: Tag = 'div' }: { children: ReactNode; seed?: number; r?: number; className?: string; as?: 'div' | 'li' }) {
  return (
    <Tag className={`slip ${className}`} style={r ? { rotate: `${r}deg` } : undefined}>
      <div className="note-paper" style={{ clipPath: tornPaper(seed, 1.2) }} />
      <div className="slip-in">{children}</div>
    </Tag>
  );
}

export interface HeroProps {
  photos: Placed[];
  /** height of the picture area */
  h: number;
  /** the torn opening: upper edge left/right, lower edge left/right */
  band?: [number, number, number, number];
  /** the lower edge of the paper, left and right; leave out for no paper (the photocopies then lie on the slide itself) */
  paper?: [number, number];
  /** centre of the sun rays, in percent of the picture */
  sun?: [number, number];
  seed?: number;
  garland?: { y: number; w?: number; x?: number };
  children?: ReactNode;
}

/** photocopies in black and white, in full colour only where the paper is torn */
export function Hero({ photos, h, band, paper, sun = [54, 52], seed = 1, garland, children }: HeroProps) {
  const t = band && tornWindow(seed, h, band);
  return (
    <div className="hero" style={{ height: u(h) }} aria-hidden="true">
      {paper && <div className="hero-under" style={{ clipPath: tornEdge(seed + 7, paper[0] + 4, paper[1] + 4, h) }} />}
      <div className={`hero-layer ${paper ? 'is-paper' : ''}`} style={paper ? { clipPath: tornEdge(seed + 7, paper[0], paper[1], h) } : undefined}>
        {children}
        {photos.map((q) => <Cut key={q.p} {...q} kind="w" />)}
      </div>
      {t && (
        <>
          <div className="hero-shadow"><div className="hero-rim tears" style={{ clipPath: t.rim, '--shut': t.shut } as CSSProperties} /></div>
          <div className="hero-layer tears" style={{ clipPath: t.open, '--shut': t.shut } as CSSProperties}>
            <div className="rays" style={{ '--sx': `${sun[0]}%`, '--sy': `${sun[1]}%` } as CSSProperties} />
            {photos.map((q) => <Cut key={q.p} {...q} kind="c" />)}
          </div>
        </>
      )}
      {garland && <img className="garland" src={art('garland')} alt="" draggable={false} style={{ top: u(garland.y), left: u(garland.x ?? -10), width: u(garland.w ?? 380), height: u((garland.w ?? 380) * (224 / 700)) }} />}
    </div>
  );
}

/** two halves of one photo joined at a tear: a photocopy on the left, full colour on the right */
export function Pair({ p, w, h, left, right, scale = 1, dy = 0 }: { p: Photo; w: number; h: number; left?: string; right?: string; scale?: number; dy?: number }) {
  const k = tallness(p);
  // wide things show one half each, tall things show whole on both sides
  const wide = k < 0.85;
  const pw = (wide ? Math.min(w * 0.96, (h * 0.86) / k) : Math.min(w * 0.46, (h * 0.96) / k)) * scale;
  const ph = pw * k;
  const y = (h - ph) / 2 + dy;
  const xl = wide ? w / 2 - pw * 0.62 : w / 4 - pw / 2 + 4;
  const xr = wide ? w / 2 - pw * 0.38 : (w * 3) / 4 - pw / 2 - 2;
  // something as long as a rocket lies across both halves instead
  const long = k > 3;
  const lying: Placed = { p, w: (w * 1.02) / k, x: w / 2 - (w * 0.51) / k, y: h / 2 - w * 0.51, r: 66 };
  return (
    <div className="pair" style={{ width: u(w), height: u(h) }} aria-hidden="true">
      <div className="hero-layer">
        <div className="rays" style={{ '--sx': '62%', '--sy': '56%' } as CSSProperties} />
        {long ? <Cut {...lying} kind="c" /> : <Cut p={p} x={xr} y={y} w={pw} flip={wide} kind="c" />}
      </div>
      <div className="hero-shadow"><div className="hero-rim" style={{ clipPath: tornEdge(12, w / 2 + 4.5, w / 2 + 3, w, true) }} /></div>
      <div className="hero-layer is-paper" style={{ clipPath: tornEdge(12, w / 2 + 1, w / 2 - 1, w, true) }}>{long ? <Cut {...lying} kind="w" /> : <Cut p={p} x={xl} y={y} w={pw} kind="w" />}</div>
      {left && <span className="tag tag-l">{left}</span>}
      {right && <span className="tag tag-r">{right}</span>}
    </div>
  );
}

/** a photocopy with one part framed, like a selection box: colour only inside the frame */
export function Framed({ q, box, h, children }: { q: Placed; /** left, top, width, height */ box: [number, number, number, number]; h: number; children?: ReactNode }) {
  const [x, y, w, bh] = box;
  return (
    <div className="hero framed" style={{ height: u(h) }} aria-hidden="true">
      <Cut {...q} kind="w" />
      <div className="frame" style={{ left: u(x), top: u(y), width: u(w), height: u(bh) }}><Cut {...q} x={q.x - x} y={q.y - y} kind="c" /></div>
      <i className="frame-line" style={{ left: u(x), top: u(y), width: u(w), height: u(bh) }} />
      {([[x, y], [x + w, y + bh]] as const).map(([a, b]) => <i key={a} className="frame-line is-thin" style={{ left: u(a - 9), top: u(b - 9), width: u(18), height: u(18) }} />)}
      {children}
    </div>
  );
}

/** the stitched phulkari border */
export const Strip = () => <div className="strip" style={{ backgroundImage: `url("${art('strip')}")` }} aria-hidden="true" />;

/** a bar made of cross-stitches; size in percent */
export function Bar({ t, size, up = false }: { t: Thread; size: number; up?: boolean }) {
  return <span className={`sbar ${up ? 'is-up' : ''}`} style={{ backgroundImage: thread(t), [up ? 'height' : 'width']: `${size}%` }} />;
}
