import { useCallback, useEffect, useRef, useState } from 'react';
import type { Limit, Say } from '../../rules/protocol.ts';
import { Home } from './home/Home.tsx';
import { Lobby } from './home/Lobby.tsx';
import { Name } from './home/Name.tsx';
import { Live, useLink } from './net/link.ts';
import { Result } from './result/Result.tsx';
import { Round } from './round/Round.tsx';
import { get, put, saw, seat, type Seat } from './store.ts';
import { T } from './text.ts';

type Where = { at: 'home' } | { at: 'name'; code: string | null } | { at: 'room'; seat: Seat; first?: Say[] };
const inPath = () => /^\/([a-z]{4})$/i.exec(location.pathname)?.[1].toUpperCase() ?? null;
const path = (code: string | null) => { const p = code ? `/${code}` : '/'; if (location.pathname !== p) history.pushState(null, '', p); };
/** Where a fresh page starts: at your seat, at the door of the room in the address, or at home. */
function begin(): Where {
  const code = inPath(), s = seat();
  if (code) return s?.code === code ? { at: 'room', seat: s } : { at: 'name', code };
  return s?.alone ? { at: 'room', seat: s } : { at: 'home' };
}

export function App() {
  const [where, setWhere] = useState<Where>(begin), [failed, setFailed] = useState(false);
  useEffect(() => { const f = () => { const c = inPath(), s = seat(); setWhere(c ? (s?.code === c ? { at: 'room', seat: s } : { at: 'name', code: c }) : { at: 'home' }); }; addEventListener('popstate', f); return () => removeEventListener('popstate', f); }, []);
  const home = useCallback(() => { put({ seat: null }); path(null); setWhere({ at: 'home' }); }, []);
  const sit = (code: string, alone: boolean, first?: Say[]) => { const s: Seat = { code, alone, secret: crypto.randomUUID(), at: Date.now() }; put({ seat: s }); if (!alone) path(code); setWhere({ at: 'room', seat: s, first }); };
  const open = async (alone: boolean, first?: Say[]) => {
    try { const r = await fetch(`/api/rooms${alone ? '?alone=1' : ''}`, { method: 'POST' }); if (!r.ok) throw new Error(); sit(((await r.json()) as { code: string }).code, alone, first); } catch { setFailed(true); }
  };
  if (failed) return <Message head={T.noServer[0]} text={T.noServer[1]} act={T.retry} onAct={() => setFailed(false)} />;
  if (where.at === 'home') return <Home back={seat()?.code ?? null} onBack={() => { const s = seat(); if (s) { path(s.alone ? null : s.code); setWhere({ at: 'room', seat: s }); } }} onAlone={(limit) => open(true, [{ t: 'limit', limit }, { t: 'start' }])} onOpen={() => (get('name') ? open(false) : setWhere({ at: 'name', code: null }))} onJoin={(code) => { path(code); setWhere({ at: 'name', code }); }} />;
  if (where.at === 'name') return <Name code={where.code} onBack={() => { path(null); setWhere({ at: 'home' }); }} onDone={() => (where.code ? sit(where.code, false) : open(false))} />;
  return <Room key={where.seat.secret} seat={where.seat} first={where.first} onHome={home} onDoor={(code) => { put({ seat: null }); setWhere({ at: 'name', code }); }} />;
}

function Room({ seat: s, first, onHome, onDoor }: { seat: Seat; first?: Say[]; onHome: () => void; onDoor: (code: string) => void }) {
  const [link, setLink] = useState<Live | null>(null), [again, setAgain] = useState(0), sent = useRef(false);
  useEffect(() => { const l = new Live(s.code, { t: 'hello', name: get('name') || T.you, secret: s.secret, seen: get('seen') }); setLink(l); return () => l.close(); }, [s.code, again]);
  if (!link) return <main className="page" />;
  return <Inside key={again} link={link} s={s} first={sent.current ? undefined : first} onSent={() => { sent.current = true; }} onHome={onHome} onDoor={onDoor} onAgain={() => setAgain(again + 1)} />;
}
function Inside({ link, s, first, onSent, onHome, onDoor, onAgain }: { link: Live; s: Seat; first?: Say[]; onSent: () => void; onHome: () => void; onDoor: (c: string) => void; onAgain: () => void }) {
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
  if (view.phase === 'lobby') return <Lobby view={view} online={online} say={say} onLeave={leave} />;
  if (view.phase === 'end') return <Result view={view} online={online} say={say} onHome={leave} />;
  return <Round view={view} at={at} online={online} say={say} source={(p) => `/m/${p.key}.dzi`} onLeave={leave} />;
}
function Gone({ onHome }: { onHome: () => void }) { useEffect(onHome, []); return <main className="page" />; }
function Message({ head, text, act, onAct, other }: { head: string; text: string; act: string; onAct: () => void; other?: { act: string; on: () => void } }) {
  const h = useRef<HTMLHeadingElement>(null); useEffect(() => h.current?.focus(), []);
  return <main className="page mid"><h1 ref={h} tabIndex={-1}>{head}</h1><p>{text}</p><button type="button" className="btn main" onClick={onAct}>{act}</button>{other && <button type="button" className="btn plain" onClick={other.on}>{other.act}</button>}</main>;
}
export type { Limit };
