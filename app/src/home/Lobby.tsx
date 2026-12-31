import qrcode from 'qrcode-generator';
import { useEffect, useMemo, useRef, useState } from 'react';
import { LIMITS, type Say, type View } from '../../../rules/protocol.ts';
import { initials } from '../round/Round.tsx';
import { sound, wakeSound } from '../sound.ts';
import { T } from '../text.ts';
import { Choose } from './Choose.tsx';
import { Leave } from './Leave.tsx';

export function Lobby({ view, online, say, onLeave }: { view: View; online: boolean; say: (s: Say) => void; onLeave: () => void }) {
  const me = view.players.find((p) => p.id === view.you)!, host = view.players.find((p) => p.host) ?? me, here = view.players.filter((p) => p.here).length, link = `${location.origin}/${view.code}`, [copied, setCopied] = useState(false);
  const count = useRef(view.players.length); useEffect(() => { if (view.players.length > count.current) sound.pin(0, view.players.length); count.current = view.players.length; }, [view.players.length]);
  const share = async () => {
    wakeSound();
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: T.name, text: `${T.name}, ${T.room.toLowerCase()} ${view.code}`, url: link }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { setCopied(false); }
  };
  return (
    <main className="page lobby" onPointerDown={wakeSound}>
      <section className="invite">
        <h1><small>{T.room}</small><span aria-label={[...view.code].join(' ')}>{view.code}</span></h1>
        <Qr text={link} /><p className="hint">{T.scan}</p>
        <button type="button" className="btn white" onClick={share}>{T.share}</button>
        <p className="link">{link.replace(/^https?:\/\//, '')}</p><p className="sr" role="status">{copied ? T.copied : ''}</p>{copied && <p className="copied" aria-hidden="true">{T.copied}</p>}
      </section>
      <section className="crew">
        <h2>{T.players(view.players.length)}</h2>
        <ul>{view.players.map((p) => <li key={p.id} className={p.here ? '' : 'away'}><i style={{ background: `var(--p${p.tint % 8})` }}>{initials(p.name)}</i><span>{p.name}{p.id === view.you ? ` (${T.you.toLowerCase()})` : ''}</span>{p.host && <small>{T.isHost}</small>}</li>)}</ul>
        {me.host ? <>
          <Choose label={T.time} name="limit" value={view.limit} options={[30, 60, 120, 0] as typeof LIMITS[number][]} write={T.seconds} onChange={(limit) => say({ t: 'limit', limit })} />
          <button type="button" className="btn main big" disabled={here < 2 || !online} onClick={() => { sound.sent(); say({ t: 'start' }); }}>{here < 2 ? T.needTwo : T.start}</button>
        </> : <p className="quiet" role="status">{T.hostStarts(host.name)}<br />{T.time}: {T.seconds(view.limit)}</p>}
        {!online && <p className="quiet" role="status">{T.offline}</p>}
        <Leave onLeave={onLeave} />
      </section>
    </main>
  );
}
function Qr({ text }: { text: string }) {
  const [d, n] = useMemo(() => { const q = qrcode(0, 'M'); q.addData(text); q.make(); const c = q.getModuleCount(); let s = ''; for (let y = 0; y < c; y++) for (let x = 0; x < c; x++) if (q.isDark(y, x)) s += `M${x} ${y}h1v1h-1z`; return [s, c]; }, [text]);
  return <svg className="qr" viewBox={`-3 -3 ${n + 6} ${n + 6}`} role="img" aria-label={`QR code for ${text}`} shapeRendering="crispEdges"><rect x={-3} y={-3} width={n + 6} height={n + 6} fill="#fff" /><path d={d} fill="#101c4d" /></svg>;
}
