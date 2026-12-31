import type { Say, Trouble } from '../../../rules/protocol.ts';
import { apply, gone, hello, newRoom, tick, view, type Atlas, type GameMap, type Room } from '../../../rules/room.ts';
import { Base } from '../net/link.ts';
import { pack, sound, unpack, type Packed } from './pack.ts';

/** The part of claude.ai's "room" that is used here: people who have this page open see each other's small notes. */
export interface Peer { peer: string; sameTab: boolean; kind: string; presence: Record<string, unknown> }
export interface Group { presence(p: Record<string, unknown>): Promise<void>; peers(): readonly Peer[]; onPeers(f: () => void, e?: () => void): () => void; connected(): boolean; onConnection(f: (on: boolean) => void, e?: () => void): () => void; leave(): Promise<void> }
export interface Claude { use(n: 'room'): Promise<{ join(name: string): Promise<Group> } | null> }

/** A seat's note: who I am, when I sat down, what I have asked for lately. */
interface Note { id: string; name: string; at: number; seen: number[]; say: [number, Say][] }
/** Nobody answers for this long: the room does not exist. */
const SILENCE = 7000;
/** The phone that runs the game is gone this long: the next one takes over. */
const HANDOVER = 3000;

/**
 * A room without a server of its own. One phone runs the rules and shows the state of the room to all others;
 * they answer with notes of their own. If that phone leaves, the next player's phone carries on from the last state.
 */
export class Table extends Base {
  private g: Group | null = null; private r: Room | null = null; private atlas: Atlas; private keys: string[]; private v: [number, number] = [0, 0]; private leads = false;
  private ahead = -Infinity; private done = new Map<string, number>(); private no: Record<string, string> = {}; private said: [number, Say][] = []; private n = 0; private me: Extract<Say, { t: 'hello' }>; private born = Date.now(); private lost = 0; private timer = 0; private shut = false; private off: (() => void)[] = [];
  constructor(maps: GameMap[], code: string, me: Extract<Say, { t: 'hello' }>, lead: boolean, claude: Claude) {
    super(); this.me = me; this.keys = maps.map((m) => m.key); this.atlas = new Map(maps.map((m) => [m.key, m]));
    void this.enter(code, lead, claude);
  }
  private async enter(code: string, lead: boolean, claude: Claude) {
    try { const all = await claude.use('room'); if (!all) throw new Error(); this.g = await all.join(`game-${code.toLowerCase()}`); } catch { this.set({ trouble: 'signed-out' }); return; }
    if (this.shut) { void this.g.leave(); return; }
    if (lead) { this.r = newRoom(code, false, Date.now()); this.v = [1, 0]; this.leads = true; }
    this.off.push(this.g.onPeers(() => this.look(), () => this.set({ online: false })), this.g.onConnection((on) => this.set({ online: on }), () => this.set({ online: false })));
    this.born = Date.now(); this.note(); this.timer = window.setInterval(() => this.look(), 250); this.look();
  }
  private note() { const seen = (this.me.seen ?? []).map((k) => this.keys.indexOf(k)).filter((i) => i >= 0).slice(0, 120); void this.g?.presence({ me: { id: this.me.secret, name: this.me.name, at: this.born, seen, say: this.said } satisfies Note }).catch(() => {}); }
  /** Everything that happens starts here: someone's note changed, or a quarter of a second has passed. */
  private look() {
    if (!this.g || this.shut) return; const now = Date.now(), peers = this.g.peers().filter((p) => p.kind === 'viewer');
    // The newest state wins, whoever shows it. An older leader steps back.
    let best: Packed | null = null, by: Peer | null = null;
    for (const p of peers) { const s = p.presence.s; if (p.sameTab || !sound(s, this.keys.length)) continue; if (!best || s.v[0] > best.v[0] || (s.v[0] === best.v[0] && s.v[1] > best.v[1])) { best = s; by = p; } }
    const twin = peers.find((p) => !p.sameTab && (p.presence.me as Note | undefined)?.id === this.me.secret && (p.presence.me as Note).at > this.born);
    if (twin) { this.set({ trouble: 'elsewhere' }); this.close(); return; }
    if (best && (!this.leads || best.v[0] > this.v[0])) {
      if (this.leads) { this.leads = false; void this.g.presence({ s: null }).catch(() => {}); }
      if (best.v[0] !== this.v[0] || best.v[1] !== this.v[1]) { if (best.v[0] !== this.v[0]) this.ahead = -Infinity; this.ahead = Math.max(this.ahead, best.now - now); this.v = best.v; this.r = unpack(best, this.keys); this.no = best.no ?? {}; this.done = new Map(best.d); this.show(); }
      this.lost = 0; if (by && this.no[this.me.secret] && !this.r!.players.some((p) => p.secret === this.me.secret)) { this.set({ trouble: this.no[this.me.secret] as Trouble }); this.close(); return; }
    } else if (!this.leads) {
      if (!this.r) { if (now - this.born > SILENCE && this.g.connected()) { this.set({ trouble: 'no-room' }); this.close(); } return; }
      this.lost ||= now; if (now - this.lost > HANDOVER && this.g.connected() && this.heir(peers)) this.take(now);
    }
    if (this.leads) this.lead(peers, now);
  }
  /** The first player, in seat order after the lost one, whose phone is still here. */
  private heir(peers: readonly Peer[]) { const here = new Set(peers.map((p) => (p.presence.me as Note | undefined)?.id)); return this.r!.players.find((p) => here.has(p.secret))?.secret === this.me.secret; }
  private take(now: number) { const r = this.r!, shift = now - (now + (Number.isFinite(this.ahead) ? this.ahead : 0)); for (const x of r.rounds) if (x.endsAt !== null) x.endsAt += shift; for (const p of r.players) if (p.awaySince !== null) p.awaySince += shift; this.v = [this.v[0] + 1, 0]; this.leads = true; this.lost = 0; this.ahead = 0; }
  private lead(peers: readonly Peer[], now: number) {
    const r = this.r!, before = JSON.stringify([r, this.no]), here = new Set<string>();
    for (const p of [...peers].sort((a, b) => ((a.presence.me as Note)?.at ?? 0) - ((b.presence.me as Note)?.at ?? 0))) {
      const m = p.presence.me as Note | undefined; if (!m || typeof m.id !== 'string' || typeof m.name !== 'string') continue; here.add(m.id);
      const known = r.players.find((x) => x.secret === m.id), left = (this.done.get(`${m.id}/${m.at}`) ?? -1) >= 1e9;
      if (!left && (!known || !known.here)) { const seen = (Array.isArray(m.seen) ? m.seen : []).map((i) => this.keys[i]).filter(Boolean), a = hello(r, { t: 'hello', name: m.name, secret: m.id, seen }, m.id.slice(0, 6)); if ('why' in a) this.no[m.id] = a.why; else { delete this.no[m.id]; const s = r.players.find((x) => x.id === a.id)!; if (!s.seen.length) s.seen = seen; } }
      const seat = r.players.find((x) => x.secret === m.id), key = `${m.id}/${m.at}`; if (!seat || !Array.isArray(m.say)) continue;
      if (!seat.seen.length) seat.seen = (Array.isArray(m.seen) ? m.seen : []).map((i) => this.keys[i]).filter(Boolean);
      for (const [n, what] of m.say) if (n > (this.done.get(key) ?? 0) && what && typeof what === 'object') { this.done.set(key, what.t === 'leave' ? 1e9 : n); apply(r, seat.id, what, now, this.atlas); }
    }
    for (const p of r.players) if (p.here && !here.has(p.secret)) gone(r, p.id, now);
    tick(r, now, this.atlas);
    if (JSON.stringify([r, this.no]) !== before || this.v[1] === 0) { this.v = [this.v[0], this.v[1] + 1]; void this.g!.presence({ s: pack(r, this.keys, this.v, now, this.no, this.done) }).catch(() => {}); this.show(); }
  }
  private show() { const r = this.r!, p = r.players.find((x) => x.secret === this.me.secret); if (!p) return; this.set({ view: view(r, p.id, Date.now() + (this.leads || !Number.isFinite(this.ahead) ? 0 : this.ahead), this.atlas), online: this.g!.connected(), at: performance.now(), trouble: null }); }
  say(s: Say) { if (!this.g || this.shut) return; this.said = [...this.said, [++this.n, s] as [number, Say]].slice(-4); this.note(); this.look(); }
  /** After "leave" the note stays for a moment, so that the others hear it. */
  close() { if (this.shut) return; this.shut = true; clearInterval(this.timer); this.off.forEach((f) => f()); const g = this.g; if (g) setTimeout(() => void g.leave().catch(() => {}), 600); }
}
