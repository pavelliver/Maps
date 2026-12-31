/**
 * npm run maps               builds every finished map, checks every record, writes the report
 * npm run maps -- --samples  also draws one trial map per region (out/samples.png)
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, existsSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { allCandidates } from './candidates.ts';
import { readRecords } from './lib/cliopatria.ts';
import { checkKnown, checkMap } from './lib/known.ts';
import { plate, regions } from './lib/plate.ts';
import { problems, readEvents, readMaps, type MapRecord } from './lib/records.ts';
import { fetchSources } from './lib/sources.ts';

export const OUT = 'out/maps';
type Job = { map: MapRecord } | { sample: string; year: number };
type Done = { id: string; bytes: number; notes: string[]; svg?: string };

async function runJobs(jobs: Job[]): Promise<Done[]> {
  if (!jobs.length) return [];
  const n = Math.min(4, availableParallelism(), jobs.length); let next = 0; const out: Done[] = [];
  await Promise.all(Array.from({ length: n }, () => new Promise<void>((ok, fail) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { worker: true } });
    const give = () => { if (next < jobs.length) w.postMessage(jobs[next++]); else { w.postMessage(null); ok(); } };
    w.on('message', (d: Done | 'ready') => { if (d !== 'ready') out.push(d); give(); });
    w.on('error', fail);
  })));
  return out;
}

if (!isMainThread && workerData?.worker) {
  const { cutRegion } = await import('./lib/cut.ts'), { previewSvg } = await import('./lib/preview.ts'), { cutScan, fetchScan } = await import('./lib/scan.ts');
  const names: Record<string, string> = existsSync('content/names.json') ? JSON.parse(readFileSync('content/names.json', 'utf8')) : {};
  const records = readRecords();
  parentPort!.on('message', async (job: Job | null) => {
    if (!job) { parentPort!.close(); return; }
    if ('sample' in job) {
      const r = regions().find((x) => x.id === job.sample)!, { file, report } = cutRegion(r, job.year, records);
      parentPort!.postMessage({ id: `${r.id} ${job.year}`, bytes: report.bytes, notes: [], svg: previewSvg(file, 560, `${r.title}, drawing of ${job.year}`) } satisfies Done);
      return;
    }
    const m = job.map, notes: string[] = [];
    if (m.scan) {
      const { path } = await fetchScan(m.scan.url, m.scan.sha256);
      const d = await cutScan(m, path, OUT);
      parentPort!.postMessage({ id: m.id, bytes: d.bytes, notes } satisfies Done); return;
    }
    const r = regions().find((x) => x.id === m.region); if (!r) throw new Error(`${m.id}: unknown region ${m.region}`);
    const { projection, side } = plate(r);
    notes.push(...checkMap(records, m.drawn!, m.firstYear, m.lastYear, (lon, lat) => { const p = projection([lon, lat]); return !!p && p[0] >= 0 && p[1] >= 0 && p[0] <= side && p[1] <= side; }));
    const { file, report } = cutRegion(r, m.drawn!, records, (raw) => { const n = names[raw]; if (!n) { const t = `state "${raw}" has no neutral name`; if (!notes.includes(t)) notes.push(t); } return n ?? raw; });
    const text = JSON.stringify(file);
    mkdirSync(OUT, { recursive: true }); writeFileSync(`${OUT}/${m.files.map}`, text);
    parentPort!.postMessage({ id: m.id, bytes: report.bytes, notes } satisfies Done);
  });
  parentPort!.postMessage('ready');
}

if (isMainThread && import.meta.main) {
  const start = Date.now(), say = (t: string) => console.log(`${((Date.now() - start) / 1000).toFixed(1).padStart(5)} s  ${t}`);
  await fetchSources(); say('sources are complete and unchanged');
  const maps = readMaps(), events = readEvents(), wrong = problems(maps, events);
  const { enough, printReport, regionBoxes } = await import('./report.ts');
  rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });

  const jobs: Job[] = maps.map((map) => ({ map }));
  const samples = process.argv.includes('--samples');
  const [candidates, built] = await Promise.all([allCandidates(), runJobs(jobs)]);
  for (const d of built) wrong.push(...d.notes.map((n) => `${d.id}: ${n}`));
  say(`${built.length} maps built, ${candidates.length} region candidates found`);
  const records = readRecords(), found = checkKnown(readRecords(false), 2024), left = checkKnown(records, 2024);
  say(`known places: ${found.length} errors in the raw data, ${left.length} after repairs; maps that would show one are refused`);
  const dropped = existsSync('content/dropped.json') ? JSON.parse(readFileSync('content/dropped.json', 'utf8')) : [];
  const boxes = regionBoxes(candidates, maps, records, dropped), text = printReport(boxes, maps);
  writeFileSync('out/report.md', text); console.log('\n' + text);
  if (!enough(boxes)) wrong.push('a box has fewer than one and a half times the region candidates it needs');

  if (samples) {
    const sharp = (await import('sharp')).default, list = regions().map((r) => { const c = candidates.filter((x) => x.region === r.id); return { sample: r.id, year: c[Math.floor(c.length * 0.62)].drawn }; });
    const done = (await runJobs(list)).sort((a, b) => a.id.localeCompare(b.id)), cols = 6, px = 570;
    await sharp({ create: { width: cols * px, height: Math.ceil(done.length / cols) * px, channels: 3, background: '#ffffff' } })
      .composite(await Promise.all(done.map(async (d, i) => ({ input: await sharp(Buffer.from(d.svg!)).png().toBuffer(), left: (i % cols) * px, top: Math.floor(i / cols) * px })))).png().toFile('out/samples.png');
    say(`${done.length} trial maps drawn, largest ${Math.round(Math.max(...done.map((d) => d.bytes)) / 1024)} KB before compression`);
  }
  if (wrong.length) { console.error(`\n${wrong.length} problems:\n- ${wrong.join('\n- ')}`); process.exit(1); }
  say(`everything passed (${createHash('sha1').update(JSON.stringify(maps)).digest('hex').slice(0, 8)})`);
}
