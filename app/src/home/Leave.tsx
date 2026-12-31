import { useState } from 'react';
import { T } from '../text.ts';
/** Leaving asks once more, in the same place. */
export function Leave({ onLeave }: { onLeave: () => void }) {
  const [sure, set] = useState(false);
  return sure ? <p className="sure"><span>{T.leaveSure}</span><button type="button" className="btn plain" onClick={onLeave}>{T.leave}</button><button type="button" className="btn plain" onClick={() => set(false)}>{T.stay}</button></p> : <button type="button" className="btn plain" onClick={() => set(true)}>{T.leave}</button>;
}
