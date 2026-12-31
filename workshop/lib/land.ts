import { contains, crossings, ROW, type Rec } from './cliopatria.ts';
import { readGeo } from './sources.ts';
/** A quick test for "is this land", on the same raster as the states. */
export function landTest(): (lon: number, lat: number) => boolean {
  const polygons = readGeo('land').features.flatMap((f) => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : (f.geometry as GeoJSON.MultiPolygon).coordinates);
  const rec = { polygons } as unknown as Rec;
  const rows = crossings(rec);
  return (lon, lat) => { const xs = rows.get(Math.floor(lat / ROW)); if (!xs) return false; let c = 0; while (c < xs.length && xs[c] < lon) c++; return (c & 1) === 1; };
}
export { contains };
