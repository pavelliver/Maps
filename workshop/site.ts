/** npm run build, second half: the page for the server and the list of files that go online. Stops if a picture is missing. */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pieces } from '../rules/pieces.ts';
import type { GameMap } from '../rules/room.ts';
const maps = JSON.parse(readFileSync('out/server/atlas.json', 'utf8')) as GameMap[];
const files = [...readdirSync('dist/app/assets').map((f) => [`assets/${f}`, `dist/app/assets/${f}`]), ...maps.flatMap((m) => pieces(m).map((f) => [`m/${f}`, `out/maps/${f}`]))];
const lost = files.filter(([, f]) => !existsSync(f)); if (lost.length) throw new Error(`${lost.length} files are missing, for example ${lost[0][1]}. Run npm run maps.`);
writeFileSync('out/server/site.json', JSON.stringify({ page: readFileSync('dist/app/index.html', 'utf8') }));
writeFileSync('out/server/files.json', JSON.stringify(files));
console.log(`${maps.length} maps, ${files.length} files, all there`);
