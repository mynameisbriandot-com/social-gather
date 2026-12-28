import { useEffect, useMemo, useRef, useState } from 'react';
import { track } from '../analytics/ga';
import { ReadResult } from '../components/ReadResult';
import { Player } from '../story/Player';
import { buildCards } from '../story/cards';
import { localTz, measureYear, readFiles } from '../ingest/client';
import type { ToWorker } from '../ingest/worker';
import type { InterestYear, YearMeasures } from '../engine/measure';
import type { IngestReport, Progress } from '../ingest/types';
import { Guide } from './Guide';
import { TESTING, VERSION } from '../version';
import { TesterFeedback } from '../components/TesterFeedback';
import { FriendMatch, TimeCapsule } from '../components/Comeback';
import { getCapsule, markYearSeen, yearsSeen } from '../story/local';
import type { Extras } from '../story/cards';
import { art, type Stitched } from '../art/art';
import { PHOTO_LICENCE, PHOTOS } from '../art/credits';
import { Hero, Note, Slip, Stitch, StitchIn, Strip } from '../art/parts';
import cardStack from './cards/stack.webp';
import cardTopic from './cards/topic.webp';
import cardTwin from './cards/twin.webp';
import '../story/story.css';
import './Home.css';

/** what went wrong, in plain words, and what to do next */
const HELP: Record<string, { title: string; fix: string }> = {
  html: { title: 'This export is in HTML format.', fix: 'Download it again and choose JSON as the format. The steps are below.' },
  media_only: { title: 'This zip only has photos and videos.', fix: 'Instagram split your export into parts. Choose all the zip files together.' },
  empty: { title: "We couldn't find any Instagram activity in this file.", fix: "Make sure it's the zip Instagram gave you. Its name starts with \"instagram-\"." },
  unknown: { title: "This doesn't look like an Instagram export.", fix: "Make sure it's the zip Instagram gave you. Its name starts with \"instagram-\"." },
  zip: { title: "This zip couldn't be opened.", fix: 'It may still be downloading, or the download was cut short. Wait for it to finish and try again.' },
};

type View = 'ready' | 'story' | 'numbers';
// The phone's back button moves one step back inside the app (story → ready screen → home) instead of leaving it.
const DEPTH: Record<View, number> = { ready: 1, story: 2, numbers: 2 };
const here = () => (history.state as { sg?: View } | null)?.sg;

const INSIDE: Array<[Stitched, string]> = [
  ['heart', 'Your year in numbers'], ['travel', 'Your top interests'], ['talk', 'Your people'], ['owl', 'Night owl or early bird'], ['calendar', 'How you changed'],
  ['trophy', 'Your personality type'], ['clapper', 'Your screen twin'], ['thumb', 'The case against your thumb'], ['eye', "Instagram's file on you"], ['star', 'Predictions for next year'],
];

/** shown while the export is read; a new one every few seconds, for big exports */
const READING = [
  'Your thumb has some explaining to do…',
  'Digging past the memes to find the real you…',
  'Counting every double tap. Yes, that one too.',
  'Finding out who really texts first…',
  'Looking for the friend who has been here longest…',
  'Asking your saved posts if they still have hope…',
];

export function Home() {
  const input = useRef<HTMLInputElement>(null);
  const folder = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [report, setReport] = useState<IngestReport | null>(null);
  const [measures, setMeasures] = useState<YearMeasures | null>(null);
  const [prev, setPrev] = useState<YearMeasures | null>(null);
  const [interests, setInterests] = useState<InterestYear[]>([]);
  const [view, setView] = useState<View>('ready');
  const [error, setError] = useState<{ code: string; message: string } | null>(null);
  const [demo, setDemo] = useState(false);
  /** they have opened their own story at least once, so they can say what they think of it */
  const [watched, setWatched] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  /** the year being worked out after a year button was tapped */
  const [pendingYear, setPendingYear] = useState<number | null>(null);
  const [yearError, setYearError] = useState(false);
  // years already worked out for this export: switching back to one is instant
  const yearCache = useRef(new Map<number, { m: YearMeasures; p: YearMeasures | null }>());
  const wantedYear = useRef<number | null>(null);
  const [touch] = useState(() => matchMedia('(pointer: coarse)').matches);

  // come-back extras live in this browser only, and never for the demo. Worked out once per year shown,
  // before anything new is saved, so last year's challenges are checked against what was saved then.
  const user = report?.meta.username ?? '';
  const latest = report?.years.filter((r) => r.n >= 20)[0]?.year ?? measures?.year;
  const extras = useMemo<Extras>(() => {
    if (!measures || demo || !report) return {};
    return {
      capsule: getCapsule(user),
      // challenges are switched off for now (Klaus, 22 Dec); the engine stays in engine/challenges.ts
      past: null,
      next: [],
      visits: new Set([...yearsSeen(user), new Date().getFullYear()]).size,
    };
  }, [measures, demo, report, user, latest]);

  const clear = () => { setReport(null); setDemo(false); setView('ready'); setPendingYear(null); setYearError(false); };
  /** open a screen on top of the current one, so "back" returns here */
  const open = (v: View) => { if (here() !== v) history.pushState({ sg: v }, ''); setView(v); };
  const back = () => { if (here() && here() !== 'ready') history.back(); else setView('ready'); };
  const reset = () => { const h = here(); if (h) history.go(-DEPTH[h]); clear(); };
  useEffect(() => {
    history.scrollRestoration = 'manual';
    // left over from before a reload: nothing is open any more
    if (here()) history.replaceState(null, '');
    const pop = () => { const h = here(); if (h) setView(h); else clear(); };
    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  }, []);

  const start = (msg: ToWorker, isDemo: boolean) => {
    setError(null);
    setReport(null);
    setDemo(isDemo);
    setProgress({ step: 'opening', done: 0, total: 1 });
    yearCache.current.clear();
    wantedYear.current = null;
    readFiles(msg, {
      onProgress: setProgress,
      onMeasures: (m, p) => {
        yearCache.current.set(m.year, { m, p });
        if (wantedYear.current !== null && wantedYear.current !== m.year) return; // they already picked another year
        setMeasures(m); setPrev(p); setPendingYear(null);
      },
      onDone: (r, _year, m, p, iy) => {
        setInterests(iy);
        yearCache.current.set(m.year, { m, p });
        setProgress(null);
        setReport(r);
        setMeasures(m);
        setPrev(p);
        // the demo goes straight into the story; a real export gets the "ready" screen first
        open('ready');
        if (isDemo) open('story');
        window.scrollTo(0, 0);
        track(isDemo ? 'demo_started' : 'export_read', isDemo ? {} : { seconds: Math.round(r.ms / 1000) });
      },
      onError: (code, message) => {
        setProgress(null);
        setError({ code, message });
        track('export_error', { code });
      },
    });
  };

  const take = (list: FileList | null) => {
    if (!list || !list.length) return;
    const files = Array.from(list);
    // Only a count goes to analytics, never names, sizes or contents.
    track('export_selected', { files: files.length });
    start({ kind: 'zips', files, tz: localTz() }, false);
  };
  const takeFolder = (list: FileList | null) => {
    if (!list || !list.length) return;
    const items = Array.from(list).map((file) => ({ path: file.webkitRelativePath || file.name, file }));
    track('export_selected', { files: -1 });
    start({ kind: 'folder', items, tz: localTz() }, false);
  };
  const pickYear = (y: number) => {
    if (y === measures?.year && pendingYear === null) return;
    setYearError(false);
    wantedYear.current = y;
    const hit = yearCache.current.get(y);
    if (hit) { setMeasures(hit.m); setPrev(hit.p); setPendingYear(null); track('year_switched', {}); return; }
    if (measureYear(y, localTz())) { setPendingYear(y); track('year_switched', {}); }
    else setYearError(true);
  };
  const tryDemo = () => start({ kind: 'demo', tz: localTz() }, true);
  const showGuide = () => { setGuideOpen(true); requestAnimationFrame(() => document.getElementById('guide')?.scrollIntoView({ behavior: 'smooth', block: 'start' })); };

  const pct = progress ? Math.round(progress.step === 'files' ? (progress.done / progress.total) * 50 : progress.step === 'messages' ? 50 + (progress.done / Math.max(1, progress.total)) * 50 : progress.step === 'done' ? 100 : 2) : 0;
  const busy = progress !== null;
  const [line, setLine] = useState(0);
  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setLine((k) => k + 1), 2600);
    return () => { clearInterval(t); setLine(0); };
  }, [busy]);
  const stage = progress?.step === 'messages' ? 2 : progress?.step === 'files' ? 1 : 0;

  const header = (
    <header className="top">
      <button className="brand-btn" onClick={reset} aria-label="Social Gather home">
        <Stitch s="thumb" w={34} r={-6} />
        <span className="brand">Social Gather</span>
      </button>
    </header>
  );

  if (report) {
    const years = report.years.filter((r) => r.n >= 20);
    const cards = measures ? buildCards(measures, user, prev, years, { ...extras, interests, spanDays: report.range ? (report.range.to - report.range.from) / 86_400_000 : undefined, sinceJoining: !!report.range && report.meta.joined > 0 && report.range.from - report.meta.joined < 45 * 86_400_000 }) : [];
    const play = () => {
      if (measures && !demo) {
        markYearSeen(user, new Date().getFullYear());
      }
      open('story');
      setWatched(true);
      track('story_started', {});
    };
    return (
      <main className="home">
        {header}
        {view === 'numbers' ? (
          <>
            <button className="linkish" onClick={back}>← Back</button>
            <ReadResult report={report} measures={measures} onYear={pickYear} onReset={reset} />
          </>
        ) : (
          <section className="ready">
            <div className="ready-art band">
              <Hero h={262} seed={23} band={[92, 76, 206, 190]} sun={[50, 54]} photos={[{ p: 'cassette', x: -138, y: 40, w: 276, r: -4, mid: true }]} />
              <p className="ready-tape" aria-hidden="true">{pendingYear ?? measures?.year}</p>
            </div>
            <p className="ready-kicker">{demo ? 'Demo' : 'Ready'}</p>
            <h1>
              {demo ? <>That was a made-up person's {measures?.year}.</> : pendingYear ? <>Getting your {pendingYear} ready…</> : <>Your {measures?.year} is ready{report.meta.username ? <>, <span className="accent">@{report.meta.username}</span></> : ''}.</>}
            </h1>
            {demo ? (
              <>
                <button className="btn-primary btn-xl" onClick={() => open('story')}>Watch the demo again</button>
                <p className="ready-note">Yours will be about you: your people, your interests, your type.</p>
                {measures && <FriendMatch m={measures} name="Ananya" />}
                <div className="ready-links">
                  <button className="linkish" onClick={reset}>Use my own export</button>
                  <button className="linkish" onClick={() => { reset(); showGuide(); }}>How do I get my export?</button>
                </div>
              </>
            ) : (
              <>
                <button className="btn-primary btn-xl" disabled={!measures || pendingYear !== null} onClick={play}>
                  {pendingYear ? 'One moment…' : `Play my ${measures?.year ?? ''} story`}
                </button>
                {years.length > 1 && (
                  <div className="ready-years" role="group" aria-label="Pick a year">
                    <span>Years in your export:</span>
                    {years.map((r) => {
                      const on = pendingYear ? r.year === pendingYear : r.year === measures?.year;
                      return (
                        <button key={r.year} aria-pressed={on} className={`${on ? 'is-on' : ''} ${r.year === pendingYear ? 'is-loading' : ''}`} onClick={() => pickYear(r.year)}>{r.year}</button>
                      );
                    })}
                  </div>
                )}
                {yearError && <p className="error" role="alert">This export needs to be opened again to switch years. <button className="linkish" onClick={reset}>Open it again</button></p>}
                <p className="ready-note">Everything was worked out on this device. Nothing was uploaded.</p>
                <div className="ready-links">
                  <button className="linkish" onClick={() => open('numbers')}>Check the numbers</button>
                  <button className="linkish" onClick={reset}>Use another export</button>
                </div>
                {TESTING && watched && measures && <TesterFeedback report={report} m={measures} slides={cards.map((c) => c.id)} />}
                {measures && <FriendMatch m={measures} name={report.meta.fullName.split(/\s+/)[0] || ''} />}
                {measures && measures.year === latest && <TimeCapsule user={user} year={measures.year} />}
              </>
            )}
          </section>
        )}
        {view === 'story' && measures && (
          <Player key={`${demo}-${measures.year}`} cards={cards} fileName={demo ? 'social-gather-demo' : `social-gather-${measures.year}`} year={measures.year} onClose={back} />
        )}
      </main>
    );
  }

  const help = error ? HELP[error.code] ?? { title: 'Something went wrong while reading this file.', fix: error.message } : null;

  return (
    <main className="home">
      {header}

      <section className="intro">
        <div className="intro-text">
          <h1>
            Spotify Wrapped told you your music taste.{' '}
            <span className="accent">We tell you why your thumb needs a lawyer.</span>
          </h1>
          <p className="lead">
            <strong>Your Instagram year, told as a story.</strong>
            <br />
            Your personality type, your people, your screen twin and the habits you never noticed. Made from your own
            Instagram export, right here on your device.
          </p>
          <div className="cta">
            <button className="btn-primary btn-lg" disabled={!!progress} onClick={() => input.current?.click()}>
              Open my export
            </button>
            <button className="btn-ghost btn-lg" disabled={!!progress} onClick={tryDemo}>
              Try a demo
            </button>
          </div>
          <p className="cta-sub">
            No export yet? <button className="linkish" onClick={showGuide}>Here's how to get it</button>
          </p>
        </div>
        <div className="fan" aria-hidden="true">
          <img src={cardTwin} alt="" width={540} height={960} />
          <img src={cardStack} alt="" width={540} height={960} />
          <img src={cardTopic} alt="" width={540} height={960} />
        </div>
      </section>

      <div
        className={`drop ${dragging ? 'is-dragging' : ''} ${progress ? 'is-busy' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); take(e.dataTransfer.files); }}
      >
        {progress ? (
          <div className="progress" role="status" aria-live="polite">
            <p className="drop-title">{demo ? 'Making up a person…' : READING[line % READING.length]}</p>
            <div className="progress-bar"><span style={{ width: `${pct}%` }} /></div>
            <ol className="stages">
              {['Breaking the seal', 'Questioning your thumb', 'Finding your people'].map((s, k) => (
                <li key={s} className={k < stage ? 'done' : k === stage ? 'now' : ''}>{s}</li>
              ))}
            </ol>
            <p className="drop-sub">Big years take a few seconds. Nothing is uploaded, it all happens on this device.</p>
          </div>
        ) : (
          <>
            <img className="drop-chest" src={art('chest-c')} alt="" />
            <p className="drop-title">{touch ? 'Open your export zip' : 'Drop your export zip here'}</p>
            <p className="drop-sub">
              {touch ? 'Tap' : 'or'} <button className="linkish" onClick={() => input.current?.click()}>choose the file</button>.
              Got several zip files? Choose them all together. Already unzipped?{' '}
              <button className="linkish" onClick={() => folder.current?.click()}>Choose the folder</button>.
            </p>
          </>
        )}
        <input ref={input} type="file" accept=".zip,application/zip" multiple hidden onChange={(e) => { take(e.target.files); e.target.value = ''; }} />
        <input ref={folder} type="file" hidden multiple {...{ webkitdirectory: '' }} onChange={(e) => { takeFolder(e.target.files); e.target.value = ''; }} />
        {help && (
          <div className="error" role="alert">
            <p><b>{help.title}</b> {help.fix}</p>
            <p className="error-actions">
              <button className="linkish" onClick={showGuide}>Show me how to download it</button>
              <button className="linkish" onClick={tryDemo}>Try the demo instead</button>
            </p>
          </div>
        )}
      </div>

      <ul className="trust">
        <Slip as="li" seed={61} r={-0.8}><Stitch s="lock" w={44} /><div><strong>Stays on your device.</strong> Your export is read in this browser tab. Nothing is uploaded. Honestly, we didn't want it.</div></Slip>
        <Slip as="li" seed={62} r={0.6}><Stitch s="ghost" w={44} /><div><strong>No account, no login.</strong> Close the tab and it's all gone.</div></Slip>
        <Slip as="li" seed={63} r={-0.5}><b className="rupee">₹0</b><div><strong>Free.</strong> No catch. We checked. Twice.</div></Slip>
      </ul>

      <section className="punch band" aria-label="Why you'll want to see it">
        <div>
          <Note seed={64} r={-2.2}>Instagram has been watching you for years. <b>Time to return the favour.</b></Note>
          <Note seed={65} r={1.4} yellow>Find out how many Burj Khalifas you scrolled this year. <b>Yes, that's a real unit now.</b></Note>
          <Note seed={66} r={-1}>We never see your data. <b>Which is good, because honestly? Yikes.</b></Note>
        </div>
        <Strip />
      </section>

      <section className="inside">
        <h2>What's in your story</h2>
        <div className="inside-list">
          {INSIDE.map(([s, x]) => <span key={x}><StitchIn s={s} w={62} h={54} />{x}</span>)}
        </div>
      </section>

      <Guide open={guideOpen} onToggle={setGuideOpen} onDemo={tryDemo} />

      <section className="faq">
        <h2>Questions</h2>
        <details><summary>Is it really private?</summary><p>Yes. The app runs in your browser and reads the zip on your device. Your messages, likes and names never leave it. If you allow analytics, we only count things like "a story was played", never what's in your export.</p></details>
        <details><summary>My export is 300 MB. Will it work?</summary><p>Yes. Only the text parts are read, not your photos and videos, so even big exports take a few seconds. Choosing "Low" media quality makes the download smaller.</p></details>
        <details><summary>Which date range should I pick?</summary><p>"All time" gives the full story: how you changed since last year, every year since you joined and your oldest friendship. "Last year" works too, with fewer cards.</p></details>
        <details><summary>Is this made by Instagram?</summary><p>No. Social Gather is independent and not affiliated with Instagram, Meta or Spotify.</p></details>
      </section>

      <footer className="foot">
        Version: {VERSION}. Not affiliated with Instagram, Meta or Spotify. Export reader adapted from{' '}
        <a href="https://github.com/salmanfaraj06/afterscroll" target="_blank" rel="noreferrer">afterscroll</a>{' '}
        (MIT).
        <details>
          <summary>Photo credits</summary>
          <p>
            Photos cut out and recoloured by us, used under <a href={PHOTO_LICENCE} target="_blank" rel="noreferrer">CC BY 2.0</a>:{' '}
            {PHOTOS.map(([what, who, link], k) => <span key={what}>{k > 0 && ', '}{what} by <a href={link} target="_blank" rel="noreferrer">{who}</a></span>)}. Rocket: SpaceX, public domain.
          </p>
        </details>
      </footer>
    </main>
  );
}
