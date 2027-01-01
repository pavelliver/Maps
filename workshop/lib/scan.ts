import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { FIRST_LEVEL, PIECE } from '../../rules/pieces.ts';
import type { MapRecord, Patch } from './records.ts';
import { CACHE, sources } from './sources.ts';

const AGENT = 'YearOfTheMapWorkshop/0.1 (historical map research; low volume)';
export const MIN_LONG_SIDE = 4000;
/** Larger scans are reduced to this. With quality 50 the smallest lettering stays sharp and 1,000 maps fit into 10 GB. Three pieces of 2048 points side by side: few files, and a phone can still draw each one. */
const MAX_LONG_SIDE = 3 * PIECE, QUALITY = 50;

export async function fetchScan(url: string, sha256?: string): Promise<{ path: string; sha256: string }> {
  const dir = new URL('scans/', CACHE); mkdirSync(dir, { recursive: true });
  const path = fileURLToPath(new URL(createHash('sha1').update(url).digest('hex') + '.img', dir));
  if (!existsSync(path)) {
    const r = await fetch(url, { headers: { 'user-agent': AGENT } });
    if (!r.ok) throw new Error(`${url} answered ${r.status}`);
    writeFileSync(path + '.part', Buffer.from(await r.arrayBuffer())); renameSync(path + '.part', path);
  }
  const sum = createHash('sha256').update(readFileSync(path)).digest('hex');
  if (sha256 && sum !== sha256) throw new Error(`${url} is no longer the scan that was checked`);
  return { path, sha256: sum };
}

/** A clean patch in the colours of the game. On a column of Chinese or Japanese text the words run upwards. */
async function cover(p: Patch): Promise<{ input: Buffer; left: number; top: number }> {
  const font = fileURLToPath(new URL(sources().find((s) => s.id === 'patchFont')!.file, CACHE));
  const upright = p.h > p.w * 1.6, long = upright ? p.h : p.w, short = upright ? p.w : p.h, line = Math.max(1, Math.round(short * 0.03));
  const box = sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${p.w}" height="${p.h}"><rect width="100%" height="100%" fill="#FBFCFA"/><rect x="${line * 1.5}" y="${line * 1.5}" width="${p.w - line * 3}" height="${p.h - line * 3}" fill="none" stroke="#12304A" stroke-width="${line}"/></svg>`));
  if (short < 12) return { input: await box.png().toBuffer(), left: p.x, top: p.y };
  let words = sharp(await sharp({ text: { text: '<span foreground="#12304A">date hidden</span>', font: 'Barlow Condensed SemiBold', fontfile: font, width: Math.max(8, Math.round(long * 0.86)), height: Math.max(6, Math.round(short * 0.6)), align: 'centre', rgba: true } }).png().toBuffer());
  if (upright) words = words.rotate(270);
  const text = await words.png().toBuffer({ resolveWithObject: true });
  const input = await box.composite([{ input: text.data, left: Math.round((p.w - text.info.width) / 2), top: Math.round((p.h - text.info.height) / 2) }]).png().toBuffer();
  return { input, left: p.x, top: p.y };
}

/**
 * Cuts a scan into zoom levels. The tiles show the covered dates only; what lies under the covers goes into
 * separate files that the server names after the round. Nothing of the original's metadata is written.
 */
export async function cutScan(m: MapRecord, path: string, out: string): Promise<{ source: { width: number; height: number }; size: { w: number; h: number }; bytes: number }> {
  const { data: covered, raw, bare, inside, source } = await coveredScan(m, path);
  mkdirSync(out, { recursive: true });
  const at = `${out}/${m.files.map}`;
  rmSync(`${at}_files`, { recursive: true, force: true });
  await sharp(covered, { ...raw, limitInputPixels: false }).resize({ width: MAX_LONG_SIDE, height: MAX_LONG_SIDE, fit: 'inside', withoutEnlargement: true }).webp({ quality: QUALITY }).tile({ size: PIECE, overlap: 1, layout: 'dz' }).toFile(at);
  // The viewer works out everything from width and height, and starts at the first level that is larger than the small picture.
  for (const f of ['vips-properties.xml', ...Array.from({ length: FIRST_LEVEL }, (_, l) => String(l))]) rmSync(`${at}_files/${f}`, { recursive: true, force: true });
  rmSync(`${at}.dzi`, { force: true });
  // A small picture that is shown while the tiles arrive.
  await sharp(covered, { ...raw, limitInputPixels: false }).resize({ width: 900, height: 900, fit: 'inside' }).webp({ quality: 60 }).toFile(`${at}.webp`);
  await Promise.all(inside.map((p, i) => sharp(bare, { ...raw, limitInputPixels: false }).extract({ left: p.x, top: p.y, width: p.w, height: p.h }).webp({ quality: 86 }).toFile(`${out}/${m.files.reveal}-${i}.webp`)));
  const bytes = readdirSync(`${at}_files`, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).reduce((n, f) => n + statSync(`${f.parentPath}/${f.name}`).size, 0);
  const k = Math.min(1, MAX_LONG_SIDE / Math.max(raw.raw.width, raw.raw.height));
  return { source, size: { w: Math.round(raw.raw.width * k), h: Math.round(raw.raw.height * k) }, bytes };
}

/** The scan turned upright, cropped and with its dates covered; `bare` is the same without covers. */
export async function coveredScan(m: MapRecord, path: string) {
  const s = m.scan, meta = await sharp(path, { limitInputPixels: false }).metadata(), turned = (meta.orientation ?? 1) >= 5;
  const source = { width: turned ? meta.height : meta.width, height: turned ? meta.width : meta.height };
  const crop = s.crop ?? { x: 0, y: 0, w: source.width, h: source.height };
  if (Math.max(crop.w, crop.h) < MIN_LONG_SIDE) throw new Error(`the long side has only ${Math.max(crop.w, crop.h)} pixels`);
  // Covers may reach over the edge of the crop; only the part inside is needed.
  const inside = s.patches.map((p) => { const x = Math.max(p.x, crop.x), y = Math.max(p.y, crop.y); return { ...p, x: x - crop.x, y: y - crop.y, w: Math.min(p.x + p.w, crop.x + crop.w) - x, h: Math.min(p.y + p.h, crop.y + crop.h) - y }; });
  for (const p of inside) if (p.w < 8 || p.h < 8) throw new Error(`a date cover lies outside the map (${p.says})`);
  const base = await sharp(path, { limitInputPixels: false }).rotate().extract({ left: crop.x, top: crop.y, width: crop.w, height: crop.h }).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  const raw = { raw: { width: base.info.width, height: base.info.height, channels: base.info.channels } };
  const data = await sharp(base.data, { ...raw, limitInputPixels: false }).composite(await Promise.all(inside.map(cover))).removeAlpha().raw().toBuffer();
  if (data.length !== base.data.length) throw new Error('covering changed the shape of the picture');
  return { data, bare: base.data, raw, inside, crop, source };
}
