// For the testing round: three taps and one line, turned into a message the tester sends themselves.
// Nothing is sent by the app. The whole message is shown first, and it holds no names, no messages and no topics.
import { useState } from 'react';
import type { IngestReport } from '../ingest/types';
import type { YearMeasures } from '../engine/measure';
import { VERSION } from '../version';
import './Comeback.css';

const ASK = [
  { id: 'type', q: 'Did your type and screen twin feel like you?' },
  { id: 'interests', q: 'Was your top interest right?' },
  { id: 'share', q: 'Would you post any slide on your story?' },
] as const;
const SAY = ['Yes', 'Kind of', 'No'];

/** what we need to find a bug: counts and the layout of the export, never what's in it */
export function details(report: IngestReport, m: YearMeasures, slides: string[], screen: string, browser: string): string {
  const c = report.counts;
  const shape = report.meta.collectionsShape;
  return [
    `Version: ${VERSION}`,
    `Screen: ${screen} · ${browser}`,
    `Export: ${report.years.length} year(s), read in ${(report.ms / 1000).toFixed(1)} s${report.meta.skipped.length ? `, ${report.meta.skipped.length} file(s) not opened` : ''}`,
    `Found: ${Object.entries(c).map(([k, v]) => `${k} ${v}`).join(', ')}`,
    `Collections file: ${shape?.files ? `${shape.records} records, layout ${shape.shape || 'unknown'}` : 'not in this export'}`,
    `Time: ${m.time ? `${m.time.minutesPerActiveDay} min/day (${m.time.method}, x${m.time.factor})` : 'none'} · interest signals: ${m.topics.evidence}`,
    `Slides (${slides.length}): ${slides.map((s) => s.replace(/^noticed_.*/, 'noticed')).join(', ')}`,
  ].join('\n');
}

const browserName = () => {
  const u = navigator.userAgent;
  const os = /Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iPhone' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : 'other';
  const b = /SamsungBrowser/.test(u) ? 'Samsung Internet' : /Edg\//.test(u) ? 'Edge' : /Firefox|FxiOS/.test(u) ? 'Firefox' : /Chrome|CriOS/.test(u) ? 'Chrome' : /Safari/.test(u) ? 'Safari' : 'other';
  return `${b} on ${os}`;
};

export function TesterFeedback({ report, m, slides }: { report: IngestReport; m: YearMeasures; slides: string[] }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [note, setNote] = useState('');
  const [copied, setCopied] = useState<'no' | 'yes' | 'blocked'>('no');
  const text = [
    'My Social Gather feedback',
    ...ASK.map((a) => `${a.q} ${answers[a.id] ?? '-'}`),
    `What felt wrong, boring or missing: ${note.trim() || '-'}`,
    '',
    details(report, m, slides, `${innerWidth}×${innerHeight}`, browserName()),
  ].join('\n');
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setCopied('yes'); setTimeout(() => setCopied('no'), 1500); } catch { setCopied('blocked'); }
  };
  return (
    <section className="cb">
      <h2>You're an early tester. Be brutal.</h2>
      <p className="cb-sub">Three taps and one line. Then send it to whoever gave you this link.</p>
      {ASK.map((a) => (
        <div key={a.id} className="fb-q" role="group" aria-label={a.q}>
          <span>{a.q}</span>
          <div>{SAY.map((s) => <button key={s} aria-pressed={answers[a.id] === s} className={answers[a.id] === s ? 'is-on' : ''} onClick={() => setAnswers({ ...answers, [a.id]: s })}>{s}</button>)}</div>
        </div>
      ))}
      <label className="cb-label" htmlFor="fb-note">What felt wrong, boring or missing?</label>
      <textarea id="fb-note" className="cb-input" rows={3} maxLength={600} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Slide 7 made no sense because…" />
      <div className="code-row">
        <a className="btn-primary" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a>
        <button className="btn-ghost" onClick={copy}>{copied === 'yes' ? 'Copied ✓' : 'Copy'}</button>
      </div>
      <details className="fb-see" open={copied === 'blocked' || undefined}>
        <summary>See exactly what you're sending</summary>
        <p className="cb-small">Counts only. No names, messages or interests.{copied === 'blocked' ? ' Copying was blocked, so select this text yourself.' : ''}</p>
        <pre>{text}</pre>
      </details>
    </section>
  );
}
