/** Puts the built game and, for playing on this computer, the maps into dist/site. */
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
mkdirSync('dist/site/m', { recursive: true });
for (const f of readdirSync('dist/site')) if (f !== 'm') rmSync(`dist/site/${f}`, { recursive: true });
cpSync('dist/app', 'dist/site', { recursive: true });
const want = new Set(readdirSync('out/maps').filter((f) => !f.endsWith('.done')));
for (const f of readdirSync('dist/site/m')) if (!want.has(f)) rmSync(`dist/site/m/${f}`, { recursive: true });
for (const f of want) if (!existsSync(`dist/site/m/${f}`)) cpSync(`out/maps/${f}`, `dist/site/m/${f}`, { recursive: true });
