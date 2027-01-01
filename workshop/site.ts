/** Puts the built game and the maps into dist/site, the folder that goes online. */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
mkdirSync('dist/site/m', { recursive: true });
for (const f of readdirSync('dist/site')) if (f !== 'm') rmSync(`dist/site/${f}`, { recursive: true });
cpSync('dist/app', 'dist/site', { recursive: true });
// A map counts as copied only when its stamp is there, and the stamp is written last. So a copy that was cut short is done again.
const stamp = (f: string) => (existsSync(f) ? readFileSync(f, 'utf8') : ''), TO = 'dist/site/m', NOTES = 'dist/site-stamps';
mkdirSync(NOTES, { recursive: true });
const keys = readdirSync('out/maps').filter((f) => f.endsWith('.done')).map((f) => f.slice(0, -5)), mine = (f: string) => f.slice(0, 12), known = new Set(keys);
for (const f of readdirSync(TO)) if (!known.has(mine(f)) || stamp(`${NOTES}/${mine(f)}`) !== stamp(`out/maps/${mine(f)}.done`)) rmSync(`${TO}/${f}`, { recursive: true });
const files = readdirSync('out/maps').filter((f) => !f.endsWith('.done'));
for (const k of keys) if (stamp(`${NOTES}/${k}`) !== stamp(`out/maps/${k}.done`)) { for (const f of files) if (mine(f) === k) cpSync(`out/maps/${f}`, `${TO}/${f}`, { recursive: true }); cpSync(`out/maps/${k}.done`, `${NOTES}/${k}`); }
// Every picture file that a phone may ask for has to be there.
const lost = keys.flatMap((k) => missing(TO, k)); if (lost.length) { rmSync(NOTES, { recursive: true }); throw new Error(`${lost.length} picture files are missing, for example ${lost[0]}. Run this again.`); }
console.log(`${keys.length} maps, every picture file is there`);
function missing(root: string, k: string): string[] {
  const x = readFileSync(`${root}/${k}.dzi`, 'utf8'), n = (a: string) => Number(new RegExp(`${a}="(\\d+)"`).exec(x)![1]), w = n('Width'), h = n('Height'), t = n('TileSize'), top = Math.ceil(Math.log2(Math.max(w, h))), out: string[] = [];
  for (let l = 9; l <= top; l++) { const s = 2 ** (top - l); for (let c = 0; c < Math.ceil(Math.ceil(w / s) / t); c++) for (let r = 0; r < Math.ceil(Math.ceil(h / s) / t); r++) { const f = `${root}/${k}_files/${l}/${c}_${r}.webp`; if (!existsSync(f)) out.push(f); } }
  return out;
}
// Names of maps and of built files change with their content, so phones may keep them.
const KEEP = 'public, max-age=31536000, immutable';
writeFileSync('dist/site/_headers', `/m/*\n  Cache-Control: ${KEEP}\n/assets/*\n  Cache-Control: ${KEEP}\n`);
