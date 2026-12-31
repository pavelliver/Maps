import { useCallback, useEffect, useRef, useState } from 'react';
import type { Limit, Picture, Say } from '../../rules/protocol.ts';
import { Home } from './home/Home.tsx';
import { Lobby } from './home/Lobby.tsx';
import { Name } from './home/Name.tsx';
import { useLink, type Link } from './net/link.ts';
import { Result } from './result/Result.tsx';
import { Round } from './round/Round.tsx';
import { get, put, saw, seat, type Seat } from './store.ts';
import { T } from './text.ts';
import type { Source } from './ui/MapView.tsx';

/** Where the rooms live: on the game's server, or in the page itself. */
export interface Service {
  open(alone: boolean): Promise<string>;
  enter(code: string, alone: boolean, hello: Extract<Say, { t: 'hello' }>): Link;
  code(): string | null; address(code: string | null): void; link(code: string): string;
  source(p: Picture): Source; thumb(p: Picture): string; note?: string;
}
type Where = { at: 'home' } | { at: 'name'; code: string | null } | { at: 'room'; seat: Seat; first?: Say[] };
/** Where a fresh page starts: at your seat, at the door of the room in the address, or at home. */
function begin(on: Service): Where {
  const code = on.code(), s = seat();
  if (code) return s?.code === code ? { at: 'room', seat: s } : { at: 'name', code };
  return s?.alone ? { at: 'room', seat: s } : { at: 'home' };
}

export function App({ on }: { on: Service }) {
  const path = on.address, [where, setWhere] = useState<Where>(() => begin(on)), [failed, setFailed] = useState(false);
  useEffect(() => { const f = () => { const c = on.code(), s = seat(); setWhere(c ? (s?.code === c ? { at: 'room', seat: s } : { at: 'name', code: c }) : { at: 'home' }); }; addEventListener('popstate', f); addEventListener('hashchange', f); return () => { removeEventListener('popstate', f); removeEventListener('hashchange', f); }; }, []);
  const home = useCallback(() => { put({ seat: null }); path(null); setWhere({ at: 'home' }); }, []);
  const sit = (code: string, alone: boolean, first?: Say[]) => { const s: Seat = { code, alone, secret: crypto.randomUUID(), at: Date.now() }; put({ seat: s }); if (!alone) path(code); setWhere({ at: 'room', seat: s, first }); };
  const open = async (alone: boolean, first?: Say[]) => {
    try { sit(await on.open(alone), alone, first); } catch { setFailed(true); }
  };
  if (failed) return <Message head={T.noServer[0]} text={T.noServer[1]} act={T.retry} onAct={() => setFailed(false)} />;
  if (where.at === 'home') return <Home note={on.note} back={seat()?.code ?? null} onBack={() => { const s = seat(); if (s) { path(s.alone ? null : s.code); setWhere({ at: 'room', seat: s }); } }} onAlone={(limit) => open(true, [{ t: 'limit', limit }, { t: 'start' }])} onOpen={() => (get('name') ? open(false) : setWhere({ at: 'name', code: null }))} onJoin={(code) => { path(code); setWhere({ at: 'name', code }); }} />;
  if (where.at === 'name') return <Name code={where.code} onBack={() => { path(null); setWhere({ at: 'home' }); }} onDone={() => (where.code ? sit(where.code, false) : open(false))} />;
  return <Room on={on} key={where.seat.secret} seat={where.seat} first={where.first} onHome={home} onDoor={(code) => { put({ seat: null }); setWhere({ at: 'name', code }); }} />;
}

function Room({ on, seat: s, first, onHome, onDoor }: { on: Service; seat: Seat; first?: Say[]; onHome: () => void; onDoor: (code: string) => void }) {
  const [link, setLink] = useState<Link | null>(null), [again, setAgain] = useState(0), sent = useRef(false);
  useEffect(() => { const l = on.enter(s.code, s.alone, { t: 'hello', name: get('name') || T.you, secret: s.secret, seen: get('seen') }); setLink(l); return () => l.close(); }, [s.code, again]);
  if (!link) return <main className="page" />;
  return <Inside on={on} key={again} link={link} s={s} first={sent.current ? undefined : first} onSent={() => { sent.current = true; }} onHome={onHome} onDoor={onDoor} onAgain={() => setAgain(again + 1)} />;
}
function Inside({ on, link, s, first, onSent, onHome, onDoor, onAgain }: { on: Service; link: Link; s: Seat; first?: Say[]; onSent: () => void; onHome: () => void; onDoor: (c: string) => void; onAgain: () => void }) {
  const { view, trouble, online, at } = useLink(link), say = (m: Say) => link.say(m), leave = () => { say({ t: 'leave' }); onHome(); };
  useEffect(() => { if (view?.phase === 'lobby' && first) { onSent(); first.forEach(say); } }, [view?.phase]);
  useEffect(() => { if (view?.round) saw(view.round.map.key); }, [view?.round?.map.key]);
  useEffect(() => { document.title = view?.phase === 'lobby' && !view.alone ? `${T.room} ${view.code} · ${T.name}` : T.name; return () => { document.title = T.name; }; }, [view?.phase, view?.code]);
  if (trouble) {
    const [head, text] = T.trouble[trouble];
    // An old game alone that is over needs no explanation.
    if (trouble === 'no-room' && s.alone) return <Gone onHome={onHome} />;
    return trouble === 'elsewhere' ? <Message head={head} text={text} act={T.comeBack} onAct={onAgain} /> : <Message head={head} text={text} act={T.home} onAct={onHome} other={trouble === 'started' ? { act: T.retry, on: () => onDoor(s.code) } : undefined} />;
  }
  if (!view || (view.alone && view.phase === 'lobby')) return <main className="page"><p className="quiet" role="status">{T.connecting}</p></main>;
  if (view.phase === 'lobby') return <Lobby link={on.link(view.code)} view={view} online={online} say={say} onLeave={leave} />;
  if (view.phase === 'end') return <Result thumb={on.thumb} source={on.source} view={view} online={online} say={say} onHome={leave} />;
  return <Round view={view} at={at} online={online} say={say} source={on.source} onLeave={leave} />;
}
function Gone({ onHome }: { onHome: () => void }) { useEffect(onHome, []); return <main className="page" />; }
function Message({ head, text, act, onAct, other }: { head: string; text: string; act: string; onAct: () => void; other?: { act: string; on: () => void } }) {
  const h = useRef<HTMLHeadingElement>(null); useEffect(() => h.current?.focus(), []);
  return <main className="page mid"><h1 ref={h} tabIndex={-1}>{head}</h1><p>{text}</p><button type="button" className="btn main" onClick={onAct}>{act}</button>{other && <button type="button" className="btn plain" onClick={other.on}>{other.act}</button>}</main>;
}
export type { Limit };
