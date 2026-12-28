// Slide-only building blocks: fitted type, charts and placements. The look itself lives in src/art.
import type { CSSProperties, ReactNode } from 'react';
import { tallness, THREADS, thread, type Photo, type Stitched, type Thread } from '../art/art';
import { Bar, Hero, type Placed } from '../art/parts';
import { fitSize, u } from '../art/torn';
import type { DimScore } from '../engine/personality';
import { TOPICS, type TopicId } from '../engine/topics';

/** the part of a slide that holds the words: from `top` to `bottom`, laid out as a column */
export function Flow({ top = 50, bottom = 20, left = 22, right = 22, justify = 'flex-start', gap = 9, className = '', children }: { top?: number; bottom?: number; left?: number; right?: number; justify?: CSSProperties['justifyContent']; gap?: number; className?: string; children: ReactNode }) {
  return <div className={`flow ${className}`} style={{ top: u(top), bottom: u(bottom), left: u(left), right: u(right), justifyContent: justify, gap: u(gap) }}>{children}</div>;
}

/** big display type that always fits its line */
export function Big({ children, w = 316, max = 92, min, as: Tag = 'p', className = '', style }: { children: string; w?: number; max?: number; min?: number; as?: 'p' | 'h1' | 'h2' | 'b' | 'span'; className?: string; style?: CSSProperties }) {
  return <Tag className={`bigtype reveal ${className}`} style={{ fontSize: u(fitSize(children, w, max, min)), ...style }}>{children}</Tag>;
}

const NUDGE: Partial<Record<Photo, { s?: number; dx?: number; dy?: number; r?: number }>> = {
  space: { r: 38, s: 1.7 }, fashion: { r: -6 }, tech: { r: -4 }, study: { s: 0.95 }, cricket: { s: 0.92 }, sports: { s: 0.92 }, music: { r: -3 }, gaming: { r: -5 }, cars: { s: 1.06, r: -3 }, travel: { s: 1.02 }, photography: { r: -4 },
};
/** puts a photo in the middle of a w × h area around (cx, cy), whatever its shape */
export function place(p: Photo, cx: number, cy: number, w: number, h: number, flip = false): Placed {
  const k = tallness(p), a = NUDGE[p] ?? {};
  const pw = Math.min(w, h / k) * (a.s ?? 1);
  return { p, x: cx - pw / 2 + (a.dx ?? 0), y: cy - (pw * k) / 2 + (a.dy ?? 0), w: pw, r: a.r, flip };
}

/** "Football and other sports" → the big word, and the rest for the line below */
export function splitLabel(label: string): [string, string] {
  const k = label.indexOf(' ');
  return k < 0 ? [label, ''] : [label.slice(0, k), label.slice(k + 1)];
}

export const LANDMARK: Record<string, Stitched> = { 'Qutub Minar': 'qutub', 'the Statue of Unity': 'unity', 'the Burj Khalifa': 'burj', 'Mount Everest': 'everest', 'the edge of space': 'space', 'the International Space Station': 'iss' };

/** what each personality type looks like */
export const TYPE_PHOTO: Record<string, Photo> = {
  curious_explorer: 'travel', silent_observer: 'owl', creative_mind: 'art', social_connector: 'postbox', knowledge_collector: 'study',
  digital_nomad: 'rooster', loyal_fan: 'pets', curator: 'chest', hoarder: 'money', steady_scroller: 'clock',
};

/** the type's name over its picture */
export function TypeHero({ id, name }: { id: string; name: string }) {
  const words = name.replace(/^The /, '').split(' ');
  return (
    <Hero h={404} seed={5} paper={[388, 366]} band={[222, 194, 330, 308]} sun={[52, 62]} photos={[place(TYPE_PHOTO[id] ?? 'pets', 180, 270, 340, 214)]}>
      <p className="kicker on-paper">You are the</p>
      {words.map((w, k) => <Big key={w} as="h2" w={316} max={words.length > 1 ? 56 : 84} className={`hot-paper is-name name-${k}`}>{w}</Big>)}
    </Hero>
  );
}

const hour = (h: number) => (h === 0 ? '12 AM' : h < 12 ? `${h} AM` : h === 12 ? '12 PM' : `${h - 12} PM`);

export function Clock({ hourly, peak }: { hourly: number[]; peak: number }) {
  const max = Math.max(1, ...hourly);
  return (
    <svg className="clock reveal" viewBox="-112 -112 224 224" aria-hidden="true">
      <circle r="112" fill="#14162a" />
      <circle r="41" fill="#fff3dc" />
      <circle r="45" fill="none" stroke="#fff3dc" strokeWidth="1.5" strokeDasharray="4 3" />
      {hourly.map((v, h) => {
        const a = (h / 24) * Math.PI * 2 - Math.PI / 2;
        const f = v / max;
        const len = v ? 5 + Math.pow(f, 1.4) * 54 : 0; // quiet hours stay short, busy hours reach out
        const at = (r: number) => `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
        const isPeak = Math.abs(h - peak) <= 1 || Math.abs(h - peak) === 23;
        if (!len) return <circle key={h} cx={Math.cos(a) * 53} cy={Math.sin(a) * 53} r="1.6" fill="#fff3dc" opacity=".5" />;
        // each hour is a row of stitches
        return <path key={h} d={`M${at(51)}L${at(51 + len)}`} stroke={isPeak ? '#ff4a38' : '#ffc22e'} strokeWidth={5 + f * 5} strokeDasharray="5 1.6" />;
      })}
      <text y="2" textAnchor="middle" fill="#d3261c" fontSize="19" fontFamily="'Rozha One', serif">{hour(peak)}</text>
      <text y="14" textAnchor="middle" fill="#14162a" fontSize="9" fontWeight="700">your hour</text>
      {[0, 6, 12, 18].map((h) => {
        const a = (h / 24) * Math.PI * 2 - Math.PI / 2;
        return <text key={h} x={Math.cos(a) * 33} y={Math.sin(a) * 33 + 2.6} textAnchor="middle" fill="#14162a" fontSize="7.5" fontWeight="700" opacity=".65">{h === 0 ? '12a' : h === 12 ? '12p' : h < 12 ? `${h}a` : `${h - 12}p`}</text>;
      })}
    </svg>
  );
}

export function Radar({ dims }: { dims: DimScore[] }) {
  const R = 102;
  const pt = (k: number, r: number) => {
    const a = (k / dims.length) * Math.PI * 2 - Math.PI / 2;
    return [Math.cos(a) * r, Math.sin(a) * r];
  };
  const line = (f: (k: number) => number) => dims.map((_, k) => pt(k, f(k)).map((x) => x.toFixed(1)).join(',')).join(' ');
  const shape = line((k) => (Math.max(8, dims[k].score) / 100) * R);
  return (
    <svg className="radar reveal" viewBox="-158 -126 316 252" aria-hidden="true">
      {[0.33, 0.66, 1].map((f) => <polygon key={f} points={line(() => R * f)} fill="none" stroke="#fff3dc" strokeOpacity=".4" strokeWidth="1.2" strokeDasharray="4 3" />)}
      <g className="radar-shape">
        <polygon points={shape} fill="#d62e28" />
        <polygon points={shape} fill="none" stroke="#ffc22e" strokeWidth="3" strokeDasharray="7 3.5" strokeLinecap="round" />
        {dims.map((d, k) => { const [x, y] = pt(k, (Math.max(8, d.score) / 100) * R); return <circle key={d.dim} cx={x} cy={y} r="4.4" fill="#fff3dc" />; })}
      </g>
      {dims.map((d, k) => {
        const [x, y] = pt(k, R);
        // the labels sit above or below their corner, a little outwards, so the drawing can use the full width
        const side = Math.abs(x) < 10 ? 0 : Math.sign(x);
        return (
          <text key={d.dim} x={x + side * 22} y={y < 0 ? y - 11 : y + 20} textAnchor="middle" fill="#fff3dc" fontSize="13" fontWeight="700" opacity={d.confidence < 0.35 ? 0.55 : 1}>
            {d.label} <tspan fill="#ffc22e">{d.confidence < 0.35 ? '?' : d.score}</tspan>
          </text>
        );
      })}
    </svg>
  );
}

/** rows of stitched bars: each row is a period, each piece an interest; same thread for the same interest everywhere */
export function InterestRows({ rows, colours }: { rows: Array<{ label: string; top: Array<{ id: TopicId; label: string; share: number }> }>; colours?: TopicId[] }) {
  const order: TopicId[] = [...(colours ?? [])];
  for (const r of rows) for (const t of r.top) if (!order.includes(t.id)) order.push(t.id);
  const of = (id: TopicId): Thread => THREADS[order.indexOf(id) % THREADS.length];
  return (
    <>
      <div className="irows reveal">
        {rows.map((r) => (
          <div key={r.label} className="irow">
            <b>{r.label}</b>
            <span className="ibar">{r.top.map((t) => <Bar key={t.id} t={of(t.id)} size={t.share * 100} />)}</span>
            <small>{r.top[0] ? `${r.top[0].label.split(' ')[0]} ${Math.round(r.top[0].share * 100)}%` : '–'}</small>
          </div>
        ))}
      </div>
      <div className="ilegend reveal">
        <p>Bar length = share of your interests</p>
        {order.filter((id) => rows.some((r) => r.top.some((t) => t.id === id))).slice(0, 8).map((id) => <span key={id}><i style={{ backgroundImage: thread(of(id)) }} />{TOPICS[id].label}</span>)}
      </div>
    </>
  );
}

/** upright stitched bars */
export function Columns({ items, h, className = '' }: { items: Array<{ key: string; label: string; size: number; peak: boolean }>; h: number; className?: string }) {
  return (
    <div className={`columns reveal ${className}`} style={{ height: u(h) }}>
      {items.map((x) => <div key={x.key}><span className="col"><Bar up t={x.peak ? 'red' : 'yellow'} size={Math.max(4, x.size * 100)} /></span><small>{x.label}</small></div>)}
    </div>
  );
}
