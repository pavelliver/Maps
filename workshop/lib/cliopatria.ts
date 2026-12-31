import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { deserialize, serialize } from 'node:v8';
import { fromSigned, type Year } from '../../rules/years.ts';
import { CACHE, readGeo, sources } from './sources.ts';

type Ring = number[][];
export interface Rec {
  name: string; from: Year; to: Year; wikipedia: string;
  polygons: Ring[][]; west: number; south: number; east: number; north: number;
  /** A repair: it lies on top of whatever the data says there. */
  top?: true;
}
interface Repair { why: string; from: Year; to: Year; name: string; shapeOf: { name: string; year: Year }; sources: string[] }

/**
 * Single states only: totals (names in brackets or a filled Components field) overlap their own parts.
 * Repairs come first in the list and lie on top of everything else.
 */
export function readRecords(withRepairs = true): Rec[] {
  const out = singleStates();
  if (!withRepairs) return out;
  const repairs: Repair[] = JSON.parse(readFileSync(new URL('../../content/repairs.json', import.meta.url), 'utf8'));
  return [...repairs.map((r) => {
    const like = out.find((o) => o.name === r.shapeOf.name && o.from <= r.shapeOf.year && o.to >= r.shapeOf.year);
    if (!like) throw new Error(`Repair "${r.why}": no shape of ${r.shapeOf.name} in ${r.shapeOf.year}`);
    return { ...like, name: r.name, from: r.from, to: r.to, top: true as const };
  }), ...out];
}

/** Reading the full file takes seconds, so the part we use is kept in the cache, tied to the file's checksum. */
export function singleStates(): Rec[] {
  const kept = new URL(`records-${sources().find((x) => x.id === 'cliopatria')!.sha256.slice(0, 12)}.bin`, CACHE);
  if (existsSync(kept)) return unpack(deserialize(readFileSync(kept)));
  const out: Rec[] = [];
  for (const f of readGeo('cliopatria').features) {
    const p = f.properties as Record<string, any>;
    if (p.Type !== 'POLITY' || p.Name.startsWith('(') || p.Components || !f.geometry) continue;
    const to = p.ToYear >= 2024 ? 9999 : fromSigned(p.ToYear);
    if (to < -499) continue;
    const polygons = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : (f.geometry as GeoJSON.MultiPolygon).coordinates;
    let west = 180, east = -180, south = 90, north = -90;
    for (const poly of polygons) for (const [x, y] of poly[0]) {
      if (x < west) west = x; if (x > east) east = x; if (y < south) south = y; if (y > north) north = y;
    }
    out.push({ name: p.Name, from: fromSigned(p.FromYear), to, wikipedia: p.Wikipedia ?? '', polygons, west, south, east, north });
  }
  writeFileSync(kept, serialize(pack(out)));
  return out;
}
type Packed = { head: Omit<Rec, 'polygons'>[]; sizes: Int32Array; xy: Float64Array };
function pack(recs: Rec[]): Packed {
  const sizes: number[] = [], xy: number[] = [];
  for (const r of recs) {
    sizes.push(r.polygons.length);
    for (const poly of r.polygons) { sizes.push(poly.length); for (const ring of poly) { sizes.push(ring.length); for (const [x, y] of ring) xy.push(x, y); } }
  }
  return { head: recs.map(({ polygons: _, ...h }) => h), sizes: Int32Array.from(sizes), xy: Float64Array.from(xy) };
}
function unpack({ head, sizes, xy }: Packed): Rec[] {
  let s = 0, c = 0;
  const ring = () => Array.from({ length: sizes[s++] }, () => [xy[c++], xy[c++]]);
  return head.map((h) => ({ ...h, polygons: Array.from({ length: sizes[s++] }, () => Array.from({ length: sizes[s++] }, ring)) }));
}

export function contains(r: Rec, lon: number, lat: number): boolean {
  if (lon < r.west || lon > r.east || lat < r.south || lat > r.north) return false;
  let inside = false;
  for (const poly of r.polygons) for (const ring of poly) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [x1, y1] = ring[i], [x2, y2] = ring[j];
      if (y1 > lat !== y2 > lat && lon < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1) inside = !inside;
    }
  }
  return inside;
}

/** For each row of a 0.1 degree raster, the sorted places where the outline is crossed. */
export const ROW = 0.1;
export function crossings(r: Rec): Map<number, number[]> {
  const rows = new Map<number, number[]>();
  for (const poly of r.polygons) for (const ring of poly) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [x1, y1] = ring[i], [x2, y2] = ring[j];
      const lo = Math.min(y1, y2), hi = Math.max(y1, y2);
      for (let k = Math.ceil(lo / ROW - 0.5); (k + 0.5) * ROW < hi; k++) {
        const y = (k + 0.5) * ROW;
        if (y < lo) continue;
        let a = rows.get(k); if (!a) rows.set(k, (a = []));
        a.push(((x2 - x1) * (y - y1)) / (y2 - y1) + x1);
      }
    }
  }
  for (const a of rows.values()) a.sort((p, q) => p - q);
  return rows;
}
