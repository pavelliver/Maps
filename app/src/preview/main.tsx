import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { GameMap } from '../../../rules/room.ts';
import { writePoints } from '../../../rules/points.ts';
import { useLink } from '../net/link.ts';
import { Round } from '../round/Round.tsx';
import { sound, wakeSound } from '../sound.ts';
import '../theme.css';
import './preview.css';
import { Local } from './local.ts';

function Preview({ maps }: { maps: GameMap[] }) {
  const [link] = useState(() => new Local(maps, ['Ana', 'Ben', 'Cleo'])), { view, at, online } = useLink(link);
  if (!view) return null;
  if (view.phase === 'round' || view.phase === 'reveal') return <Round view={view} at={at} online={online} say={(s) => link.say(s)} source={(p) => ({ type: 'image', url: `./img/${p.key}.webp` })} />;
  const me = view.players.find((p) => p.id === view.you)!;
  return (
    <main className="gate">
      <h1>{view.phase === 'end' ? `You came ${['first', 'second', 'third', 'fourth'][me.place - 1]}` : 'Year of the Map'}</h1>
      {view.phase === 'end' ? <p className="sum">{writePoints(me.total)}</p> : <p>See an old map. Type the year it was made. Every year off is a point, and the lowest total wins.</p>}
      <button type="button" className="btn main" onClick={() => { wakeSound(); sound.sent(); if (view.phase === 'end') link.say({ t: 'again' }); link.say({ t: 'start' }); }}>{view.phase === 'end' ? 'Play again' : 'Play'}</button>
      <p className="fine">Preview with sound. Ana, Ben and Cleo are played by the computer.</p>
    </main>
  );
}
const root = createRoot(document.getElementById('app')!);
fetch('./atlas.json').then((r) => { if (!r.ok) throw new Error(); return r.json(); }).then((maps: GameMap[]) => root.render(<Preview maps={maps} />)).catch(() => root.render(<p className="gate">The maps did not load. Reload the page to try again.</p>));
