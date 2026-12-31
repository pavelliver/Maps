import initGeosJs from 'geos-wasm';
import { geojsonToGeosGeom, geosGeomToGeojson } from 'geos-wasm/helpers';

const g: any = await initGeosJs();
/** A geometry in the memory of GEOS. */
export type Geom = number;
const check = (x: Geom, what: string): Geom => { if (!x) throw new Error(`GEOS could not ${what}`); return x; };
/** Only surfaces are wanted; stray points and lines from a cut are dropped. */
const surface = (x: Geom): Geom => g.GEOSBuffer(x, 0, 8);

export const fromGeo = (o: GeoJSON.Geometry): Geom => surface(check(g.GEOSMakeValid(check(geojsonToGeosGeom(o as any, g) as any, 'read a shape')), 'repair a shape'));
export const toGeo = (x: Geom): GeoJSON.Geometry => geosGeomToGeojson(x, g) as any;
export const intersect = (a: Geom, b: Geom): Geom => surface(check(g.GEOSIntersection(a, b), 'intersect'));
export const subtract = (a: Geom, b: Geom): Geom => surface(check(g.GEOSDifference(a, b), 'subtract'));
export const grow = (a: Geom, by: number): Geom => check(g.GEOSBuffer(a, by, 6), 'buffer');
export const area = (a: Geom): number => { const p = g.Module._malloc(8); g.GEOSArea(a, p); const v = g.Module.getValue(p, 'double'); g.Module._free(p); return v; };
export const empty = (a: Geom): boolean => g.GEOSisEmpty(a) === 1;
export const parts = (a: Geom): Geom[] => Array.from({ length: g.GEOSGetNumGeometries(a) }, (_, i) => g.GEOSGeom_clone(g.GEOSGetGeometryN(a, i)));
export const distance = (a: Geom, b: Geom): number => { const p = g.Module._malloc(8); g.GEOSDistance(a, b, p); const v = g.Module.getValue(p, 'double'); g.Module._free(p); return v; };

function collect(list: Geom[]): Geom {
  const p = g.Module._malloc(4 * list.length);
  list.forEach((x, i) => g.Module.setValue(p + 4 * i, g.GEOSGeom_clone(x), 'i32'));
  const c = g.GEOSGeom_createCollection(7, p, list.length);
  g.Module._free(p);
  return check(c, 'collect');
}
export const union = (list: Geom[]): Geom => surface(check(g.GEOSUnaryUnion(collect(list)), 'unite'));

/** Neighbours share exactly one border afterwards; gaps narrower than maxGap are closed. */
export function cleanSheet(list: Geom[], maxGap: number): Geom[] {
  const params = g.GEOSCoverageCleanParams_create();
  g.GEOSCoverageCleanParams_setGapMaximumWidth(params, maxGap);
  const out = parts(check(g.GEOSCoverageCleanWithParams(collect(list), params), 'clean the sheet'));
  g.GEOSCoverageCleanParams_destroy(params);
  return out;
}
/** Simplifies all states as one sheet, so shared borders stay shared. */
export const simplifySheet = (list: Geom[], tolerance: number): Geom[] => parts(check(g.GEOSCoverageSimplifyVW(collect(list), tolerance, 0), 'simplify'));
