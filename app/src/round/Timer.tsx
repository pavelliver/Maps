import { useEffect, useState } from 'react';
import { T } from '../text.ts';

const R = 44, AROUND = 2 * Math.PI * R;
/** The countdown: always a large number, plus a shape that empties. It turns loud in the last ten seconds. */
export function Timer({ left, limit }: { left: number; limit: number }) {
  const last = left <= 10, share = Math.max(0, (left - 1) / limit);
  // Screen readers hear it three times, not every second.
  const [say, setSay] = useState(''); useEffect(() => { if (left === 30 || left === 10 || left === 5) setSay(T.left(left)); }, [left]);
  return (
    <div className={`timer ${last ? 'last' : ''}`} role="timer" aria-label={T.left(left)}>
      <svg viewBox="0 0 100 100" aria-hidden="true"><circle className="track" cx="50" cy="50" r={R} /><circle className="run" cx="50" cy="50" r={R} strokeDasharray={AROUND} strokeDashoffset={AROUND * (1 - share)} /></svg>
      <i className="bar" aria-hidden="true" style={{ transform: `scaleX(${share})` }} />
      <b key={last ? left : 'calm'} aria-hidden="true">{left}</b>
      <span className="unit" aria-hidden="true">{T.seconds}</span>
      <span className="sr" aria-live="assertive">{say}</span>
    </div>
  );
}
