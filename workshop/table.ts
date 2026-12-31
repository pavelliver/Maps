/** npm run table: the game as one page without a server, in dist/table. It contains the answers. Optional: a file with the ids of the maps to take. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import type { GameMap } from '../rules/room.ts';
import { readMaps } from './lib/records.ts';
import { coveredScan, fetchScan } from './lib/scan.ts';
const OUT = 'dist/table', only = process.argv[2] ? new Set(JSON.parse(readFileSync(process.argv[2], 'utf8')) as string[]) : null, maps = readMaps().filter((m) => !only || only.has(m.id)), todo = [...maps], size = new Map<string, { w: number; h: number }>();
mkdirSync(`${OUT}/img`, { recursive: true }); mkdirSync(`${OUT}/small`, { recursive: true });
await Promise.all([0, 1, 2, 3].map(async () => { for (let m = todo.shift(); m; m = todo.shift()) {
  const { path } = await fetchScan(m.scan.url, m.scan.sha256), { data, raw } = await coveredScan(m, path), k = Math.min(1, 4200 / Math.max(raw.raw.width, raw.raw.height), Math.sqrt(11e6 / (raw.raw.width * raw.raw.height)));
  const i = await sharp(data, { ...raw, limitInputPixels: false }).resize({ width: Math.round(raw.raw.width * k) }).webp({ quality: 44 }).toFile(`${OUT}/img/${m.files.map}.webp`); size.set(m.id, { w: i.width, h: i.height });
  await sharp(data, { ...raw, limitInputPixels: false }).resize({ width: 280, height: 224, fit: 'cover' }).webp({ quality: 60 }).toFile(`${OUT}/small/${m.files.map}.webp`);
} }));
writeFileSync(`${OUT}/atlas.json`, `[\n${maps.map((m): GameMap => { const c = m.scan.crop ?? { x: 0, y: 0, w: m.scan.width, h: m.scan.height };
  return { key: m.files.map, ...size.get(m.id)!, part: m.part, region: m.region, difficulty: m.difficulty, maker: m.maker.name, title: m.title, firstYear: m.firstYear, lastYear: m.lastYear, library: m.windowEvidence.catalogueLink, credit: m.credit, clues: m.clues.map((q) => ({ text: q.text, source: q.source, x: (q.x - c.x) / c.w, y: (q.y - c.y) / c.h })) }; }).map((m) => JSON.stringify(m)).join(',\n')}\n]`);
console.log(maps.length, 'maps');
