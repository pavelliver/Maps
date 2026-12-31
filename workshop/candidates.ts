import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { findCandidates, rowCache, type Candidate } from './lib/candidates.ts';
import { readRecords } from './lib/cliopatria.ts';
import { landTest } from './lib/land.ts';
import { regions } from './lib/plate.ts';
import { CACHE, sources } from './lib/sources.ts';

/** Regions are shared out over the processors; each worker reads the data once. */
export async function allCandidates(): Promise<Candidate[]> {
  // The answer depends on these files only, so it is kept until one of them changes.
  const h = createHash('sha256').update(JSON.stringify(sources().map((s) => s.sha256)));
  for (const f of ['../content/regions.json', '../content/repairs.json', 'lib/candidates.ts', 'lib/cliopatria.ts', 'lib/plate.ts', 'lib/land.ts']) h.update(readFileSync(new URL(f, import.meta.url)));
  const kept = new URL(`candidates-${h.digest('hex').slice(0, 16)}.json`, CACHE);
  if (existsSync(kept)) return JSON.parse(readFileSync(kept, 'utf8'));
  const n = Math.min(4, availableParallelism());
  const parts = await Promise.all(Array.from({ length: n }, (_, k) => new Promise<Candidate[]>((ok, fail) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { k, n } });
    w.once('message', ok); w.once('error', fail);
  })));
  const all = parts.flat().sort((a, b) => a.region.localeCompare(b.region) || a.drawn - b.drawn);
  writeFileSync(kept, JSON.stringify(all));
  return all;
}

if (!isMainThread && workerData?.n) {
  const { k, n } = workerData, records = readRecords(), rows = rowCache(), land = landTest();
  parentPort!.postMessage(regions().filter((_, i) => i % n === k).flatMap((r) => findCandidates(r, records, rows, land)));
} else if (import.meta.main) {
  const t = Date.now(), c = await allCandidates();
  console.log(c.length, 'candidates in', ((Date.now() - t) / 1000).toFixed(1), 's');
}
