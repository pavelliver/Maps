import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';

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
