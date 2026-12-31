import type { Year } from '../../rules/years.ts';
import { crossings, ROW, type Rec } from './cliopatria.ts';
import { plate, type Region } from './plate.ts';

export interface Change { from: string; to: string; share: number }
export interface Candidate {
  region: string; part: string;
  /** The year this map was drawn for, and the drawings around it. The real window lies between those two. */
  drawn: Year; before: Year | null; after: Year | null;
  states: string[]; changed: number; begins: Change[]; ends: Change[];
}
const N = 120, NONE = -1;
/** Changes smaller than this share of the plate cannot be seen on the map. */
const VISIBLE = 0.0015;

export function findCandidates(region: Region, records: Rec[], rowsOf: (r: Rec) => Map<number, number[]>, landAt: (lon: number, lat: number) => boolean): Candidate[] {
  const { projection, side } = plate(region);
  const cells: { row: number; lon: number }[] = [];
  let w = 180, e = -180, s = 90, n = -90;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const [lon, lat] = projection.invert!([((i + 0.5) * side) / N, ((j + 0.5) * side) / N])!;
    if (!landAt(lon, lat)) continue;
    cells.push({ row: Math.floor(lat / ROW), lon });
    if (lon < w) w = lon; if (lon > e) e = lon; if (lat < s) s = lat; if (lat > n) n = lat;
  }
  const names: string[] = [], idOf = new Map<string, number>();
  const covers: { rec: Rec; id: number; cells: Int32Array }[] = [];
  for (const rec of records) {
    if (rec.west > e || rec.east < w || rec.south > n || rec.north < s) continue;
    const rows = rowsOf(rec), hit: number[] = [];
    cells.forEach((c, k) => {
      const xs = rows.get(c.row); if (!xs) return;
      let lo = 0, hi = xs.length;
      while (lo < hi) { const m = (lo + hi) >> 1; if (xs[m] < c.lon) lo = m + 1; else hi = m; }
      if (lo & 1) hit.push(k);
    });
    if (!hit.length) continue;
    let id = idOf.get(rec.name); if (id === undefined) { id = names.length; names.push(rec.name); idOf.set(rec.name, id); }
    covers.push({ rec, id, cells: Int32Array.from(hit) });
  }
  // Smaller shapes lie on top of larger ones and repairs on top of all, so paint those last.
  covers.sort((a, b) => Number(a.rec.top ?? 0) - Number(b.rec.top ?? 0) || b.cells.length - a.cells.length);
  const drawnYears = [...new Set(covers.flatMap((c) => c.rec.to < 9999 ? [c.rec.from, c.rec.to + 1] : [c.rec.from]))].filter((y) => y >= -499).sort((a, b) => a - b);

  const runs: { grid: Int32Array; drawn: Year; after: Year | null }[] = [];
  for (const y of drawnYears) {
    const grid = new Int32Array(cells.length).fill(NONE);
    for (const c of covers) if (c.rec.from <= y && c.rec.to >= y) for (const k of c.cells) grid[k] = c.id;
    const last = runs.at(-1);
    if (last && changes(last.grid, grid, names).share < VISIBLE) continue;
    if (last) last.after = y;
    runs.push({ grid, drawn: y, after: null });
  }

  const out: Candidate[] = [];
  let kept: Int32Array | null = null;
  runs.forEach((run, i) => {
    const prev = runs[i - 1], next = runs[i + 1];
    const share = new Map<number, number>();
    for (const id of run.grid) if (id !== NONE) share.set(id, (share.get(id) ?? 0) + 1);
    const states = [...share].filter(([, c]) => c / cells.length >= 0.002).map(([id]) => names[id]).sort();
    const changed = kept ? changes(kept, run.grid, names).share : 1;
    if (states.length < 3 || changed < 0.03) return;
    // Longest possible window: from just after the drawing before to the drawing after.
    if (!next || next.drawn - run.drawn > 25) return;
    kept = run.grid;
    out.push({
      region: region.id, part: region.part, drawn: run.drawn, before: prev?.drawn ?? null, after: next.drawn, states, changed: round(changed),
      begins: prev ? changes(prev.grid, run.grid, names).list : [], ends: changes(run.grid, next.grid, names).list,
    });
  });
  return out;
}

const round = (x: number) => Math.round(x * 1e4) / 1e4;

/** What differs between two grids. A state that only takes a new name on the same land is not a change. */
export function changes(a: Int32Array, b: Int32Array, names: string[]): { share: number; list: Change[] } {
  const pairs = new Map<string, number>(), sizeA = new Map<number, number>(), sizeB = new Map<number, number>();
  for (let k = 0; k < a.length; k++) {
    sizeA.set(a[k], (sizeA.get(a[k]) ?? 0) + 1); sizeB.set(b[k], (sizeB.get(b[k]) ?? 0) + 1);
    if (a[k] !== b[k]) { const p = `${a[k]}>${b[k]}`; pairs.set(p, (pairs.get(p) ?? 0) + 1); }
  }
  let total = 0; const list: Change[] = [];
  for (const [p, count] of pairs) {
    const [x, y] = p.split('>').map(Number);
    if (x !== NONE && y !== NONE && !sizeB.has(x) && !sizeA.has(y) && count > 0.9 * sizeA.get(x)! && count > 0.9 * sizeB.get(y)!) continue;
    total += count;
    list.push({ from: names[x] ?? 'none', to: names[y] ?? 'none', share: round(count / a.length) });
  }
  return { share: total / a.length, list: list.sort((p, q) => q.share - p.share).slice(0, 12) };
}

export const rowCache = () => { const m = new Map<Rec, Map<number, number[]>>(); return (r: Rec) => { let x = m.get(r); if (!x) m.set(r, (x = crossings(r))); return x; }; };
