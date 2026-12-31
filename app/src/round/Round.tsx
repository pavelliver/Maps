import { useEffect, useMemo, useRef, useState } from 'react';
import type { Picture, Say, View } from '../../../rules/protocol.ts';
import { writePoints } from '../../../rules/points.ts';
import { setSound, silence, sound, useSound, wakeSound } from '../sound.ts';
import { T } from '../text.ts';
import { isYear, Keys, Typed } from '../ui/Keys.tsx';
import { MapView, type MapHandle, type Mark, type Source } from '../ui/MapView.tsx';
import { REVEAL, Ruler, pinOrder } from '../ui/Ruler.tsx';
import { Leave } from '../home/Leave.tsx';
import { Burst } from './Burst.tsx';
import { Timer, useSeconds } from './Timer.tsx';
import './round.css';

interface Props { view: View; at: number; online: boolean; say: (s: Say) => void; source: (p: Picture) => Source; onLeave?: () => void }
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const initials = (n: string) => [...n].slice(0, 2).join('');

export function Round({ view, at, online, say, source, onLeave }: Props) {
  const round = view.round!, a = view.answer, done = !!a, me = view.players.find((p) => p.id === view.you)!, host = view.players.find((p) => p.host)!, alone = view.players.length === 1;
  const [typed, setTyped] = useState(''), [full, setFull] = useState(false), map = useRef<MapHandle>(null), hears = useSound();
  const ends = useMemo(() => (round.left === null ? null : at + round.left), [round.n, view.phase, round.left === null]);
  const left = useSeconds(ends, !done), sent = round.yours !== null, up = left === 0;
  const guess = () => { if (!isYear(typed) || sent || done) return; sound.sent(); say({ t: 'guess', round: round.n, year: Number(typed) }); setFull(false); };
  useEffect(() => { setTyped(''); setFull(false); }, [round.n]);
  useEffect(() => { if (done) setFull(false); }, [done]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setFull(false); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);

  const mine = a?.guesses.find((g) => g.id === view.you), pins = useMemo(() => (a ? a.guesses.filter((g) => g.year !== null).map((g) => { const p = view.players.find((x) => x.id === g.id)!; return { name: p.name, year: g.year!, you: g.id === view.you, tint: `var(--p${p.tint % 8})` }; }) : []), [a?.title]);
  const [skip, finished] = useReveal(done, a ? pinOrder(pins, a.first, a.last).length : 0, !!mine && mine.points < 0, round.n);
  const marks = useMemo<Mark[]>(() => (a && finished ? a.clues.map((c, i) => ({ x: c.x, y: c.y, label: String(i + 1) })) : []), [a?.title, finished]);
  const [shown, setShown] = useState<number | null>(null); useEffect(() => setShown(null), [round.n]);
  useEffect(() => { if (view.next) preload(source(view.next)); }, [view.next?.key]);
  const total = done && !finished ? me.total - mine!.points : me.total, waiting = view.players.filter((p) => !p.guessed && p.here && p.id !== view.you).map((p) => p.name);

  return (
    <div className={`round ${done ? 'done' : ''} ${full ? 'full' : ''} ${finished ? 'now' : ''} ${!done && left !== null && left <= 10 ? 'hurry' : ''}`} onPointerDown={() => { wakeSound(); if (done && !finished) skip(); }}
      // A tapped button must not keep the keyboard, or Enter would press it again instead of sending the year.
      onClick={(e) => { if (e.detail > 0) (document.activeElement as HTMLElement | null)?.blur(); }}>
      <div className="hud">
        <p className="count"><span>{T.map}</span><b>{round.n}<small>{T.of(round.of)}</small></b></p>
        {done || left === null ? <p className="over">{T.lowest}</p> : <Timer key={round.n} left={left} limit={view.limit} quiet={sent} />}
        <p className="total"><span>{T.total}</span><b>{writePoints(total)}</b></p>
      </div>
      <div className="plate">
        <MapView key={round.map.key} source={source(round.map)} ratio={round.map.h / round.map.w} marks={marks} handle={map} describe={T.describe}>
          <button type="button" aria-label={full ? T.small : T.full} aria-pressed={full} onClick={() => setFull(!full)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d={full ? 'M8 3v5H3M12 3v5h5M8 17v-5H3M12 17v-5h5' : 'M3 8V3h5M12 3h5v5M17 12v5h-5M8 17H3v-5'} /></svg></button>
          <button type="button" aria-label={hears ? T.soundOff : T.soundOn} aria-pressed={!hears} onClick={() => setSound(!hears)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d={`M3 8h3l4-4v12l-4-4H3z${hears ? 'M13 7.5c1.3 1.4 1.3 3.6 0 5M15.3 5c2.6 2.8 2.6 7.2 0 10' : 'M13 8l4 4M17 8l-4 4'}`} /></svg></button>
        </MapView>
        {!alone && !done && <ul className="seats" aria-hidden="true">{view.players.map((p) => <li key={p.id} className={`${p.guessed ? 'in' : ''} ${p.here ? '' : 'away'}`} style={{ background: `var(--p${p.tint % 8})` }}>{p.id === view.you ? T.you : initials(p.name)}</li>)}</ul>}
        {!online && <p className="offline" role="status">{T.offline}</p>}
      </div>
      {full && !done && <div className="fullbar"><Typed value={sent ? String(round.yours) : typed} active={!sent} /><button type="button" className="btn main" onClick={() => setFull(false)}>{T.small}</button></div>}
      {!done ? (
        <div className="desk" key="ask">
          <p className="ask">{sent ? T.yourGuess : T.question}</p>
          <Typed value={sent ? String(round.yours) : typed} active={!sent && !up} />
          {sent ? <p className="wait" role="status">{waiting.length ? T.waiting(waiting) : ''}</p> : <Keys value={typed} ready={isYear(typed) && !up} disabled={up} onChange={(v) => { wakeSound(); sound.key(); setTyped(v); }} onGuess={guess} />}
        </div>
      ) : (
        <div className="desk reveal" key="reveal">
          <div className="scale"><Ruler key={round.n} first={a.first} last={a.last} guesses={pins} play={!finished} /></div>
          <div className="score">
            <p className={mine!.points < 0 ? 'win' : ''}><b><Count to={mine!.points} now={finished} /></b><span>{mine!.year === null ? T.noGuess : mine!.off === 0 ? T.exact : T.off(mine!.off!, mine!.points)}</span></p>
            {mine!.points < 0 && !calm() && <Burst />}
            {me.host ? <button type="button" className="btn main go" onClick={() => { sound.paper(); say({ t: 'next', round: round.n }); }}>{round.n === round.of ? T.last : T.next}</button> : <p className="others">{T.others(host.name)}</p>}
          </div>
          {!alone && <ol className="standings" aria-label={T.place}>{[...view.players].sort((p, q) => p.place - q.place).map((p) => { const g = a.guesses.find((x) => x.id === p.id)!; return <li key={p.id} className={p.id === view.you ? 'me' : ''}><i style={{ background: `var(--p${p.tint % 8})` }}>{p.place}</i><span>{p.id === view.you ? T.you : p.name}</span><small className={g.points < 0 ? 'good' : ''}>{g.points > 0 ? `+${g.points}` : writePoints(g.points)}</small><b>{writePoints(p.total)}</b></li>; })}</ol>}
          <div className="story">
            <h2>{a.title}</h2>
            <ol className="clues">{a.clues.map((c, i) => <li key={i}><button type="button" aria-label={`${T.clue(i + 1)}: ${c.text}`} aria-pressed={shown === i} onClick={() => { if (shown === i) { map.current?.whole(); setShown(null); } else { map.current?.goTo({ x: c.x, y: c.y, label: '' }); setShown(i); } sound.key(); }}><i>{i + 1}</i><span>{c.text}</span></button></li>)}</ol>
            <p className="library"><a href={a.library} target="_blank" rel="noreferrer">{a.credit}</a></p>
            {onLeave && <Leave onLeave={onLeave} />}
          </div>
        </div>
      )}
    </div>
  );
}

/** Runs the reveal once: sounds at the right moments, and an end that a tap can bring forward. */
function useReveal(done: boolean, pins: number, exact: boolean, n: number): [() => void, boolean] {
  const [ready, setReady] = useState(0), stop = useRef<() => void>(() => {});
  useEffect(() => {
    if (!done) { setReady(0); return; }
    if (calm()) { setReady(n); if (exact) sound.exact(); else sound.stamp(); return; }
    const s = [...sound.paper(0.02), ...Array.from({ length: pins }, (_, i) => sound.pin((REVEAL.pin(i, pins) + 250) / 1000, i)).flat(), ...sound.window(REVEAL.window / 1000), ...(exact ? sound.exact((REVEAL.points + 60) / 1000) : sound.stamp((REVEAL.points + 60) / 1000))];
    const t = setTimeout(() => setReady(n), REVEAL.end); stop.current = () => { clearTimeout(t); silence(s); setReady(n); if (exact) sound.exact(); };
    return () => { clearTimeout(t); silence(s); };
  }, [done, n]);
  return [() => stop.current(), done && ready === n];
}
/** Points that count up, or down to -20. */
function Count({ to, now }: { to: number; now: boolean }) {
  const [v, set] = useState(0);
  useEffect(() => { if (now || calm()) { set(to); return; } let f = 0; const start = performance.now() + REVEAL.points; const go = (t: number) => { const k = Math.min(1, Math.max(0, (t - start) / (REVEAL.end - REVEAL.points))); set(Math.round(to * (1 - (1 - k) ** 3))); if (k < 1) f = requestAnimationFrame(go); }; f = requestAnimationFrame(go); return () => cancelAnimationFrame(f); }, [to, now]);
  return <>{v > 0 ? `+${v}` : writePoints(v)}</>;
}
const loaded = new Set<string>();
/** The next map starts loading while the clues are read. */
function preload(s: Source): void { const first = typeof s === 'string' ? s.replace(/\.dzi$/, '.webp') : s.url; if (loaded.has(first)) return; loaded.add(first); new Image().src = first; if (typeof s === 'string') void fetch(s).catch(() => {}); }
