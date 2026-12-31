import { createRoot } from 'react-dom/client';
import '../theme.css';
import './sheet.css';
import { Sheet, type Card, type Rejected } from './Sheet.tsx';

const root = createRoot(document.getElementById('app')!);
const get = async <X,>(f: string): Promise<X> => { const r = await fetch(f); if (!r.ok) throw new Error(f); return r.json(); };
Promise.all([get<Card[]>('./maps.json'), get<Rejected[]>('./rejected.json')])
  .then(([cards, rejected]) => root.render(<Sheet cards={cards} rejected={rejected} />))
  .catch(() => root.render(<p className="wrap">The maps did not load. Reload the page to try again.</p>));
