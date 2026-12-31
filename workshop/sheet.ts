/** Pictures for the contact sheet: each map as players see it, and a close look at every clue. */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import sharp, { type Sharp } from 'sharp';
import { readMaps } from './lib/records.ts';
import { coveredScan, fetchScan } from './lib/scan.ts';

const OUT = process.argv[2] ?? 'out/sheet'; rmSync(OUT, { recursive: true, force: true }); mkdirSync(`${OUT}/img`, { recursive: true });
const maps = readMaps().sort((a, b) => a.firstYear - b.firstYear), todo = [...maps], cards = new Map<string, unknown>(), pics: Record<string, { s: string; c: string[] }> = {};
const inline = async (p: Sharp) => `data:image/webp;base64,${(await p.webp({ quality: 70 }).toBuffer()).toString('base64')}`;
await Promise.all([0, 1].map(async () => {
  for (let m = todo.shift(); m; m = todo.shift()) {
    const { path } = await fetchScan(m.scan.url, m.scan.sha256), { data, raw, crop } = await coveredScan(m, path), pic = () => sharp(data, { ...raw, limitInputPixels: false });
    const name = String(maps.indexOf(m) + 1).padStart(2, '0');
    const big = await pic().resize({ width: 2400, height: 2400, fit: 'inside' }).webp({ quality: 70 }).toFile(`${OUT}/img/${name}.webp`);
    const wide = Math.round(Math.min(crop.w, crop.h) * 0.2), high = Math.round(wide * 0.66);
    pics[m.id] = { s: await inline(pic().resize({ width: 720, height: 720, fit: 'inside' })), c: await Promise.all(m.clues.map((c) => inline(pic().extract({ left: Math.round(Math.min(crop.w - wide, Math.max(0, c.x - crop.x - wide / 2))), top: Math.round(Math.min(crop.h - high, Math.max(0, c.y - crop.y - high / 2))), width: wide, height: high }).resize({ width: 400 })))) };
    const { scan, files: _, ...rest } = m;
    cards.set(m.id, { ...rest, img: name, w: big.width, h: big.height, size: `${crop.w} × ${crop.h}`, hidden: scan.patches.map((p) => p.says), cropped: !!scan.crop, clues: m.clues.map((c) => ({ text: c.text, source: c.source, x: (c.x - crop.x) / crop.w, y: (c.y - crop.y) / crop.h })) });
  }
}));
writeFileSync(`${OUT}/maps.json`, JSON.stringify(maps.map((m) => cards.get(m.id))));
writeFileSync(`${OUT}/pics.json`, JSON.stringify(pics));
writeFileSync(`${OUT}/rejected.json`, readFileSync('content/rejected.json'));
console.log(`${maps.length} maps for the contact sheet`);
