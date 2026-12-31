/** Single pictures and the answers for the preview that runs without a server. */
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import sharp from 'sharp';
import type { GameMap } from '../rules/room.ts';
import { readMaps } from './lib/records.ts';
import { coveredScan, fetchScan } from './lib/scan.ts';
const OUT = process.argv[2], todo = readMaps(); mkdirSync(`${OUT}/img`, { recursive: true });
const size = new Map<string, { w: number; h: number }>();
await Promise.all([0, 1, 2].map(async () => { for (let m = todo.shift(); m; m = todo.shift()) {
  const { path } = await fetchScan(m.scan.url, m.scan.sha256), { data, raw } = await coveredScan(m, path);
  // At most 11 million pixels: phones cannot draw more in one piece.
  const k = Math.min(1, 4200 / Math.max(raw.raw.width, raw.raw.height), Math.sqrt(11e6 / (raw.raw.width * raw.raw.height)));
  const i = await sharp(data, { ...raw, limitInputPixels: false }).resize({ width: Math.round(raw.raw.width * k) }).webp({ quality: 46 }).toFile(`${OUT}/img/${m.files.map}.webp`); size.set(m.files.map, { w: i.width, h: i.height });
} }));
writeFileSync(`${OUT}/atlas.json`, JSON.stringify((JSON.parse(readFileSync('out/server/atlas.json', 'utf8')) as GameMap[]).map((m) => ({ ...m, ...size.get(m.key)! }))));
