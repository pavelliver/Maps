import { feature, mesh } from 'topojson-client';
import type { MapFile } from './cut.ts';
import { UNITS } from './cut.ts';

const TINT = ['#E9A6A0', '#EBCF7A', '#A9C08F', '#B9A7CF', '#E8B27D', '#8FB5B0'], INK = '#12304A';
const path = (rings: number[][][], close: boolean) => rings.map((r) => 'M' + r.map((p) => `${p[0].toFixed(0)},${p[1].toFixed(0)}`).join('L') + (close ? 'Z' : '')).join('');
const poly = (l: number[]) => { let s = 'M'; for (let i = 0; i < l.length; i += 2) s += `${i ? 'L' : ''}${l[i]},${l[i + 1]}`; return s; };
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** A plain picture for checking geometry in the workshop. The game has its own renderer. */
export function previewSvg(f: MapFile, px: number, title = ''): string {
  const o = f.topology.objects.states, fs = (feature(f.topology, o) as any).features as any[], k = UNITS / px;
  const fills = fs.map((x) => { const d = path(x.geometry.type === 'MultiPolygon' ? x.geometry.coordinates.flat() : x.geometry.coordinates, true); return `<path d="${d}" fill="${x.properties.none ? 'url(#h)' : TINT[x.properties.tint]}" fill-rule="evenodd"/>`; }).join('');
  const lines = (flt: any) => path((mesh(f.topology, o, flt) as any).coordinates, false);
  const labels = fs.filter((x) => !x.properties.none).map((x) => {
    const rings = (x.geometry.type === 'MultiPolygon' ? x.geometry.coordinates : [x.geometry.coordinates]).map((p: any) => p[0]);
    const big = rings.map((r: number[][]) => { let a = 0, cx = 0, cy = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length], c = p[0] * q[1] - q[0] * p[1]; a += c; cx += (p[0] + q[0]) * c; cy += (p[1] + q[1]) * c; }); return { a: Math.abs(a / 2), x: cx / (3 * a), y: cy / (3 * a) }; }).sort((p: any, q: any) => q.a - p.a)[0];
    const size = Math.min(2.2 * 11, Math.max(7, Math.sqrt(big.a) / k / 9));
    return `<text x="${big.x}" y="${big.y}" font-size="${size * k}">${esc(x.properties.name)}</text>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${UNITS} ${UNITS}"><defs><pattern id="h" width="${7 * k}" height="${7 * k}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="100%" height="100%" fill="#FBFCFA"/><path d="M0 0V${7 * k}" stroke="${INK}" stroke-opacity=".22" stroke-width="${1.4 * k}"/></pattern></defs>
<rect width="100%" height="100%" fill="#C3DCE1"/><path d="${f.graticule.map(poly).join('')}" fill="none" stroke="${INK}" stroke-opacity=".18" stroke-width="${0.6 * k}"/>${fills}
<path d="${f.rivers.map(poly).join('')}" fill="none" stroke="#5f93a3" stroke-width="${0.8 * k}"/><path d="${f.lakes.map(poly).join('')}" fill="#C3DCE1" stroke="#5f93a3" stroke-width="${0.6 * k}"/>
<path d="${lines((a: any, b: any) => a !== b)}" fill="none" stroke="${INK}" stroke-width="${1.1 * k}" stroke-linejoin="round"/><path d="${lines((a: any, b: any) => a === b)}" fill="none" stroke="${INK}" stroke-width="${0.7 * k}"/>
<g font-family="sans-serif" text-anchor="middle" fill="${INK}">${labels}<text x="${UNITS / 2}" y="${UNITS - 12 * k}" font-size="${14 * k}" font-weight="bold">${esc(title)}</text></g></svg>`;
}
