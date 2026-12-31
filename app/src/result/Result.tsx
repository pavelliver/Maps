import { useEffect, useRef, useState } from 'react';
import type { Answer, Picture, Say, View } from '../../../rules/protocol.ts';
import { writePoints } from '../../../rules/points.ts';
import { formatWindow } from '../../../rules/years.ts';
import { sound, wakeSound } from '../sound.ts';
import { get, put } from '../store.ts';
import { T } from '../text.ts';
import { Burst } from '../round/Burst.tsx';
import { MapView, type MapHandle, type Source } from '../ui/MapView.tsx';
import { Points } from './Points.tsx';
import './result.css';

const small = (p: Picture) => `/m/${p.key}_files/9/0_0.webp`;
export function Result({ view, online, say, onHome, thumb = small, source = (p) => `/m/${p.key}.dzi` }: { view: View; online: boolean; say: (s: Say) => void; onHome: () => void; thumb?: (p: Picture) => string; source?: (p: Picture) => Source }) {
  const game = view.game!, me = view.players.find((p) => p.id === view.you)!, host = view.players.find((p) => p.host) ?? me, mine = game.map((g) => g.guesses.find((x) => x.id === view.you)!), points = mine.map((g) => g.points);
  const [before] = useState(() => get('best')), fresh = view.alone && (!before || me.total < before.total), won = !view.alone && me.place === 1, shared = view.players.filter((p) => p.place === me.place).length > 1;
  const [open, setOpen] = useState<number | null>(null), head = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (fresh) put({ best: { total: me.total, points } }); head.current?.focus({ preventScroll: true }); scrollTo(0, 0); if (fresh || won) sound.exact(0.2); else sound.stamp(0.2); }, []);
  return (
    <main className="page result" onPointerDown={wakeSound}>
      <header>
        <h1 ref={head} tabIndex={-1}>{view.alone ? T.yourTotal : won && !shared ? T.won : shared ? T.shared(me.place) : T.came(me.place)}</h1>
        <Points total={me.total} points={points} />{(fresh || won) && <Burst />}
        <p>{view.alone ? (fresh ? <strong className="fresh">{T.newBest}</strong> : T.bestIs(writePoints(before!.total))) : T.lowest}{me.exact > 0 && <> · {T.exacts(me.exact)}</>}</p>
      </header>
      {!view.alone && <ol className="standings" aria-label={T.place}>{[...view.players].sort((a, b) => a.place - b.place).map((p) => <li key={p.id} className={p.id === view.you ? 'me' : ''}><i style={{ background: `var(--p${p.tint % 8})` }}>{p.place}</i><span>{p.id === view.you ? T.you : p.name}</span><small>{p.exact ? T.exacts(p.exact) : ''}</small><b>{writePoints(p.total)}</b></li>)}</ol>}
      <div className="then">
        {me.host ? <button type="button" className="btn main big" disabled={!online} onClick={() => { sound.sent(); say({ t: 'again' }); }}>{T.again}</button> : <p className="quiet" role="status">{T.hostAgain(host.name)}</p>}
        <button type="button" className="btn plain" onClick={onHome}>{T.home}</button>
      </div>
      <section className="ten"><h2>{T.allMaps}</h2>
        <ol>{game.map((g, i) => <li key={g.map.key}><button type="button" aria-label={T.look(g.title)} onClick={() => setOpen(i)}>
          <span className="thumb"><img src={thumb(g.map)} alt="" loading="lazy" /></span>
          <span className="what"><b className="when">{formatWindow(g.first, g.last)}</b><span>{g.title}</span><small>{mine[i].year === null ? T.saidNothing : T.said(String(mine[i].year))}</small></span>
          <b className={`got ${points[i] < 0 ? 'win' : ''}`}>{points[i] > 0 ? `+${points[i]}` : writePoints(points[i])}</b></button></li>)}</ol>
      </section>
      {open !== null && <Again g={game[open]} source={source(game[open].map)} onClose={() => setOpen(null)} />}
    </main>
  );
}
/** One map of the finished game, with its clues. */
function Again({ g, source, onClose }: { g: Answer & { map: Picture }; source: Source; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null), map = useRef<MapHandle>(null);
  useEffect(() => { const d = box.current!; d.showModal(); return () => d.close(); }, []);
  const [marks] = useState(() => g.clues.map((c, i) => ({ x: c.x, y: c.y, label: String(i + 1) })));
  return (
    <dialog ref={box} className="look" aria-label={g.title} onCancel={onClose} onClose={onClose}>
      <div className="plate"><MapView source={source} ratio={g.map.h / g.map.w} marks={marks} describe={T.describe} handle={map} /></div>
      <div className="story"><p className="head"><b>{formatWindow(g.first, g.last)}</b><button type="button" className="btn main" onClick={onClose}>{T.close}</button></p><h2>{g.title}</h2>
        <ol className="clues">{g.clues.map((c, i) => <li key={i}><button type="button" onClick={() => map.current?.goTo(marks[i])}><i>{i + 1}</i><span>{c.text}</span></button></li>)}</ol>
        <p className="library"><a href={g.library} target="_blank" rel="noreferrer">{g.credit}</a></p></div>
    </dialog>
  );
}
