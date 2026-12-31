import { useState } from 'react';
import { LONGEST_NAME } from '../../../rules/protocol.ts';
import { sound, wakeSound } from '../sound.ts';
import { get, put } from '../store.ts';
import { T } from '../text.ts';

export function Name({ code, onBack, onDone }: { code: string | null; onBack: () => void; onDone: () => void }) {
  const [v, set] = useState(get('name')), [empty, setEmpty] = useState(false);
  return (
    <main className="page mid">
      <h1>{T.who}</h1><p id="why">{T.whoWhy}</p>
      <form className="name" onSubmit={(e) => { e.preventDefault(); const n = v.trim(); if (!n) { setEmpty(true); return; } put({ name: n }); wakeSound(); sound.sent(); onDone(); }}>
        <label className="sr" htmlFor="name">{T.nameField}</label>
        <input id="name" value={v} maxLength={LONGEST_NAME} autoFocus autoComplete="nickname" enterKeyHint="go" aria-describedby="why" aria-invalid={empty} onChange={(e) => { set(e.target.value); setEmpty(false); }} />
        {empty && <p className="wrong" role="alert">{T.trouble.name[0]}</p>}
        <button type="submit" className="btn main big">{code ? T.toRoom(code) : T.open}</button>
      </form>
      <button type="button" className="btn plain" onClick={onBack}>{T.cancel}</button>
    </main>
  );
}
