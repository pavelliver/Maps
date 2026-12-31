import { useEffect, useMemo, useState } from 'react';
import { formatWindow } from '../../../rules/years.ts';
import { Round } from '../round/Round.tsx';
import type { Guess } from '../ui/Ruler.tsx';

export interface Card {
  id: string; part: string; title: string; firstYear: number; lastYear: number; difficulty: number; img: string; w: number; h: number; size: string; hidden: string[]; cropped: boolean;
  maker: { name: string; from: string }; clues: { text: string; source: string; x: number; y: number }[]; windowEvidence: { catalogueLink: string; says: string }; credit: string; rights: string;
}
type Pics = Record<string, { s: string; c: string[] }>;
const PARTS: Record<string, string> = { world: 'Whole world', europe: 'Europe', 'middle-east': 'Middle East', africa: 'Africa', 'central-south-asia': 'Central and South Asia', 'east-southeast-asia': 'East and Southeast Asia', americas: 'Americas', oceania: 'Oceania' };
const site = (u: string) => new URL(u).hostname.replace(/^(www|en)\./, '');
const LOOKS = [['show', 'Quiz show'], ['night', 'Night'], ['poster', 'Poster']] as const;

export function Sheet({ cards }: { cards: Card[] }) {
  const [look, setLook] = useState<string>(() => { const h = location.hash.slice(1); return LOOKS.some(([k]) => k === h) ? h : 'show'; });
  useEffect(() => { document.documentElement.dataset.look = look; }, [look]);
  const [jump, setJump] = useState(0), [n, setN] = useState(0), [total, setTotal] = useState(0);
  const order = useMemo(() => { const a = [...cards], first = a.findIndex((c) => c.firstYear === 1870); [a[0], a[first]] = [a[first], a[0]]; for (let i = a.length - 1; i > 1; i--) { const j = 1 + Math.floor(Math.random() * i); [a[i], a[j]] = [a[j], a[i]]; } return a; }, [cards]);
  const c = order[n % order.length];
  const others = useMemo<Guess[]>(() => [['Ana', 11, '--sage'], ['Ben', -38, '--apricot'], ['Cleo', 64, '--lilac']].map(([name, off, tint]) => ({ name: name as string, year: c.firstYear + (off as number), tint: `var(${tint})` })), [c]);
  const [pics, setPics] = useState<Pics>({});
  // The close-ups come after the first round is on screen.
  useEffect(() => { fetch('./pics.json').then((r) => r.json()).then(setPics).catch(() => {}); }, []);
  const atlas = cards.find((k) => k.firstYear === 1654 && k.part === 'middle-east');
  return (
    <>
      <nav className="looks" aria-label="Look">
        <div role="group">{LOOKS.map(([k, name]) => <button key={k} type="button" aria-pressed={look === k} onClick={() => setLook(k)}>{name}</button>)}</div>
        <button type="button" className="jump" onClick={() => { setJump(jump + 1); scrollTo({ top: 0 }); }}>Last 10 s</button>
      </nav>
      <Round key={n} map={{ ...c, image: `./img/${c.img}.webp` }} number={(n % 10) + 1} of={10} total={total} limit={60} others={others} jump={jump} onDone={(p) => setTotal((t) => t + p)} onNext={() => { setN(n + 1); if (n % 10 === 9) setTotal(0); scrollTo({ top: 0 }); }} />
      <main>
        <section className="wrap" aria-labelledby="kinds">
          <h2 id="kinds">Two kinds of map</h2>
          <div className="kinds">
            <figure>{atlas && <img src={`./img/${atlas.img}.webp`} alt="A map of the Ottoman Empire engraved in 1654" width={atlas.w} height={atlas.h} loading="lazy" />}
              <figcaption><h3>A real old map</h3><p>Drawn in 1654, showing the world as people knew it in 1654. You date the object itself: its style, its mistakes, the countries on it.</p><p><b>Question:</b> When was this map made?</p><p><b>Answer:</b> 1654</p></figcaption></figure>
            <figure><img src="./img/atlas.webp" alt="A page of a school atlas printed in 1911, showing the Caliphate in the year 750" width={960} height={801} loading="lazy" />
              <figcaption><h3>A history-atlas page</h3><p>Printed in 1911, showing the world as it was in 750. You date the borders and peoples it shows, not the sheet.</p><p><b>Question:</b> Which year does this map show?</p><p><b>Answer:</b> 750, not 1911</p></figcaption></figure>
          </div>
          <p className="lead">Old maps only: one clear question, from about 1500 to 1930. With atlas pages the game reaches back to ancient Rome and the Caliphate, but there are two different questions, the pages look alike, and most of them show Europe. This one also prints its title and its years, which would all have to be hidden.</p>
        </section>
        <section className="wrap" aria-labelledby="all">
          <h2 id="all">The 30 maps, oldest first</h2>
          <div className="cards">{cards.map((k) => <MapCard key={k.id} c={k} pics={pics[k.id]} />)}</div>
        </section>
      </main>
    </>
  );
}

function MapCard({ c, pics }: { c: Card; pics?: Pics[string] }) {
  return (
    <article className="card">
      <div className="pic" style={{ aspectRatio: `${c.w} / ${c.h}` }}>
        <a href={`./img/${c.img}.webp`} target="_blank" rel="noreferrer" aria-label={`Open the map larger: ${c.title}`}><img src={pics?.s} alt="" width={c.w} height={c.h} /></a>
      </div>
      <div className="facts">
        <p className="year">{formatWindow(c.firstYear, c.lastYear)}</p>
        <h3>{c.title}</h3>
        <ol className="spots">{c.clues.map((k, i) => <li key={i}><img src={pics?.c[i]} alt="" width={400} height={264} /><p>{k.text} <a href={k.source}>{site(k.source)}</a></p></li>)}</ol>
        <dl>
          <dt>Library</dt><dd><a href={c.windowEvidence.catalogueLink}>{c.windowEvidence.says.replace(/\s*\(https?:[^)]*\)/, '')}</a></dd>
          <dt>Hidden</dt><dd>{[...c.hidden, ...(c.cropped ? ['margins cropped'] : [])].join('; ') || 'No year on the sheet'}</dd>
          <dt>Rights</dt><dd>{c.rights}</dd>
          <dt>Scan</dt><dd>{c.size} pixels, {['', 'easy', 'medium', 'hard'][c.difficulty]}, {PARTS[c.part]}</dd>
        </dl>
      </div>
    </article>
  );
}
