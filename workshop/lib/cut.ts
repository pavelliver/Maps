import { geoGraticule } from 'd3-geo';
import { geoProject } from 'd3-geo-projection';
import { geoArea } from 'd3-geo';
import { feature, neighbors } from 'topojson-client';
import { topology } from 'topojson-server';
import type { Year } from '../../rules/years.ts';
import type { Rec } from './cliopatria.ts';
import * as G from './geos.ts';
import { plate, type Region } from './plate.ts';
import { readGeo } from './sources.ts';
import { assignTints } from './tints.ts';

/** What a phone receives for a region or empire map. Coordinates run from 0 to 10,000 across the plate. */
export interface MapFile { v: 1; core: number; topology: any; rivers: number[][]; lakes: number[][]; graticule: number[][] }
export interface CutReport { bytes: number; overlapShare: number; filledShare: number; noStateShare: number; states: string[] }
export const UNITS = 10_000;

const cache = new Map<string, GeoJSON.FeatureCollection>();
const layer = (id: string) => { let x = cache.get(id); if (!x) cache.set(id, (x = readGeo(id))); return x; };

/** d3 reads a ring that runs the wrong way as "the whole globe except this". */
function wound(polygons: number[][][][]): number[][][][] {
  return polygons.map((p) => p.map((ring, i) => {
    const big = geoArea({ type: 'Polygon', coordinates: [ring] }) > 2 * Math.PI;
    return (i === 0) === !big ? ring : [...ring].reverse();
  }).map((ring, i) => (i === 0 ? ring : geoArea({ type: 'Polygon', coordinates: [ring] }) > 2 * Math.PI ? ring : [...ring].reverse())));
}
const polygonsOf = (g: GeoJSON.Geometry) => (g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []) as number[][][][];

export function cutRegion(region: Region, year: Year, records: Rec[], nameOf: (raw: string) => string = (n) => n): { file: MapFile; report: CutReport } {
  const { projection, side } = plate(region), whole = side * side;
  const frame = G.fromGeo({ type: 'Polygon', coordinates: [[[0, 0], [side, 0], [side, side], [0, side], [0, 0]]] });
  const corner = [[0, 0], [side / 2, 0], [side, 0], [side, side / 2], [side, side], [side / 2, side], [0, side], [0, side / 2]].map((p) => projection.invert!(p as [number, number])!);
  const south = Math.min(...corner.map((c) => c[1])) - 3, north = Math.max(...corner.map((c) => c[1])) + 3;
  const near = (polys: number[][][][]) => polys.filter((p) => { let lo = 90, hi = -90; for (const c of p[0]) { if (c[1] < lo) lo = c[1]; if (c[1] > hi) hi = c[1]; } return hi > south && lo < north; });
  const project = (polys: number[][][][]): G.Geom | null => {
    const kept = near(polys); if (!kept.length) return null;
    const p = geoProject({ type: 'MultiPolygon', coordinates: wound(kept) } as any, projection) as GeoJSON.Geometry | null;
    if (!p) return null;
    const x = G.intersect(G.fromGeo(p), frame);
    return G.empty(x) ? null : x;
  };

  // 1. Land, without specks that cannot be seen.
  const landPolys = layer(region.km < 2500 ? 'land10' : 'land').features.flatMap((f) => polygonsOf(f.geometry));
  const speck = whole * 4e-6;
  const land = G.union(G.parts(project(landPolys)!).filter((p) => G.area(p) > speck));

  // 2. States as drawn, smaller ones on top of larger ones and repairs on top of all.
  const byName = new Map<string, { geom: G.Geom; top: boolean }>();
  for (const r of records) {
    if (r.from > year || r.to < year || r.north < south || r.south > north) continue;
    const shape = project(r.polygons); if (!shape) continue;
    const name = nameOf(r.name), had = byName.get(name);
    byName.set(name, { geom: had ? G.union([had.geom, shape]) : shape, top: !!r.top || !!had?.top });
  }
  const list = [...byName].map(([name, s]) => ({ name, top: s.top, geom: G.intersect(s.geom, land) })).filter((s) => G.area(s.geom) > speck)
    .sort((a, b) => Number(b.top) - Number(a.top) || G.area(a.geom) - G.area(b.geom));
  let overlap = 0, above: G.Geom | null = null;
  for (const s of list) {
    if (above) { const cut = G.subtract(s.geom, above); overlap += G.area(s.geom) - G.area(cut); s.geom = cut; }
    above = above ? G.union([above, s.geom]) : s.geom;
  }

  // 3. Coasts of the two sources differ a little. Narrow strips and small islets go to the nearest state.
  const strip = region.km * 0.008;
  const leftover = above ? G.subtract(land, above) : land;
  const wide = G.grow(G.grow(leftover, -strip), strip * 1.05);
  const narrow = G.subtract(leftover, wide);
  let filled = 0;
  const extra: G.Geom[][] = list.map(() => []);
  let open: G.Geom[] = G.parts(narrow).filter((p) => G.area(p) > 0);
  for (const step of [0.75, 1.5, 2.5, 4]) {
    if (!open.length) break;
    const next: G.Geom[] = [];
    for (const piece of open) {
      const reach = list.map((s, i) => ({ i, d: G.distance(s.geom, piece) })).filter((x) => x.d <= strip * step).sort((a, b) => a.d - b.d);
      if (!reach.length) { next.push(piece); continue; }
      let rest = piece;
      for (const { i } of reach) {
        const got = reach.length === 1 ? rest : G.intersect(rest, G.grow(list[i].geom, strip * step));
        if (G.empty(got)) continue;
        extra[i].push(got); filled += G.area(got);
        if (reach.length === 1) { rest = 0; break; }
        rest = G.subtract(rest, got); if (G.empty(rest)) break;
      }
      if (rest && !G.empty(rest)) next.push(...G.parts(rest));
    }
    open = next;
  }
  list.forEach((s, i) => { if (extra[i].length) s.geom = G.union([s.geom, ...extra[i]]); });
  const kept = list.filter((s) => G.area(s.geom) > speck);
  const none = kept.length ? G.subtract(land, G.union(kept.map((s) => s.geom))) : land;

  // 4. One sheet: shared borders, no slivers, simplified together.
  const sheet = G.simplifySheet(G.cleanSheet([...kept.map((s) => s.geom), none], strip * 0.5), region.km / 1400);
  const features = sheet.map((x, i) => ({ type: 'Feature' as const, id: i, properties: {} as Record<string, unknown>, geometry: scaled(G.toGeo(x), UNITS / side) })).filter((f) => f.geometry);
  features.forEach((f, i) => { f.properties = i < kept.length ? { name: kept[i].name } : { none: 1 }; });

  const topo: any = topology({ states: { type: 'FeatureCollection', features } as any }, 1e4);
  const geoms = topo.objects.states.geometries as any[], next = neighbors(geoms);
  const stateIds = geoms.map((_, i) => i).filter((i) => !geoms[i].properties.none);
  const at = new Map(stateIds.map((i, a) => [i, a]));
  const borders = stateIds.map((i) => next[i].filter((j) => at.has(j)).map((j) => at.get(j)!));
  // States that face each other across a strait get different tints as well, the nearest pairs first.
  const straits = stateIds.flatMap((i, a) => stateIds.slice(a + 1).map((j, k) => ({ a, b: a + 1 + k, d: next[i].includes(j) ? 0 : G.distance(sheet[i], sheet[j]) })))
    .filter((p) => p.d > 0 && p.d < region.km * 0.03).sort((p, q) => p.d - q.d).map((p) => [p.a, p.b] as [number, number]);
  const tints = assignTints(stateIds.map((i) => geoms[i].properties.name), borders, straits);
  stateIds.forEach((i, a) => { geoms[i].properties.tint = tints[a]; });

  // 5. Water. Reservoirs and canals are left out; rivers only by rank, so the plate stays calm.
  const clipLines = (fs: GeoJSON.Feature[]) => fs.flatMap((f) => {
    const p = geoProject(f.geometry as any, projection.precision(1)) as any; if (!p) return [];
    return ((p.type === 'LineString' ? [p.coordinates] : p.coordinates) as number[][][]).flatMap((l) => insideRuns(l, side)).map((l) => flat(thin(l, region.km / 1500), UNITS / side)).filter((l) => l.length >= 4);
  });
  const rank = region.km > 5000 ? 3 : region.km > 2600 ? 5 : 6;
  const rivers = clipLines(layer('rivers').features.filter((f) => /^River$|Lake Centerline/.test(f.properties!.featurecla) && f.properties!.scalerank <= rank));
  const lakes = [...layer('lakes').features.filter((f) => /^(Lake|Alkaline Lake)$/.test(f.properties!.featurecla)), ...(year < 1960 ? layer('lakesHistoric').features : [])]
    .flatMap((f) => { const x = project(polygonsOf(f.geometry)); return x ? G.parts(x) : []; }).filter((p) => G.area(p) > whole * 1.2e-5)
    .map((p) => flat(thin((G.toGeo(p) as GeoJSON.Polygon).coordinates[0], region.km / 2000), UNITS / side)).filter((l) => l.length >= 8);
  const stepDeg = region.km > 6000 ? 20 : region.km > 3000 ? 10 : region.km > 1600 ? 5 : 2.5;
  const graticule = clipLines([{ type: 'Feature', properties: {}, geometry: geoGraticule().step([stepDeg, stepDeg]).extentMajor([[-180, -80], [180, 80.01]]).extentMinor([[-180, -80], [180, 80.01]])() as any }]);

  const file: MapFile = { v: 1, core: region.km / side, topology: topo, rivers, lakes, graticule };
  const landArea = G.area(land);
  return { file, report: { bytes: JSON.stringify(file).length, overlapShare: overlap / landArea, filledShare: filled / landArea, noStateShare: G.area(none) / landArea, states: kept.map((s) => s.name) } };
}

function scaled(g: GeoJSON.Geometry, k: number): any {
  const polys = polygonsOf(g).map((p) => p.map((r) => r.map(([x, y]) => [x * k, y * k])));
  return polys.length ? { type: 'MultiPolygon', coordinates: polys } : null;
}
const flat = (l: number[][], k: number) => l.flatMap(([x, y]) => [Math.round(x * k), Math.round(y * k)]);
function insideRuns(l: number[][], side: number): number[][][] {
  const out: number[][][] = []; let run: number[][] = [];
  l.forEach((p, i) => {
    const ok = p[0] >= 0 && p[1] >= 0 && p[0] <= side && p[1] <= side;
    if (ok) { if (!run.length && i) run.push(l[i - 1]); run.push(p); } else if (run.length) { run.push(p); out.push(run); run = []; }
  });
  if (run.length > 1) out.push(run);
  return out;
}
/** Drops points that lie within `tol` of the line around them (Douglas-Peucker). */
function thin(l: number[][], tol: number): number[][] {
  const keep = new Uint8Array(l.length); keep[0] = keep[l.length - 1] = 1;
  const stack = [[0, l.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!; let far = -1, best = tol;
    const [ax, ay] = l[a], [bx, by] = l[b], dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
    for (let i = a + 1; i < b; i++) { const d = len ? Math.abs(dy * (l[i][0] - ax) - dx * (l[i][1] - ay)) / len : Math.hypot(l[i][0] - ax, l[i][1] - ay); if (d > best) { best = d; far = i; } }
    if (far > 0) { keep[far] = 1; stack.push([a, far], [far, b]); }
  }
  return l.filter((_, i) => keep[i]);
}
export { feature };
