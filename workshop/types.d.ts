declare module 'geos-wasm/helpers' { export function geojsonToGeosGeom(o: any, g: any): number; export function geosGeomToGeojson(p: number, g: any): any }
declare module 'topojson-server' { export function topology(o: Record<string, any>, q?: number): any }
declare module 'd3-geo-projection' { export function geoProject(o: any, p: any): any }
