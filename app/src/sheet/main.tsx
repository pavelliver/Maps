import { createRoot } from 'react-dom/client';
import '../round/looks/show.css';
import '../round/looks/night.css';
import '../round/looks/poster.css';
import '../theme.css';
import './sheet.css';
import { Sheet, type Card } from './Sheet.tsx';

const root = createRoot(document.getElementById('app')!);
fetch('./maps.json').then((r) => { if (!r.ok) throw new Error(); return r.json(); }).then((cards: Card[]) => root.render(<Sheet cards={cards} />))
  .catch(() => root.render(<p className="wrap">The maps did not load. Reload the page to try again.</p>));
