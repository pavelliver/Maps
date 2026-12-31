import { useRef, useState } from 'react';
import { T } from '../text.ts';

/** Four boxes for the code of a room. Pasting a whole code or link works too. */
export function Code({ onJoin }: { onJoin: (code: string) => void }) {
  const [v, set] = useState(''), box = useRef<HTMLInputElement>(null), ready = /^[A-Z]{4}$/.test(v);
  const read = (s: string) => { const link = /\/([a-z]{4})\/?$/i.exec(s.trim()); set((link ? link[1] : s.replace(/[^a-z]/gi, '')).toUpperCase().slice(0, 4)); };
  return (
    <form className="code" onSubmit={(e) => { e.preventDefault(); if (ready) onJoin(v); else box.current?.focus(); }}>
      <label htmlFor="code">{T.join}</label>
      <div className="boxes">
        <input id="code" ref={box} value={v} onChange={(e) => read(e.target.value)} autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false} enterKeyHint="go" inputMode="text" />
        {[0, 1, 2, 3].map((i) => <i key={i} aria-hidden="true" className={i === Math.min(v.length, 3) ? 'now' : ''}>{v[i] ?? ''}</i>)}
      </div>
      <button type="submit" className="btn main" disabled={!ready}>{T.joinGo}</button>
    </form>
  );
}
