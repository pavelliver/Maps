import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Live, useLink, type Link } from './net/link.ts';
import { Round } from './round/Round.tsx';
import './theme.css';
import './preview/preview.css';

/** The home screen comes with Task 5. Until then this starts a game alone on the real server. */
function Game({ link }: { link: Link }) {
  const { view, at, online } = useLink(link);
  if (view && (view.phase === 'round' || view.phase === 'reveal')) return <Round view={view} at={at} online={online} say={(s) => link.say(s)} source={(p) => `/m/${p.key}.dzi`} />;
  return <main className="gate"><h1>Year of the Map</h1><button type="button" className="btn main" disabled={!view} onClick={() => link.say({ t: view?.phase === 'end' ? 'again' : 'start' })}>Play alone</button></main>;
}
function App() {
  const [link, setLink] = useState<Link | null>(null);
  useEffect(() => { let l: Link | null = null; void fetch('/api/rooms?alone=1', { method: 'POST' }).then((r) => r.json()).then(({ code }: { code: string }) => { l = new Live(code, { t: 'hello', name: 'You', secret: crypto.randomUUID() }); setLink(l); }); return () => l?.close(); }, []);
  return link ? <Game link={link} /> : <main className="gate" />;
}
createRoot(document.getElementById('app')!).render(<App />);
