import { createRoot } from 'react-dom/client';
import { App, type Service } from './App.tsx';
import { Live } from './net/link.ts';
import './theme.css';
import './home/pages.css';
/** The game with its own server: rooms live at addresses such as /ABCD. */
const server: Service = {
  open: async (alone) => { const r = await fetch(`/api/rooms${alone ? '?alone=1' : ''}`, { method: 'POST' }); if (!r.ok) throw new Error(); return ((await r.json()) as { code: string }).code; },
  enter: (code, _alone, hello) => new Live(code, hello),
  code: () => /^\/([a-z]{4})$/i.exec(location.pathname)?.[1].toUpperCase() ?? null,
  address: (code) => { const p = code ? `/${code}` : '/'; if (location.pathname !== p) history.pushState(null, '', p); },
  link: (code) => `${location.origin}/${code}`, source: (p) => ({ at: '/m', key: p.key, w: p.w, h: p.h }), thumb: (p) => `/m/${p.key}.webp`,
};
createRoot(document.getElementById('app')!).render(<App on={server} />);
