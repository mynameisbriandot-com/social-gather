// Runs in a background thread so a 300 MB export never freezes the page.
// The parsed records stay here; the page only gets progress and a small report.

import { comparable } from '../engine/compare';
import { defaultYear, interestTimeline, measure, type InterestYear, type YearMeasures } from '../engine/measure';
import { readExport } from './read';
import { reportOf } from './report';
import { fileSource, memorySource, zipSource } from './source';
import { IngestError, type ExportData, type IngestReport, type Progress } from './types';

export type ToWorker =
  | { kind: 'zips'; files: File[]; tz: string }
  | { kind: 'folder'; items: Array<{ path: string; file: File }>; tz: string }
  | { kind: 'measure'; year: number; tz: string }
  /** a made-up person, so visitors can try the story before downloading their export */
  | { kind: 'demo'; tz: string };

export type FromWorker =
  | { kind: 'progress'; progress: Progress }
  | { kind: 'done'; report: IngestReport; year: number; measures: YearMeasures; prev: YearMeasures | null; interests: InterestYear[] }
  | { kind: 'measures'; measures: YearMeasures; prev: YearMeasures | null }
  | { kind: 'error'; code: string; message: string };

let data: ExportData | null = null; // kept here for the engine; only small summaries go to the page

let post = (m: FromWorker) => postMessage(m);

/** the demo person, built on the fly (loaded only when asked for, so normal visits stay light) */
async function demoSource() {
  const [{ buildExport }, { personas }] = await Promise.all([import('../dev/fakeExport'), import('../dev/personas')]);
  const p = personas.find((x) => x.id === 'demo')!;
  return memorySource(buildExport(p).files, 'instagram-demo.ananya-2026-12-22');
}

/** this year's numbers, plus last year's when the export covers enough of it to compare */
function both(d: ExportData, year: number, tz: string) {
  const measures = measure(d, { year, tz });
  const p = measure(d, { year: year - 1, tz });
  return { measures, prev: comparable(p) ? p : null };
}

/** the reader's message handler. Normally it runs in the worker; a page opened from a saved file
 * (file://, where browsers refuse workers) runs it in the page instead, through `inPage`. */
const handle = async (e: { data: ToWorker }) => {
  const started = performance.now();
  if (e.data.kind === 'measure') {
    if (data) post({ kind: 'measures', ...both(data, e.data.year, e.data.tz) });
    return;
  }
  const tz = e.data.tz;
  try {
    post({ kind: 'progress', progress: { step: 'opening', done: 0, total: 1 } });
    const src =
      e.data.kind === 'zips'
        ? await zipSource(e.data.files, e.data.files.map((f) => f.name))
        : e.data.kind === 'demo'
          ? await demoSource()
          : fileSource(e.data.items);
    data = await readExport(src, (progress) => post({ kind: 'progress', progress }));
    const report = reportOf(data, performance.now() - started);
    const year = defaultYear(data, tz);
    post({ kind: 'done', report, year, ...both(data, year, tz), interests: interestTimeline(data, tz) });
  } catch (err) {
    const code = err instanceof IngestError ? err.code : 'unknown';
    post({ kind: 'error', code, message: err instanceof Error ? err.message : String(err) });
  }
};

// in a real worker, listen for the page; in the page fallback, `inPage` wires things up instead
if (typeof (globalThis as { WorkerGlobalScope?: unknown }).WorkerGlobalScope !== 'undefined') onmessage = handle;

export function inPage(send: (m: FromWorker) => void) {
  post = send;
  return (msg: ToWorker) => { void handle({ data: msg }); };
}
