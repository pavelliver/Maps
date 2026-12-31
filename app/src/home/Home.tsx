import { useState } from 'react';
import { Points } from '../result/Points.tsx';
import { sound, wakeSound } from '../sound.ts';
import { get, put } from '../store.ts';
import { T } from '../text.ts';
import { Ruler } from '../ui/Ruler.tsx';
import { Choose } from './Choose.tsx';
import { Code } from './Code.tsx';
import picture from './home.webp';

interface Props { note?: string; back: string | null; onBack: () => void; onAlone: (limit: 0 | 60) => void; onOpen: () => void; onJoin: (code: string) => void }
export function Home({ note, back, onBack, onAlone, onOpen, onJoin }: Props) {
  const [limit, setLimit] = useState(get('aloneLimit')), [busy, setBusy] = useState(false), best = get('best');
  const go = (f: () => void) => () => { if (busy) return; setBusy(true); wakeSound(); sound.sent(); f(); setTimeout(() => setBusy(false), 4000); };
  return (
    <main className="home">
      <div className="art" aria-hidden="true"><img src={picture} alt="" width={1300} height={1248} /></div>
      <header><h1>{T.name}</h1><p>{T.short} <b>{T.lowest}.</b></p></header>
      <div className="ways">
        {back && <button type="button" className="btn white" onClick={onBack}>{T.back(back)}</button>}
        <div className="solo">
          <button type="button" className="btn main big" disabled={busy} onClick={go(() => onAlone(limit))}>{T.alone}</button>
          <Choose label={T.clock} name="alone" value={limit} options={[0, 60]} write={T.seconds} onChange={(v) => { setLimit(v); put({ aloneLimit: v }); }} />
        </div>
        <button type="button" className="btn white big" disabled={busy} onClick={go(onOpen)}>{T.open}</button>
        <Code onJoin={onJoin} />
      </div>
      {best ? <section className="record" aria-label={T.best}><h2>{T.best}</h2><Points total={best.total} points={best.points} /></section>
        : <section className="how"><h2>{T.how}</h2><Ruler first={1648} last={1659} guesses={[{ name: T.you, year: 1700, you: true }]} /><p>{T.example} <b>{T.exampleExact}</b></p></section>}
      {note && <p className="note">{note}</p>}
    </main>
  );
}
