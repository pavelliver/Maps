import { readFileSync } from 'node:fs';
import type { Year } from '../../rules/years.ts';
import { contains, type Rec } from './cliopatria.ts';

interface Owner { from: Year; to: Year; is: string; not?: string; label: string }
export interface Known { place: string; lon: number; lat: number; owners: Owner[]; sources: string[] }
export interface Mismatch { place: string; from: Year; to: Year; data: string; really: string }
export const knownPlaces = (): Known[] => JSON.parse(readFileSync(new URL('../../content/known-places.json', import.meta.url), 'utf8'));

/** In the year of a change both owners are right, because a year counts even when it was true for a part of it. */
const rightOwners = (k: Known, y: Year) => k.owners.filter((o) => o.from <= y && o.to >= y);
const fits = (o: Owner, name: string) => new RegExp(o.is).test(name) && !(o.not && new RegExp(o.not).test(name));

export function ownerAt(records: Rec[], lon: number, lat: number, y: Year): string | null {
  // The first repair wins, then the smallest shape, as on the map itself.
  const hits = records.filter((r) => r.from <= y && r.to >= y && contains(r, lon, lat));
  hits.sort((a, b) => Number(b.top ?? 0) - Number(a.top ?? 0) || size(a) - size(b));
  return hits[0]?.name ?? null;
}
const size = (r: Rec) => (r.east - r.west) * (r.north - r.south);

export function checkKnown(records: Rec[], lastYear: Year, places = knownPlaces()): Mismatch[] {
  const out: Mismatch[] = [];
  for (const k of places) {
    const near = records.filter((r) => contains(r, k.lon, k.lat));
    for (let y = Math.min(...k.owners.map((o) => o.from)); y <= lastYear; y++) {
      const right = rightOwners(k, y); if (!right.length) continue;
      const data = ownerAt(near, k.lon, k.lat, y) ?? 'no state';
      if (right.some((o) => fits(o, data))) continue;
      const really = right.map((o) => o.label).join(' or '), last = out.at(-1);
      if (last && last.place === k.place && last.data === data && last.to === y - 1) { last.to = y; if (!last.really.includes(really)) last.really += `, then ${really}`; }
      else out.push({ place: k.place, from: y, to: y, data, really });
    }
  }
  return out;
}

/** A map is refused when a known place inside it has the wrong owner, or changes hands within the claimed years. */
export function checkMap(records: Rec[], drawn: Year, first: Year, last: Year, inside: (lon: number, lat: number) => boolean, places = knownPlaces()): string[] {
  const out: string[] = [];
  for (const k of places.filter((p) => inside(p.lon, p.lat))) {
    const shown = ownerAt(records, k.lon, k.lat, drawn) ?? 'no state';
    for (let y = first; y <= Math.min(last, drawn + 200); y++) {
      const right = rightOwners(k, y);
      if (right.length && !right.some((o) => fits(o, shown))) { out.push(`${k.place} is drawn as ${shown}, but in ${y} it was ${right[0].label}`); break; }
    }
  }
  return out;
}
