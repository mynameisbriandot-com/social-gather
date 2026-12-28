import type { IngestReport } from '../ingest/types';
import type { YearMeasures } from '../engine/measure';
import { Bar } from '../art/parts';
import { YearNumbers } from './YearNumbers';
import './ReadResult.css';

const LABELS: Record<string, string> = {
  likes: 'Likes', saves: 'Saves', collections: 'Saved collections', comments: 'Comments', posts: 'Posts', stories: 'Stories',
  reels: 'Reels', chats: 'Chats', messages: 'Messages', followers: 'Followers', following: 'Following', searches: 'Searches',
  savedSongs: 'Saved songs', adInterests: 'Ad interests', yourTopics: 'Your topics',
};

/** The "Check the numbers" screen: what was read from the export, for anyone who doubts a slide. */
interface Props { report: IngestReport; measures: YearMeasures | null; onYear(y: number): void; onReset(): void }

export function ReadResult({ report, measures, onYear, onReset }: Props) {
  const y = (t: number) => new Date(t).getFullYear();
  return (
    <section className="result">
      <p className="result-kicker">Export read in {(report.ms / 1000).toFixed(1)} s</p>
      <h2>
        Hi {report.meta.username ? `@${report.meta.username}` : 'there'}
        {report.range && <span className="result-range"> · {y(report.range.from)} to {y(report.range.to)}</span>}
      </h2>
      <div className="result-grid">
        {Object.entries(report.counts).map(([k, n]) => (
          <div key={k} className={`result-cell ${n ? '' : 'is-zero'}`}>
            <strong>{n.toLocaleString('en-IN')}</strong>
            <span>{LABELS[k] ?? k}</span>
          </div>
        ))}
      </div>
      {report.meta.collectionsShape && (
        <p className="result-note">
          Saved collections file: {report.meta.collectionsShape.files ? `found, ${report.meta.collectionsShape.records} records` : 'not in this export'}
          {report.meta.collectionsShape.shape ? <> · layout: <code>{report.meta.collectionsShape.shape}</code></> : null}
        </p>
      )}
      <h3>Activity per year</h3>
      <ul className="result-years">
        {report.years.map((r) => (
          <li key={r.year}>
            <span>{r.year}</span>
            <Bar t="red" size={(r.n / Math.max(...report.years.map((x) => x.n))) * 100} />
            <span className="n">{r.n.toLocaleString('en-IN')}</span>
          </li>
        ))}
      </ul>
      {measures && (
        <>
          <h3>Numbers for {measures.year}</h3>
          <div className="result-yearpick">
            {report.years.filter((r) => r.n >= 20).map((r) => (
              <button key={r.year} className={r.year === measures.year ? 'is-on' : ''} onClick={() => onYear(r.year)}>{r.year}</button>
            ))}
          </div>
          <YearNumbers m={measures} />
        </>
      )}
      {report.meta.skipped.length > 0 && <p className="result-warn">Couldn't open: {report.meta.skipped.join(', ')}</p>}
      <p className="result-note">These are the raw numbers behind your story. Nothing has left this device.</p>
      <button className="btn-ghost" onClick={onReset}>Read another export</button>
    </section>
  );
}
