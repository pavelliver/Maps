import { existsSync, readdirSync, readFileSync } from 'node:fs';
import type { Year } from '../../rules/years.ts';

export type Kind = 'region' | 'antique' | 'themed';
/** A rectangle on the scan, in pixels of the original, that shows a year. */
export interface Patch { x: number; y: number; w: number; h: number; says: string }
export interface MapRecord {
  id: string; kind: Kind; part: string; region: string; title: string;
  firstYear: Year; lastYear: Year; difficulty: 1 | 2 | 3;
  /** Region and empire maps: the year of the drawing they are cut from. */
  drawn?: Year;
  scan?: { url: string; sha256: string; crop?: { x: number; y: number; w: number; h: number }; patches: Patch[]; searched: string; series?: string; maker: string; origin?: string };
  theme?: string;
  files: { map: string; reveal?: string };
  clues: { text: string; lon?: number; lat?: number; x?: number; y?: number; source: string }[];
  windowEvidence: { firstEventId?: string; lastEventId?: string; catalogueLink?: string };
  credit: string; licence: string;
  checked: { date: string; result: string };
  second?: { date: string; result: string };
}
export interface HistoricalEvent { id: string; year: Year; what: string; sources: string[] }

export const PARTS = ['world', 'europe', 'middle-east', 'africa', 'central-south-asia', 'east-southeast-asia', 'americas', 'oceania'];
export const LICENCES = ['public domain', 'CC0', 'CC BY 4.0', 'CC BY 3.0'];
const root = new URL('../../content/', import.meta.url);

export const readMaps = (): MapRecord[] => existsSync(new URL('maps/', root))
  ? readdirSync(new URL('maps/', root)).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(readFileSync(new URL(`maps/${f}`, root), 'utf8'))) : [];
export const readEvents = (): HistoricalEvent[] => existsSync(new URL('events.json', root)) ? JSON.parse(readFileSync(new URL('events.json', root), 'utf8')) : [];

const link = (s?: string) => !!s && /^https:\/\/[^/\s]+\.[^/\s]+\/\S*$/.test(s);
const site = (s: string) => { const h = new URL(s).hostname.toLowerCase(); return /wikipedia\./.test(h) ? 'wikipedia' : h.replace(/^www\./, ''); };

/** Everything that must be true before a map may enter the game. An empty list means it passes. */
export function problems(maps: MapRecord[], events: HistoricalEvent[]): string[] {
  const out: string[] = [], byId = new Map<string, HistoricalEvent>();
  for (const e of events) {
    if (byId.has(e.id)) out.push(`event ${e.id}: listed twice`); byId.set(e.id, e);
    if (!Number.isInteger(e.year)) out.push(`event ${e.id}: no year`);
    if (!e.what?.trim()) out.push(`event ${e.id}: does not say what changed`);
    const good = (e.sources ?? []).filter(link);
    if (new Set(good.map(site)).size < 2) out.push(`event ${e.id}: needs two sources from different places`);
  }
  const ids = new Set<string>(), files = new Set<string>(), series = new Map<string, number>();
  for (const m of maps) {
    const bad = (t: string) => out.push(`${m.id || 'map without id'}: ${t}`);
    if (!/^[rat]_[a-z0-9]{5,}$/.test(m.id ?? '')) bad('id is missing or malformed');
    if (ids.has(m.id)) bad('id is used twice'); ids.add(m.id);
    if (!['region', 'antique', 'themed'].includes(m.kind)) bad('unknown kind');
    if (!PARTS.includes(m.part)) bad('unknown part of the world');
    if (!m.region?.trim()) bad('region is empty'); if (!m.title?.trim()) bad('title is empty');
    if (!Number.isInteger(m.firstYear) || !Number.isInteger(m.lastYear)) bad('years are missing');
    else if (m.firstYear > m.lastYear) bad('first year is later than last year');
    if (![1, 2, 3].includes(m.difficulty)) bad('difficulty is missing');
    if (!m.files?.map) bad('file is missing');
    else { if (files.has(m.files.map)) bad('file name is used twice'); files.add(m.files.map); if (/(^|\D)\d{3,4}(\D|$)/.test(m.files.map)) bad('file name could be read as a year'); }
    if (!(m.clues?.length >= 2 && m.clues.length <= 3)) bad('needs two or three clues');
    m.clues?.forEach((c, i) => {
      if (!c.text?.trim()) bad(`clue ${i + 1} is empty`); if (!link(c.source)) bad(`clue ${i + 1} has no source`);
      const spot = m.kind === 'antique' ? [c.x, c.y] : [c.lon, c.lat];
      if (!spot.every((v) => Number.isFinite(v))) bad(`clue ${i + 1} is not tied to a spot`);
    });
    if (!m.credit?.trim()) bad('credit is empty');
    if (!LICENCES.includes(m.licence)) bad(`licence "${m.licence ?? ''}" is not allowed`);
    if (!m.checked?.date || !m.checked?.result) bad('was not checked');
    const w = m.windowEvidence ?? {};
    if (m.kind === 'antique') {
      if (!link(w.catalogueLink)) bad('has no link to the library catalogue');
      if (m.lastYear - m.firstYear > 10) bad('the library gives a range of more than 10 years');
      if (m.lastYear > 1930) bad('was published after 1930');
      if (!m.scan?.url || !m.scan.maker?.trim()) bad('scan or maker is missing');
      if (!m.scan?.searched?.trim()) bad('was not searched for a printed year');
      if (m.scan?.series) series.set(m.scan.series, (series.get(m.scan.series) ?? 0) + 1);
    } else if (m.kind === 'region' || m.theme === 'empire') {
      if (!Number.isInteger(m.drawn)) bad('the year of the drawing is missing');
      else if (m.drawn! < m.firstYear || m.drawn! > m.lastYear) bad('the drawing lies outside the claimed years');
      for (const [side, id, year] of [['first', w.firstEventId, m.firstYear], ['last', w.lastEventId, m.lastYear]] as const) {
        const e = id ? byId.get(id) : undefined;
        if (!e) bad(`${side} event is missing`); else if (e.year !== year) bad(`${side} year is ${year}, but event ${e.id} was in ${e.year}`);
      }
    } else if (!link(w.catalogueLink)) bad('has no link to the source of its year');
  }
  for (const [s, n] of series) if (n > 3) out.push(`series ${s}: ${n} maps, at most 3 are allowed`);
  return out;
}
