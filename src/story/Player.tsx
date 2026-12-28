import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { saveCard } from './saveImage';
import { Flow } from './pieces';
import './story.css';

/** a question asked before the card is shown: the user guesses, then sees the answer */
export interface Guess {
  question: string;
  options: string[];
  /** index of the right option */
  answer: number;
}

export interface Card {
  id: string;
  /** which of the 8 story steps this card belongs to (progress bars are grouped by it) */
  step: number;
  /** the slide's ground: dark blue or paper */
  theme: 'ink' | 'paper';
  /** a dark slide whose top is paper: the bars and buttons there turn dark */
  lightTop?: boolean;
  body: ReactNode;
  /** seconds on screen before moving on by itself */
  seconds?: number;
  guess?: Guess;
  /** worth saving as an image (shows the save button) */
  shareable?: boolean;
  /** the caption that goes with a shared image, when the slide has its own */
  shareText?: string;
}

/**
 * The story player: one card per screen, like Instagram stories.
 * Tap the right side (or →, Space) for next, the left side (or ←) for back, hold to pause, Esc to close.
 * A card with a guess waits for an answer (tap an option, or press 1 to 4) before it reveals itself.
 */
export function Player({ cards, onClose, fileName = 'social-gather', year }: { cards: Card[]; onClose(): void; fileName?: string; /** printed on saved pictures */ year?: number }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  /** what the user picked on each guess card: an option index, or -1 for skipped */
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [dir, setDir] = useState(1);
  const holdTimer = useRef<number | null>(null);
  const held = useRef(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const card = cards[i];
  const asking = !!card.guess && picked[card.id] === undefined;
  const duration = (card?.seconds ?? 6) * 1000;

  const go = useCallback((d: number) => {
    setSaveFailed(false);
    setElapsed(0);
    setDir(d);
    setI((x) => {
      const n = x + d;
      if (n >= cards.length) return x;
      return Math.max(0, n);
    });
  }, [cards.length]);

  const pick = useCallback((k: number) => {
    setPicked((p) => ({ ...p, [card.id]: k }));
    setElapsed(0);
  }, [card.id]);

  // pause while the tab is in the background
  useEffect(() => {
    const v = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', v);
    return () => document.removeEventListener('visibilitychange', v);
  }, []);

  // move on by itself, unless paused, waiting for a guess, saving, or on the last card
  useEffect(() => {
    if (paused || hidden || asking || saving || i === cards.length - 1) return;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      setElapsed((e) => {
        const next = e + (now - last);
        last = now;
        if (next >= duration) { go(1); return 0; }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [i, paused, hidden, asking, saving, duration, go, cards.length]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (asking && /^[1-4]$/.test(e.key) && Number(e.key) <= card.guess!.options.length) { pick(Number(e.key) - 1); return; }
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); if (asking) pick(-1); else go(1); }
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [go, onClose, asking, pick, card.guess]);

  const down = () => {
    held.current = false;
    holdTimer.current = window.setTimeout(() => { held.current = true; setPaused(true); }, 220);
  };
  const up = (e: React.PointerEvent<HTMLDivElement>) => {
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
    if (held.current) { setPaused(false); return; }
    const r = e.currentTarget.getBoundingClientRect();
    const back = e.clientX - r.left < r.width * 0.3;
    if (asking && !back) { pick(-1); return; } // tapping past a question just shows the answer
    go(back ? -1 : 1);
  };
  // the finger slid off or the system took over: never leave the story stuck on pause
  const cancel = () => {
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
    if (held.current) { held.current = false; setPaused(false); }
  };
  const stop = (e: React.PointerEvent) => e.stopPropagation();

  const save = async () => {
    if (!cardRef.current || saving) return;
    setSaving(true);
    setSaveFailed(false);
    try { await saveCard(cardRef.current, `${fileName}-${card.id}.png`, card.shareText); } catch { setSaveFailed(true); } finally { setSaving(false); }
  };

  const g = card.guess;
  const choice = picked[card.id];
  return (
    <div className="story-backdrop" role="dialog" aria-label="Your story">
      <div ref={cardRef} className={`story theme-${asking ? 'ink' : card.theme} ${!asking && (card.theme === 'paper' || card.lightTop) ? 'is-light' : ''}`}>
        <div className="story-bars" aria-hidden="true" data-noshot>
          {cards.map((c, k) => (
            <span key={c.id} className={`seg ${k > 0 && cards[k - 1].step !== c.step ? 'new-step' : ''}`}>
              <span style={{ width: k < i ? '100%' : k === i ? `${Math.min(100, (elapsed / duration) * 100)}%` : '0%' }} />
            </span>
          ))}
        </div>
        <div className="story-tools" data-noshot>
          {card.shareable && !asking && (
            <button className="story-save" onPointerDown={stop} onPointerUp={stop} onClick={save} disabled={saving} aria-label="Save this card as an image">
              {saving ? '…' : '↓ Save'}
            </button>
          )}
          <button className="story-close" onPointerDown={stop} onPointerUp={stop} onClick={onClose} aria-label="Close story">×</button>
        </div>
        <div className="story-tap" onPointerDown={down} onPointerUp={up} onPointerLeave={cancel} onPointerCancel={cancel} onContextMenu={(e) => e.preventDefault()}>
          {asking && g ? (
            <div key={`${card.id}-q`} className={`story-body slide-${dir > 0 ? 'in' : 'back'}`}>
              <Flow justify="center" gap={16}>
                <p className="kicker reveal">Guess first</p>
                <h2 className="title is-large reveal">{g.question}</h2>
                <div className="options reveal">
                  {g.options.map((o, k) => (
                    <button key={o} onPointerDown={stop} onPointerUp={stop} onClick={() => pick(k)}>
                      <i>{k + 1}</i>{o}
                    </button>
                  ))}
                </div>
                <p className="small reveal">Tap an answer, or tap anywhere to skip.</p>
              </Flow>
            </div>
          ) : (
            <div key={card.id} className={`story-body slide-${dir > 0 ? 'in' : 'back'}`}>
              {g && choice !== undefined && choice >= 0 && (
                <p className={`verdict ${choice === g.answer ? 'right' : 'wrong'}`} data-noshot>
                  {choice === g.answer ? 'You knew it' : `You guessed ${g.options[choice]}. Not quite.`}
                </p>
              )}
              {card.body}
            </div>
          )}
        </div>
        {/* the next slide waits here unseen, so its pictures are ready when it comes */}
        {cards[i + 1] && <div key={`${cards[i + 1].id}-next`} className={`story-next theme-${cards[i + 1].theme}`} aria-hidden="true" data-noshot>{cards[i + 1].body}</div>}
        {saveFailed && <p className="story-savefail" role="alert" data-noshot>Couldn't make the image. Take a screenshot instead.</p>}
        {paused && <p className="story-paused" data-noshot>Paused</p>}
        <p className="story-brand">
          Social Gather <span className="story-count" aria-live="polite" data-noshot>{i + 1} / {cards.length}</span>
          {year && <span className="only-shot" aria-hidden="true">{year}</span>}
        </p>
      </div>
    </div>
  );
}
