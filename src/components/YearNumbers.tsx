import type { YearMeasures } from '../engine/measure';

const hour = (h: number) => (h === 0 ? '12 AM' : h < 12 ? `${h} AM` : h === 12 ? '12 PM' : `${h - 12} PM`);
const pct = (x: number) => `${Math.round(x * 100)}%`;
const n = (x: number) => x.toLocaleString('en-IN');
const date = (t: number) => new Date(t).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });

/** Temporary debug view (Part 2): the measured numbers in plain words, to check them on real exports. */
export function YearNumbers({ m }: { m: YearMeasures }) {
  const t = m.totals;
  const rows: Array<[string, string]> = [
    ['Covered', `${m.days} days, active on ${m.activeDays}, longest streak ${m.longestStreak} days`],
    ['Took in', `${n(t.likes)} likes, ${n(t.saves)} saves (${m.saveRatio} saves per like)`],
    ['Made', `${n(t.posts)} posts, ${n(t.stories)} stories, ${n(t.reels)} reels, ${n(t.comments)} comments`],
    ['Messages', `${n(t.messagesSent)} sent, ${n(t.messagesReceived)} received, ${n(t.reelsSent)} reels sent`],
    ['Clock', m.chronotype ? `${m.chronotype.label}: busiest around ${hour(m.chronotype.peakHour)}, quietest around ${hour(m.chronotype.quietHour)}, ${pct(m.chronotype.nightShare)} between 10 PM and 4 AM` : 'Not enough activity'],
    ['Months', m.peakMonth ? `Busiest ${m.peakMonth.m} (${n(m.peakMonth.n)})${m.quietMonth ? `, quietest ${m.quietMonth.m} (${n(m.quietMonth.n)})` : ''}` : '-'],
    ['Topics', m.topics.top.length ? m.topics.top.slice(0, 5).map((x) => `${x.label} ${pct(x.share)}`).join(', ') : 'None found'],
    ['Topic spread', `${m.topics.distinct} topics, spread ${m.topics.diversity}, ${pct(m.topics.coverage)} of likes and saves have a topic`],
    ['Creators', `${n(m.creators.unique)} different, top 5 got ${pct(m.creators.top5Share)} of likes${m.creators.loyal ? `, most loyal: @${m.creators.loyal.handle} (${m.creators.loyal.months} months)` : ''}`],
    ['New creators', m.creators.discoveryReliable ? `${n(m.creators.discovered)} discovered this year` : `${n(m.creators.discovered)} (not reliable: the export starts too close to this year)`],
    ['Saved folders', m.folders.count ? `${m.folders.count} folders, ${pct(m.folders.sortedShare)} of this year's saves sorted, biggest "${m.folders.biggest?.name}" (${m.folders.biggest?.items}), ${m.folders.abandoned} abandoned` : 'No folders'],
    ['Chats', `${m.chats.active} active, ${m.chats.groups} groups (${pct(m.chats.groupShare)} of messages), you started ${m.chats.starts.mine} of ${m.chats.starts.all} conversations`],
    ['Top chats', m.chats.top.map((c) => `${c.name} ${pct(c.share)}`).join(', ') || '-'],
    ['Reply speed', m.chats.replyMinutes.me !== null ? `You: ${Math.round(m.chats.replyMinutes.me)} min, them: ${Math.round(m.chats.replyMinutes.them ?? 0)} min (median)` : '-'],
    ['Oldest friendship', m.oldestFriend ? `${m.oldestFriend.name}, since ${date(m.oldestFriend.since)} (${m.oldestFriend.years} years, ${n(m.oldestFriend.messagesThisYear)} messages this year)` : 'None found'],
    ['Soundtrack', m.soundtrack ? `${m.soundtrack.songs.length} songs${m.soundtrack.topArtist ? `, top artist ${m.soundtrack.topArtist.name}` : ''}${m.soundtrack.datedThisYear ? '' : ' (no dates this year, showing all)'}` : 'No saved songs'],
    ['Searches', m.searches.top.slice(0, 5).map((s) => s.text).join(', ') || '-'],
  ];
  return (
    <div className="numbers">
      <table>
        <tbody>
          {rows.map(([k, v]) => (
            <tr key={k}><th>{k}</th><td>{v}</td></tr>
          ))}
        </tbody>
      </table>
      <details>
        <summary>All numbers (JSON)</summary>
        <pre>{JSON.stringify(m, null, 1)}</pre>
      </details>
    </div>
  );
}
