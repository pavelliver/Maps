import { readFileSync } from 'node:fs';
import { geoAzimuthalEqualArea, type GeoProjection } from 'd3-geo';

export interface Region { id: string; part: string; title: string; lon: number; lat: number; km: number }
const EARTH_KM = 6371.007;
/** The cut goes a little beyond the region, so that any screen shape is filled. */
export const MARGIN = 1.15;
export const regions = (): Region[] => JSON.parse(readFileSync(new URL('../../content/regions.json', import.meta.url), 'utf8'));

/**
 * Every plate has its own equal-area projection, centred on the region. Coordinates are kilometres
 * from the upper left corner, so areas and widths in the workshop are real ones.
 */
export function plate(r: Pick<Region, 'lon' | 'lat' | 'km'>): { projection: GeoProjection; side: number } {
  const side = r.km * MARGIN;
  const projection = geoAzimuthalEqualArea().rotate([-r.lon, -r.lat]).scale(EARTH_KM).translate([side / 2, side / 2])
    .clipAngle(Math.min(179, (side / EARTH_KM) * 60)).precision(1);
  return { projection, side };
}
