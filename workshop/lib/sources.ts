import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';

export interface Source { id: string; file: string; url: string; sha256: string; licence: string; page: string; credit: string }
const LIST = new URL('../sources.json', import.meta.url);
export const CACHE = new URL('../../.cache/', import.meta.url);
export const sources = (): Source[] => JSON.parse(readFileSync(LIST, 'utf8'));

/** Downloads what is missing. A file whose checksum differs from the recorded one stops the build. */
export async function fetchSources(): Promise<void> {
  mkdirSync(CACHE, { recursive: true });
  const list = sources();
  let learned = false;
  await Promise.all(list.map(async (s) => {
    const path = new URL(s.file, CACHE);
    if (!existsSync(path)) {
      const r = await fetch(s.url);
      if (!r.ok) throw new Error(`${s.id}: ${s.url} answered ${r.status}`);
      const part = new URL(`${s.file}.part`, CACHE);
      writeFileSync(part, Buffer.from(await r.arrayBuffer()));
      renameSync(part, path);
    }
    const sum = createHash('sha256').update(readFileSync(path)).digest('hex');
    if (!s.sha256) { s.sha256 = sum; learned = true; }
    else if (s.sha256 !== sum) throw new Error(`${s.id}: the file is not the one these maps were checked against`);
  }));
  if (learned) writeFileSync(LIST, JSON.stringify(list, null, 2) + '\n');
}

export function readSource(id: string): Buffer {
  const s = sources().find((x) => x.id === id);
  if (!s) throw new Error(`Unknown source ${id}`);
  const raw = readFileSync(new URL(s.file, CACHE));
  return s.file.endsWith('.zip') ? firstZipEntry(raw) : raw;
}
export const readGeo = (id: string): GeoJSON.FeatureCollection => JSON.parse(readSource(id).toString('utf8'));

function firstZipEntry(z: Buffer): Buffer {
  const end = z.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  for (let p = z.readUInt32LE(end + 16), n = z.readUInt16LE(end + 10); n > 0; n--) {
    const method = z.readUInt16LE(p + 10), size = z.readUInt32LE(p + 20), local = z.readUInt32LE(p + 42);
    const name = z.toString('utf8', p + 46, p + 46 + z.readUInt16LE(p + 28));
    if (name.endsWith('.geojson') && !name.startsWith('__')) {
      const at = local + 30 + z.readUInt16LE(local + 26) + z.readUInt16LE(local + 28);
      const body = z.subarray(at, at + size);
      return method === 0 ? body : inflateRawSync(body);
    }
    p += 46 + z.readUInt16LE(p + 28) + z.readUInt16LE(p + 30) + z.readUInt16LE(p + 32);
  }
  throw new Error('No GeoJSON in the archive');
}
