import { createRoot } from 'react-dom/client';
import type { GameMap } from '../../../rules/room.ts';
import { App, type Service } from '../App.tsx';
import '../theme.css';
import '../home/pages.css';
import { Solo } from './solo.ts';
import { Table, type Claude } from './table.ts';

/** The game as a page on claude.ai. Rooms run on the players' own phones, so this page holds the answers. */
const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ', mine = new Set<string>();
const claude = (window as unknown as { claude?: Claude }).claude ?? { use: async () => null };
const service = (maps: GameMap[], home: string): Service => ({
  open: async (alone) => { const c = [...crypto.getRandomValues(new Uint8Array(4))].map((b) => letters[b % letters.length]).join(''); if (!alone) mine.add(c); return c; },
  enter: (code, alone, hello) => { if (alone) return new Solo(maps, code, hello); const lead = mine.delete(code); return new Table(maps, code, hello, lead, claude); },
  code: () => /^#([a-z]{4})$/i.exec(location.hash)?.[1].toUpperCase() ?? null,
  address: (code) => { const h = code ? `#${code.toLowerCase()}` : ''; if (location.hash !== h && (h || location.hash)) { try { location.hash = h; } catch { /* the code still shows */ } } },
  link: (code) => `${home}#${code.toLowerCase()}`,
  source: (p) => ({ type: 'image', url: `./img/${p.key}.webp` }), thumb: (p) => `./small/${p.key}.webp`,
  note: `Test version with the ${maps.length} maps that have passed every check so far.`,
});
const root = createRoot(document.getElementById('app')!), load = async <X,>(f: string): Promise<X> => { const r = await fetch(f); if (!r.ok) throw new Error(f); return (await r.json()) as X; };
Promise.all([load<GameMap[]>('./atlas.json'), load<{ home: string }>('./home.json')]).then(([maps, { home }]) => root.render(<App on={service(maps, home)} />)).catch(() => root.render(<p className="page mid">The maps did not load. Reload the page to try again.</p>));
