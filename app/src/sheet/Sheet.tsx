import { useEffect, useState } from 'react';
import { formatWindow } from '../../../rules/years.ts';

export interface Card {
  id: string; part: string; title: string; firstYear: number; lastYear: number; difficulty: number; img: string; w: number; h: number; size: string; hidden: string[]; cropped: boolean;
  maker: { name: string; from: string }; clues: { text: string; source: string; x: number; y: number }[]; windowEvidence: { catalogueLink: string; says: string }; credit: string; rights: string;
}
type Pics = Record<string, { s: string; c: string[] }>;
const PARTS: Record<string, string> = { world: 'Whole world', europe: 'Europe', 'middle-east': 'Middle East', africa: 'Africa', 'central-south-asia': 'Central and South Asia', 'east-southeast-asia': 'East and Southeast Asia', americas: 'Americas', oceania: 'Oceania' };
const site = (u: string) => new URL(u).hostname.replace(/^(www|en)\./, '');
/** For checking the maps, not part of the game. */
export function Sheet({ cards }: { cards: Card[] }) {
  const [pics, setPics] = useState<Pics>({});
  useEffect(() => { fetch('./pics.json').then((r) => r.json()).then(setPics).catch(() => {}); }, []);
  return <main><section className="wrap"><h1>{cards.length} maps, oldest first</h1><div className="cards">{cards.map((k) => <MapCard key={k.id} c={k} pics={pics[k.id]} />)}</div></section></main>;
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
