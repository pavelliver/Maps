import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { points, writePoints, yearsOff } from '../../../rules/points.ts';
import { formatWindow } from '../../../rules/years.ts';
import { T } from '../text.ts';
import { Frame } from '../ui/Frame.tsx';
import { isYear, Keys, Typed } from '../ui/Keys.tsx';
import { MapView, type MapHandle, type Mark } from '../ui/MapView.tsx';
import { REVEAL, Ruler, type Guess } from '../ui/Ruler.tsx';

export interface Card {
  id: string; part: string; title: string; firstYear: number; lastYear: number; difficulty: number; img: string; w: number; h: number; size: string; hidden: string[]; cropped: boolean;
  maker: { name: string; from: string }; clues: { text: string; source: string; x: number; y: number }[]; windowEvidence: { catalogueLink: string; says: string }; credit: string; rights: string;
}
export interface Rejected { part: string; what: string; link: string; why: string }
type Pics = Record<string, { s: string; c: string[] }>;
const PARTS: Record<string, string> = { world: 'Whole world', europe: 'Europe', 'middle-east': 'Middle East', africa: 'Africa', 'central-south-asia': 'Central and South Asia', 'east-southeast-asia': 'East and Southeast Asia', americas: 'Americas', oceania: 'Oceania' };
const site = (u: string) => new URL(u).hostname.replace(/^(www|en)\./, '');
const LIMIT = 60;

export function Sheet({ cards, rejected }: { cards: Card[]; rejected: Rejected[] }) {
  const [pics, setPics] = useState<Pics>({});
  // The close-ups come after the first round is on screen.
  useEffect(() => { fetch('./pics.json').then((r) => r.json()).then(setPics).catch(() => {}); }, []);
  const [part, setPart] = useState(''), shown = cards.filter((c) => !part || c.part === part);
  return (
    <>
      <Round cards={cards} />
      <main>
        <section className="wrap" aria-labelledby="all">
          <h2 id="all">All 30 maps, oldest first</h2>
          <p className="lead">Every answer comes from the catalogue of the Library of Congress. Years printed or pencilled on a sheet are covered or cropped off, as players will see it.</p>
          <div className="chips" role="group" aria-label="Part of the world">
            {['', ...Object.keys(PARTS)].map((p) => <button key={p} type="button" aria-pressed={part === p} onClick={() => setPart(p)}>{p ? PARTS[p] : 'All'} <span>{p ? cards.filter((c) => c.part === p).length : cards.length}</span></button>)}
          </div>
          <div className="cards">{shown.map((c) => <MapCard key={c.id} c={c} pics={pics[c.id]} />)}</div>
        </section>
        <Parts />
        <section className="wrap out" aria-labelledby="out">
          <h2 id="out">Looked at and left out</h2>
          <ul>{rejected.map((r) => <li key={r.link}><a href={r.link}>{r.what}</a><p>{r.why}</p></li>)}</ul>
        </section>
      </main>
    </>
  );
}

/** One round with the parts of the real game. The other players are made up. */
function Round({ cards }: { cards: Card[] }) {
  const order = useMemo(() => { const a = [...cards], first = a.findIndex((c) => c.firstYear === 1719); [a[0], a[first]] = [a[first], a[0]]; for (let i = a.length - 1; i > 1; i--) { const j = 1 + Math.floor(Math.random() * i); [a[i], a[j]] = [a[j], a[i]]; } return a; }, [cards]);
  const [n, setN] = useState(0), c = order[n % order.length];
  const [typed, setTyped] = useState(''), [left, setLeft] = useState(LIMIT), [guess, setGuess] = useState<number | null | undefined>(undefined);
  const map = useRef<MapHandle>(null), done = guess !== undefined;
  useEffect(() => { if (done) return; const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000); return () => clearInterval(t); }, [done, n]);
  useEffect(() => { if (!done && left === 0) setGuess(null); }, [left, done]);
  const next = () => { setN(n + 1); setTyped(''); setLeft(LIMIT); setGuess(undefined); };
  const others = useMemo<Guess[]>(() => [['Ana', 11, '--sage'], ['Ben', -38, '--apricot'], ['Cleo', 64, '--lilac']].map(([name, off, tint]) => ({ name: name as string, year: c.firstYear + (off as number), tint: `var(${tint})` })), [c]);
  const pins = done ? [...(guess === null ? [] : [{ name: 'You', year: guess, you: true }]), ...others] : [];
  const got = done ? points(guess, c.firstYear, c.lastYear) : 0, off = done && guess !== null ? yearsOff(guess, c.firstYear, c.lastYear) : null;
  const marks = useMemo<Mark[]>(() => (done ? c.clues.map((k, i) => ({ x: k.x, y: k.y, label: String(i + 1) })) : []), [done, c]);
  return (
    <header className={`round ${done ? 'done' : ''}`} style={{ '--fit': `calc((100vw - 46px) * ${(c.h / c.w).toFixed(4)} + 22px)` } as CSSProperties}>
      <div className="top"><h1>Year of the Map</h1><p>{T.lowest}</p></div>
      <Frame left={done ? 0 : left / LIMIT} label={done ? undefined : T.left(left)} className="plate">
        <MapView key={c.id} source={{ type: 'image', url: `./img/${c.img}.webp` } as never} ratio={c.h / c.w} marks={marks} handle={map} describe="An old map. Drag to move, pinch or scroll to zoom." />
      </Frame>
      <div className="desk">
        {!done ? (
          <>
            <p className="ask">{T.question}</p>
            <Typed value={typed} />
            <Keys value={typed} ready={isYear(typed)} onChange={setTyped} onGuess={() => setGuess(Number(typed))} />
          </>
        ) : (
          <div className="reveal">
            <Ruler key={c.id} first={c.firstYear} last={c.lastYear} guesses={pins} play />
            <div className="score" style={{ animationDelay: `${REVEAL.points}ms` }}>
              <p className={got < 0 ? 'win' : ''}><b>{writePoints(got)}</b><span>{off === null ? T.noGuess : off === 0 ? T.exact : T.off(off)}</span></p>
              <button type="button" className="btn main" onClick={next}>{T.next}</button>
            </div>
            <h2>{c.title}</h2>
            <ol className="clues">{c.clues.map((k, i) => <li key={i}><button type="button" onClick={() => map.current?.goTo(marks[i])}><i>{i + 1}</i><span>{k.text}</span></button></li>)}</ol>
            <p className="note">Tap a clue to see its spot. Ana, Ben and Cleo are made up to show the pins.</p>
          </div>
        )}
      </div>
    </header>
  );
}

function MapCard({ c, pics }: { c: Card; pics?: Pics[string] }) {
  return (
    <article className="card">
      <div className="pic" style={{ aspectRatio: `${c.w} / ${c.h}` }}>
        <Frame thickness={7}><a href={`./img/${c.img}.webp`} target="_blank" rel="noreferrer" aria-label={`Open the map larger: ${c.title}`}><img src={pics?.s} alt="" width={c.w} height={c.h} /></a></Frame>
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

function Parts() {
  const role: [string, string, string][] = [['--ink', 'Prussian ink', 'text, frame'], ['--paper', 'Paper', 'panels'], ['--sea', 'Sea', 'background'], ['--you', 'Vermilion', 'your guess only'], ['--right', 'Verdigris', 'the correct year only']];
  const tints: [string, string][] = [['--rose', 'Rose'], ['--straw', 'Straw'], ['--sage', 'Sage'], ['--lilac', 'Lilac'], ['--apricot', 'Apricot'], ['--teal', 'Teal']];
  return (
    <section className="parts" aria-labelledby="parts">
      <div className="wrap">
        <h2 id="parts">The parts of the design</h2>
        <div className="swatches">{role.map(([v, n, use]) => <div key={v}><span style={{ background: `var(${v})` }} /><b>{n}</b>{use}</div>)}{tints.map(([v, n]) => <div key={v}><span style={{ background: `var(${v})` }} /><b>{n}</b>players</div>)}</div>
        <div className="clocks">{[[1, 'Round starts: 60 seconds'], [0.55, '33 seconds left'], [8 / 60, 'Last 10 seconds: the next segment blinks']].map(([l, t]) => <figure key={t}><Frame left={l as number}><span className="sea">Mare Internum</span></Frame><figcaption>{t}</figcaption></figure>)}</div>
        <div className="pair">
          <div className="demo"><h3>Far guesses stop at the edge</h3><Ruler first={1648} last={1659} guesses={[{ name: 'You', year: 1662, you: true }, { name: 'Ana', year: 1655, tint: 'var(--sage)' }, { name: 'Ben', year: 1688, tint: 'var(--straw)' }, { name: 'Cleo', year: 1420, tint: 'var(--lilac)' }]} /></div>
          <div className="demo"><h3>Buttons say what happens</h3><p className="row"><button type="button" className="btn main">Play alone</button><button type="button" className="btn">Open a room</button><button type="button" className="btn" disabled>Guess</button></p></div>
        </div>
      </div>
    </section>
  );
}
