import { DurableObject } from 'cloudflare:workers';
import maps from '../out/server/atlas.json';
import type { Hear, Say } from '../rules/protocol.ts';
import { apply, gone, hello, LIFETIME, newRoom, tick, view, wake, type Atlas, type GameMap, type Room as State } from '../rules/room.ts';

export interface Env { ROOM: DurableObjectNamespace<Room>; ASSETS: Fetcher; MAPS?: R2Bucket }
const atlas: Atlas = new Map((maps as GameMap[]).map((m) => [m.key, m]));
const TABLE = 'CREATE TABLE IF NOT EXISTS room (id INTEGER PRIMARY KEY, state TEXT NOT NULL)';
/** Letters that cannot be mistaken for one another. */
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ', LONGEST_MESSAGE = 24_000;
const newCode = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => LETTERS[n % LETTERS.length]).join('');

export default {
  async fetch(req, env) {
    const url = new URL(req.url), room = /^\/api\/rooms\/([A-Z]{4})$/.exec(url.pathname);
    if (url.pathname === '/api/rooms' && req.method === 'POST') {
      const alone = url.searchParams.get('alone') === '1';
      for (let i = 0; i < 20; i++) { const code = newCode(); if (await env.ROOM.get(env.ROOM.idFromName(code)).make(code, alone)) return Response.json({ code }, { headers: { 'cache-control': 'no-store' } }); }
      return Response.json({ error: 'busy' }, { status: 503 });
    }
    if (room) {
      const from = req.headers.get('origin');
      if (req.headers.get('upgrade') !== 'websocket') return new Response('A game connection is expected here.', { status: 426 });
      if (from && new URL(from).host !== url.host) return new Response('This page may not join.', { status: 403 });
      return env.ROOM.get(env.ROOM.idFromName(room[1])).fetch(req);
    }
    if (url.pathname.startsWith('/api/')) return new Response('Not found', { status: 404 });
    if (url.pathname.startsWith('/m/') && env.MAPS) {
      if (req.method !== 'GET' || !/^\/m\/[a-z]{12}(\.dzi|\.webp|_files\/\d{1,2}\/\d{1,3}_\d{1,3}\.webp|-\d\.webp)$/.test(url.pathname)) return new Response('Not found', { status: 404 });
      const file = await env.MAPS.get(url.pathname.slice(3));
      return file ? new Response(file.body, { headers: { 'content-type': url.pathname.endsWith('.dzi') ? 'application/xml' : 'image/webp', 'cache-control': 'public, max-age=31536000, immutable' } }) : new Response('Not found', { status: 404 });
    }
    return env.ASSETS.fetch(req);
  },
} satisfies ExportedHandler<Env>;

/** One room. The state is one row, written after every change, so the room can sleep and wake at any moment. */
export class Room extends DurableObject<Env> {
  private room: State | null = null;
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec(TABLE);
    const row = ctx.storage.sql.exec<{ state: string }>('SELECT state FROM room WHERE id = 1').toArray()[0];
    if (row) this.room = JSON.parse(row.state);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  async make(code: string, alone: boolean): Promise<boolean> {
    if (this.room && Date.now() < this.room.made + LIFETIME) return false;
    this.room = newRoom(code, alone, Date.now()); await this.keep(); return true;
  }

  async fetch(): Promise<Response> {
    const pair = new WebSocketPair(); this.ctx.acceptWebSocket(pair[1]);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer): Promise<void> {
    if (typeof data !== 'string' || data.length > LONGEST_MESSAGE) return ws.close(1009, 'too long');
    let say: Say; try { say = JSON.parse(data); } catch { return; }
    if (!say || typeof say !== 'object') return;
    const r = this.room; if (!r) { this.tell(ws, { t: 'trouble', why: 'no-room' }); return ws.close(4004, 'no room'); }
    let id = this.who(ws);
    if (say.t === 'hello') {
      if (id) return;
      const seat = hello(r, say, crypto.randomUUID().slice(0, 8));
      if ('why' in seat) { this.tell(ws, { t: 'trouble', why: seat.why }); return ws.close(4001, seat.why); }
      id = seat.id;
      for (const old of this.ctx.getWebSockets()) if (old !== ws && this.who(old) === id) { old.serializeAttachment(null); old.close(4000, 'opened elsewhere'); }
      ws.serializeAttachment({ id });
    } else if (id) apply(r, id, say, Date.now(), atlas); else return;
    if (say.t === 'leave') { ws.serializeAttachment(null); ws.close(1000, 'left'); }
    await this.keep(); this.show();
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    const id = this.who(ws); ws.serializeAttachment(null);
    if (!this.room || !id || this.ctx.getWebSockets().some((o) => o !== ws && this.who(o) === id)) return;
    gone(this.room, id, Date.now()); await this.keep(); this.show(ws);
  }
  webSocketError(ws: WebSocket): Promise<void> { return this.webSocketClose(ws); }

  async alarm(): Promise<void> {
    if (!this.room) return;
    if (Date.now() >= this.room.made + LIFETIME) {
      for (const ws of this.ctx.getWebSockets()) ws.close(4004, 'over');
      this.room = null; await this.ctx.storage.deleteAll(); return;
    }
    tick(this.room, Date.now(), atlas); await this.keep(); this.show();
  }

  private who(ws: WebSocket): string | null { return (ws.deserializeAttachment() as { id: string } | null)?.id ?? null; }
  private tell(ws: WebSocket, m: Hear): void { try { ws.send(JSON.stringify(m)); } catch { /* the phone is gone; its close event follows */ } }
  /** Every phone gets its own view of the room. */
  private show(except?: WebSocket): void { const now = Date.now(); for (const ws of this.ctx.getWebSockets()) { const id = this.who(ws); if (id && ws !== except) this.tell(ws, view(this.room!, id, now, atlas)); } }
  private async keep(): Promise<void> {
    this.ctx.storage.sql.exec(TABLE); // an expired room has cleared its storage
    this.ctx.storage.sql.exec('INSERT OR REPLACE INTO room (id, state) VALUES (1, ?)', JSON.stringify(this.room));
    await this.ctx.storage.setAlarm(Math.max(Date.now() + 20, wake(this.room!)));
  }
}
