/** npm run maps: fetches the scans, covers printed years, cuts zoom levels, checks every record, writes the report. */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import type { GameMap } from '../rules/room.ts';
import { problems, readMaps, type MapRecord } from './lib/records.ts';
import { cutScan, fetchScan } from './lib/scan.ts';
import { fetchSources } from './lib/sources.ts';
import { printReport } from './report.ts';

const OUT = 'out/maps', start = Date.now(), say = (t: string) => console.log(`${((Date.now() - start) / 1000).toFixed(1).padStart(5)} s  ${t}`);
mkdirSync(OUT, { recursive: true });
await fetchSources();
const maps = readMaps(), wrong = problems(maps), sizes = new Map<string, number>(), shape = new Map<string, { w: number; h: number }>();
if (wrong.length) stop();

// A map is cut again only when its scan entry or the cutter has changed.
const cutter = readFileSync(new URL('lib/scan.ts', import.meta.url));
const stamp = (m: MapRecord) => createHash('sha256').update(cutter).update(JSON.stringify([m.scan, m.files])).digest('hex');
const todo = [...maps]; let cut = 0;
await Promise.all([0, 1].map(async () => {
  for (let m = todo.shift(); m; m = todo.shift()) {
    const note = `${OUT}/${m.files.map}.done`, want = stamp(m);
    const had = existsSync(note) ? JSON.parse(readFileSync(note, 'utf8')) : null;
    if (had?.stamp === want && had.size) { sizes.set(m.id, had.bytes); shape.set(m.id, had.size); continue; }
    try {
      const { path } = await fetchScan(m.scan.url, m.scan.sha256), d = await cutScan(m, path, OUT);
      if (d.source.width !== m.scan.width || d.source.height !== m.scan.height) wrong.push(`${m.id}: the scan is ${d.source.width} × ${d.source.height}, the record says otherwise`);
      sizes.set(m.id, d.bytes); shape.set(m.id, d.size); cut++;
      writeFileSync(note, JSON.stringify({ stamp: want, bytes: d.bytes, size: d.size }));
    } catch (e) { wrong.push(`${m.id}: ${(e as Error).message}`); }
  }
}));
const known = new Set(maps.flatMap((m) => [m.files.map, m.files.reveal]));
for (const f of readdirSync(OUT)) if (!known.has(f.slice(0, 12))) rmSync(`${OUT}/${f}`, { recursive: true });

// What the server knows. This file holds the answers and never goes to a phone.
const atlas: GameMap[] = maps.filter((m) => shape.has(m.id)).map((m) => {
  const c = m.scan.crop ?? { x: 0, y: 0, w: m.scan.width, h: m.scan.height };
  return { key: m.files.map, ...shape.get(m.id)!, part: m.part, region: m.region, difficulty: m.difficulty, maker: m.maker.name, title: m.title, firstYear: m.firstYear, lastYear: m.lastYear, library: m.windowEvidence.catalogueLink, credit: m.credit,
    clues: m.clues.map((k) => ({ text: k.text, source: k.source, x: (k.x - c.x) / c.w, y: (k.y - c.y) / c.h })) };
});
mkdirSync('out/server', { recursive: true }); writeFileSync('out/server/atlas.json', JSON.stringify(atlas));

const rejected = existsSync('content/rejected.json') ? JSON.parse(readFileSync('content/rejected.json', 'utf8')) : [];
const text = printReport(maps, rejected); writeFileSync('out/report.md', text);
const total = [...sizes.values()].reduce((a, b) => a + b, 0) / 2 ** 20;
say(`${maps.length} maps, ${cut} cut anew, ${total.toFixed(0)} MB of tiles${maps.length ? `, ${(total / maps.length).toFixed(1)} MB each` : ''}`);
console.log('\n' + text);
if (wrong.length) stop();
say('everything passed');
function stop(): never { console.error(`\n${wrong.length} problems:\n- ${wrong.join('\n- ')}`); process.exit(1); }
