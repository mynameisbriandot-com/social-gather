// The page's side of the worker.
import type { FromWorker, ToWorker } from './worker';
// inline: the worker ships inside the page, so the app also works as one saved HTML file
import ReaderWorker from './worker?worker&inline';
import type { IngestReport, Progress } from './types';
import type { InterestYear, YearMeasures } from '../engine/measure';

export interface ReadHandlers {
  onProgress(p: Progress): void;
  onDone(r: IngestReport, year: number, measures: YearMeasures, prev: YearMeasures | null, interests: InterestYear[]): void;
  onMeasures?(m: YearMeasures, prev: YearMeasures | null): void;
  onError(code: string, message: string): void;
}

/** the reader: a background worker, or the same code in the page when opened from a saved file */
let worker: { postMessage(m: ToWorker): void; terminate(): void } | null = null;

export function readFiles(msg: ToWorker, h: ReadHandlers) {
  worker?.terminate();
  const route = (m: FromWorker) => {
    if (m.kind === 'progress') h.onProgress(m.progress);
    else if (m.kind === 'done') h.onDone(m.report, m.year, m.measures, m.prev, m.interests);
    else if (m.kind === 'measures') h.onMeasures?.(m.measures, m.prev);
    else h.onError(m.code, m.message);
  };
  if (location.protocol === 'file:') {
    // browsers block workers on pages opened from disk, so read in the page (slower, but works)
    let alive = true;
    const ready = import('./worker').then(async ({ inPage }) => {
      const { configure } = await import('@zip.js/zip.js');
      configure({ useWebWorkers: false });
      return inPage((m) => { if (alive) route(m); });
    });
    worker = { postMessage: (m) => { void ready.then((send) => send(m)); }, terminate: () => { alive = false; } };
    worker.postMessage(msg);
    return;
  }
  const w = new ReaderWorker();
  w.onmessage = (e: MessageEvent<FromWorker>) => route(e.data);
  w.onerror = (e) => h.onError('unknown', e.message || 'The reader stopped unexpectedly.');
  worker = w;
  w.postMessage(msg);
}

/** numbers for another year of the export already read. Returns false when the reader is gone
 * (for example after the page code was reloaded), so the page can ask for the export again. */
export function measureYear(year: number, tz: string) {
  if (!worker) return false;
  worker.postMessage({ kind: 'measure', year, tz } satisfies ToWorker);
  return true;
}

export const localTz = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
