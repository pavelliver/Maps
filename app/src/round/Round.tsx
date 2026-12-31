import { useEffect, useMemo, useRef, useState } from 'react';
import { points, writePoints, yearsOff } from '../../../rules/points.ts';
import { T } from '../text.ts';
import { isYear, Keys, Typed } from '../ui/Keys.tsx';
import { MapView, type MapHandle, type Mark } from '../ui/MapView.tsx';
import { REVEAL, Ruler, type Guess } from '../ui/Ruler.tsx';
import { Timer } from './Timer.tsx';
import './round.css';

export interface RoundMap { id: string; title: string; firstYear: number; lastYear: number; w: number; h: number; image: string; clues: { text: string; x: number; y: number }[] }
interface Props { map: RoundMap; number: number; of: number; total: number; limit: number; others: Guess[]; onDone: (points: number) => void; onNext: () => void; /** Only for the preview page: each change jumps to the last seconds. */ jump?: number }

export function Round({ map: c, number, of, total, limit, others, onDone, onNext, jump = 0 }: Props) {
  const [typed, setTyped] = useState(''), [left, setLeft] = useState(limit), [guess, setGuess] = useState<number | null | undefined>(undefined);
  const view = useRef<MapHandle>(null), done = guess !== undefined;
  useEffect(() => { if (done) return; const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000); return () => clearInterval(t); }, [done]);
  useEffect(() => { if (!done && left === 0) setGuess(null); }, [left, done]);
  useEffect(() => { if (jump) setLeft((s) => Math.min(s, 12)); }, [jump]);
  const got = done ? points(guess, c.firstYear, c.lastYear) : 0, off = done && guess !== null ? yearsOff(guess, c.firstYear, c.lastYear) : null;
  useEffect(() => { if (done) onDone(got); }, [done]);
  const marks = useMemo<Mark[]>(() => (done ? c.clues.map((k, i) => ({ x: k.x, y: k.y, label: String(i + 1) })) : []), [done, c]);
  const pins = done ? [...(guess === null ? [] : [{ name: 'You', year: guess, you: true }]), ...others] : [];
  return (
    <div className={`round ${done ? 'done' : ''} ${!done && left <= 10 ? 'hurry' : ''}`}>
      <div className="hud">
        <p className="count"><span>{T.map}</span><b>{number}<small>/{of}</small></b></p>
        {done ? <p className="over">{T.lowest}</p> : <Timer left={left} limit={limit} />}
        <p className="total"><span>{T.total}</span><b>{writePoints(total)}</b></p>
      </div>
      <div className="plate"><MapView source={{ type: 'image', url: c.image } as never} ratio={c.h / c.w} marks={marks} handle={view} describe={T.describe} /></div>
      {!done ? (
        <div className="desk">
          <p className="ask">{T.question}</p>
          <Typed value={typed} />
          <Keys value={typed} ready={isYear(typed)} onChange={setTyped} onGuess={() => setGuess(Number(typed))} />
        </div>
      ) : (
        <div className="desk reveal">
          <Ruler first={c.firstYear} last={c.lastYear} guesses={pins} play />
          <div className="score" style={{ animationDelay: `${REVEAL.points}ms` }}>
            <p className={got < 0 ? 'win' : ''}><b>{got > 0 ? `+${got}` : writePoints(got)}</b><span>{off === null ? T.noGuess : off === 0 ? T.exact : T.off(off)}</span></p>
            <button type="button" className="btn main" onClick={onNext}>{T.next}</button>
          </div>
          <h2>{c.title}</h2>
          <ol className="clues">{c.clues.map((k, i) => <li key={i}><button type="button" onClick={() => view.current?.goTo(marks[i])}><i>{i + 1}</i><span>{k.text}</span></button></li>)}</ol>
        </div>
      )}
    </div>
  );
}
