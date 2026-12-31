import type { Say } from '../../../rules/protocol.ts';
import { apply, hello, newRoom, tick, view, type Atlas, type GameMap, type Room } from '../../../rules/room.ts';
import { Base } from '../net/link.ts';

const KEY = 'yotm.solo';
/** A game alone, entirely in this browser. It survives a reload. */
export class Solo extends Base {
  private r: Room; private atlas: Atlas; private id: string; private timer: number;
  constructor(maps: GameMap[], code: string, me: Extract<Say, { t: 'hello' }>) {
    super(); this.atlas = new Map(maps.map((m) => [m.key, m])); let old: Room | null = null;
    try { old = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Room | null; } catch { /* a new game */ }
    this.r = old?.code === code && old.maps.every((k) => this.atlas.has(k)) ? old : newRoom(code, true, Date.now());
    const s = hello(this.r, me, me.secret.slice(0, 6)); this.id = 'id' in s ? s.id : ''; this.timer = window.setInterval(() => { const was = this.r.phase; tick(this.r, Date.now(), this.atlas); if (this.r.phase !== was) this.show(); }, 200); this.show();
  }
  private show() { try { localStorage.setItem(KEY, JSON.stringify(this.r)); } catch { /* not remembered */ } this.set({ view: view(this.r, this.id, Date.now(), this.atlas), online: true, at: performance.now() }); }
  say(s: Say) { apply(this.r, this.id, s, Date.now(), this.atlas); this.show(); }
  close() { clearInterval(this.timer); }
}
