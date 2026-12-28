// The "after the story" extras on the ready screen: friend match by code, and a note to next year's you.
import { useMemo, useState } from 'react';
import { track } from '../analytics/ga';
import { decodeFriend, encodeFriend, matchFriends } from '../engine/friend';
import type { YearMeasures } from '../engine/measure';
import { personality } from '../engine/personality';
import { getCapsule, setCapsule } from '../story/local';
import './Comeback.css';

export function FriendMatch({ m, name }: { m: YearMeasures; name: string }) {
  const p = useMemo(() => personality(m), [m]);
  const [myName, setMyName] = useState(name);
  const [their, setTheir] = useState('');
  const [copied, setCopied] = useState(false);
  const code = encodeFriend(m, p, myName);
  const mine = decodeFriend(code)!;
  const friend = their.trim() ? decodeFriend(their) : null;
  const result = friend ? matchFriends(mine, friend) : null;
  const share = `Let's see how alike we are on Instagram 👀 My Social Gather code: ${code}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* clipboard blocked */ }
    track('friend_code_copied', {});
  };
  if (p.confidence < 0.35) return null;
  return (
    <section className="cb">
      <h2>Compare with a friend</h2>
      <p className="cb-sub">Send your code. Your friend enters it after their own story. The code only holds your type and six scores, nothing else.</p>
      <div className="code-row">
        <code>{code}</code>
        <button className="btn-ghost" onClick={copy}>{copied ? 'Copied ✓' : 'Copy'}</button>
        <a className="btn-ghost" href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noreferrer" onClick={() => track('friend_code_whatsapp', {})}>WhatsApp</a>
      </div>
      <label className="cb-small">Name on your code <input value={myName} maxLength={12} onChange={(e) => setMyName(e.target.value)} placeholder="optional" /></label>
      <label className="cb-label" htmlFor="friend-code">Got a friend's code?</label>
      <input id="friend-code" className="cb-input" value={their} onChange={(e) => setTheir(e.target.value)} placeholder="SG-…" spellCheck={false} autoComplete="off" />
      {their.trim() && !friend && <p className="cb-small">That code doesn't look right. Check for a missing letter.</p>}
      {result && friend && (
        <div className="match">
          <p className="match-pct">{result.percent}%</p>
          <p className="match-who">You and {friend.name || 'your friend'}</p>
          <p className="match-line">{result.line}</p>
          {result.same.length > 0 && <p className="cb-small">You're {result.same.join(', ')}.</p>}
          {result.differ && <p className="cb-small">Biggest difference: {result.differ}.</p>}
          <p className="cb-small">{friend.name || 'They'} {friend.name ? 'is' : 'are'} {result.friendType}.</p>
        </div>
      )}
    </section>
  );
}

export function TimeCapsule({ user, year }: { user: string; year: number }) {
  const [text, setText] = useState(() => {
    const c = getCapsule(user);
    return c && c.year === year ? c.text : '';
  });
  const [saved, setSaved] = useState(false);
  const save = () => {
    setCapsule(user, { year, text: text.trim(), savedAt: Date.now() });
    setSaved(true);
    track('capsule_saved', {});
  };
  return (
    <section className="cb">
      <h2>A note to next year's you</h2>
      <p className="cb-sub">Write one line. It stays in this browser, and it opens your story next year.</p>
      <textarea className="cb-input" rows={2} maxLength={140} value={text} onChange={(e) => { setText(e.target.value); setSaved(false); }} placeholder="Will I still be in my gym era?" />
      <div className="code-row">
        <button className="btn-primary" disabled={!text.trim()} onClick={save}>{saved ? 'Saved ✓' : 'Seal it'}</button>
        <span className="cb-small">{text.length}/140</span>
      </div>
    </section>
  );
}
