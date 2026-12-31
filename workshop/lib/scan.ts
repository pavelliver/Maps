import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import type { MapRecord, Patch } from './records.ts';
import { CACHE, sources } from './sources.ts';

const AGENT = 'YearOfTheMapWorkshop/0.1 (historical map research; low volume)';
export const MIN_LONG_SIDE = 4000;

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

async function cover(p: Patch): Promise<{ input: Buffer; left: number; top: number }> {
  const font = fileURLToPath(new URL(sources().find((s) => s.id === 'patchFont')!.file, CACHE));
  const line = Math.max(1, Math.round(p.h * 0.03));
  const box = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${p.w}" height="${p.h}"><rect width="100%" height="100%" fill="#FBFCFA"/><rect x="${line * 1.5}" y="${line * 1.5}" width="${p.w - line * 3}" height="${p.h - line * 3}" fill="none" stroke="#12304A" stroke-width="${line}"/></svg>`);
  const text = await sharp({ text: { text: '<span foreground="#12304A">date hidden</span>', font: 'Barlow Condensed SemiBold', fontfile: font, width: Math.round(p.w * 0.86), height: Math.round(p.h * 0.6), align: 'centre', rgba: true } }).png().toBuffer({ resolveWithObject: true });
  const input = await sharp(box).composite([{ input: text.data, left: Math.round((p.w - text.info.width) / 2), top: Math.round((p.h - text.info.height) / 2) }]).png().toBuffer();
  return { input, left: p.x, top: p.y };
}

/**
 * Cuts a scan into zoom levels. The tiles show the covered dates only; what lies under the covers goes into
 * separate files that the server names after the round. Nothing of the original's metadata is written.
 */
export async function cutScan(m: MapRecord, path: string, out: string): Promise<{ source: { width: number; height: number }; bytes: number }> {
  const s = m.scan, original = sharp(path, { limitInputPixels: false }).rotate();
  const meta = await sharp(path, { limitInputPixels: false }).metadata();
  const turned = (meta.orientation ?? 1) >= 5;
  const source = { width: turned ? meta.height : meta.width, height: turned ? meta.width : meta.height };
  const crop = s.crop ?? { x: 0, y: 0, w: source.width, h: source.height };
  if (Math.max(crop.w, crop.h) < MIN_LONG_SIDE) throw new Error(`${m.id}: the long side has only ${Math.max(crop.w, crop.h)} pixels`);
  // Covers may reach over the edge of the crop; only the part inside is needed.
  const inside = s.patches.map((p) => { const x = Math.max(p.x, crop.x), y = Math.max(p.y, crop.y); return { ...p, x: x - crop.x, y: y - crop.y, w: Math.min(p.x + p.w, crop.x + crop.w) - x, h: Math.min(p.y + p.h, crop.y + crop.h) - y }; });
  for (const p of inside) if (p.w < 8 || p.h < 8) throw new Error(`${m.id}: a date cover lies outside the map`);

  const base = await original.extract({ left: crop.x, top: crop.y, width: crop.w, height: crop.h }).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  const raw = { raw: { width: base.info.width, height: base.info.height, channels: base.info.channels } };
  const covered = await sharp(base.data, { ...raw, limitInputPixels: false }).composite(await Promise.all(inside.map(cover))).raw().toBuffer();
  mkdirSync(out, { recursive: true });
  const at = `${out}/${m.files.map}`;
  rmSync(`${at}_files`, { recursive: true, force: true });
  const done = await sharp(covered, { ...raw, limitInputPixels: false }).webp({ quality: 78 }).tile({ size: 512, overlap: 1, layout: 'dz' }).toFile(at);
  rmSync(`${at}_files/vips-properties.xml`, { force: true });
  await Promise.all(inside.map((p, i) => sharp(base.data, { ...raw, limitInputPixels: false }).extract({ left: p.x, top: p.y, width: p.w, height: p.h }).webp({ quality: 86 }).toFile(`${out}/${m.files.reveal}-${i}.webp`)));
  return { source, bytes: done.size };
}
