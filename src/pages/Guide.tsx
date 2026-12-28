import { useState } from 'react';

const EXPORT_PAGE = 'https://accountscenter.instagram.com/info_and_permissions/dyi/';

/** How to download an Instagram export, for phone or computer. Plain steps, no jargon. */
/** tomorrow at 7 PM on the user's own clock, as YYYYMMDDTHHMMSS */
function tomorrowEvening(hour: number, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const p = (x: number) => String(x).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(hour)}${p(minute)}00`;
}
const REMINDER = { title: 'Is my Instagram export ready?', text: 'Look for an email from Instagram, or check Available downloads on the export page. The file is only there for 4 days. Then open it in Social Gather.' };
const pageLink = () => (location.protocol.startsWith('http') ? ` ${location.origin}${location.pathname}` : '');
const googleCalendar = () => `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(REMINDER.title)}&details=${encodeURIComponent(REMINDER.text + pageLink())}&dates=${tomorrowEvening(19)}/${tomorrowEvening(19, 15)}`;
function calendarFile() {
  const esc = (s: string) => s.replace(/([,;])/g, '\\$1');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Social Gather//EN', 'BEGIN:VEVENT', `UID:${Date.now()}@social-gather`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${tomorrowEvening(19)}`, `DTEND:${tomorrowEvening(19, 15)}`,
    `SUMMARY:${esc(REMINDER.title)}`, `DESCRIPTION:${esc(REMINDER.text + pageLink())}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(REMINDER.title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'instagram-export-reminder.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function Guide({ open, onToggle, onDemo }: { open: boolean; onToggle(open: boolean): void; onDemo(): void }) {
  const [on, setOn] = useState<'phone' | 'computer'>(() => (matchMedia('(pointer: coarse)').matches ? 'phone' : 'computer'));
  return (
    <details className="guide" id="guide" open={open} onToggle={(e) => onToggle((e.target as HTMLDetailsElement).open)}>
      <summary>
        <span>How do I get my Instagram export?</span>
        <small>2 minutes of tapping, then a wait. Instagram emails you when it's ready</small>
      </summary>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={on === 'phone'} className={on === 'phone' ? 'is-on' : ''} onClick={() => setOn('phone')}>On my phone</button>
        <button role="tab" aria-selected={on === 'computer'} className={on === 'computer' ? 'is-on' : ''} onClick={() => setOn('computer')}>On a computer</button>
      </div>
      <ol className="guide-steps">
        {on === 'phone' ? (
          <>
            <li>In the Instagram app, go to your profile, tap <b>☰</b>, then <b>Accounts Centre</b>.</li>
            <li>Tap <b>Your information and permissions</b>, then <b>Export your information</b>. (Some phones still say <b>Download your information</b>.)</li>
          </>
        ) : (
          <li>Open <a href={EXPORT_PAGE} target="_blank" rel="noreferrer">Instagram's download page</a> and log in.</li>
        )}
        <li>Tap <b>Create export</b> and pick your Instagram account.</li>
        <li>Choose <b>Export to device</b>, keep all your information selected, and set:
          <span className="settings">
            <span>Date range <b>All time</b></span>
            <span>Format <b>JSON</b></span>
            <span>Media quality <b>Low</b></span>
          </span>
        </li>
        <li>Tap <b>Start export</b>. Instagram emails you when it's ready: often within hours, sometimes a few days.</li>
        <li>Download the zip within <b>4 days</b>, before Instagram removes it{on === 'phone' ? ' (a big file is easier on a computer)' : ''}, and open it here. Don't unzip it.</li>
      </ol>
      <div className="wait">
        <p><b>Asked for it? Now the boring part.</b> Get a nudge tomorrow at 7 PM, so you don't miss the 4 days.</p>
        <div className="wait-row">
          <a className="btn-ghost" href={googleCalendar()} target="_blank" rel="noreferrer">Google Calendar</a>
          <button className="btn-ghost" onClick={calendarFile}>Other calendar</button>
          <button className="linkish" onClick={onDemo}>Watch the demo while you wait</button>
        </div>
      </div>
      <p className="guide-note">
        <b>Why All time?</b> It unlocks year-vs-year comparisons, your oldest friendship and every year since you joined.
        A shorter range works too. <b>Change the format to JSON:</b> Instagram picks HTML by itself, and we can't read that one.
        Menu names can change a little as Instagram updates its app.
      </p>
    </details>
  );
}
