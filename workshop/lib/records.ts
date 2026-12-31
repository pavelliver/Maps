import { existsSync, readdirSync, readFileSync } from 'node:fs';
import type { Year } from '../../rules/years.ts';

/** A rectangle on the scan, in pixels of the original, that shows a year. */
export interface Patch { x: number; y: number; w: number; h: number; says: string }
/** Positions of clues, too, are pixels of the original scan. */
export interface Clue { text: string; x: number; y: number; source: string }
export interface MapRecord {
  id: string; kind: 'antique'; part: string; region: string; title: string;
  firstYear: Year; lastYear: Year; difficulty: 1 | 2 | 3;
  maker: { name: string; died: number | null; from: string };
  scan: { url: string; sha256: string; width: number; height: number; crop?: { x: number; y: number; w: number; h: number }; patches: Patch[]; searched: string; series?: string };
  files: { map: string; reveal: string };
  clues: Clue[];
  windowEvidence: { catalogueLink: string; says: string };
  credit: string; licence: string; rights: string;
  checked: { date: string; result: string };
  second?: { date: string; result: string };
}

export const PARTS = ['world', 'europe', 'middle-east', 'africa', 'central-south-asia', 'east-southeast-asia', 'americas', 'oceania'];
export const LICENCES = ['public domain', 'CC0', 'CC BY 4.0', 'CC BY 3.0'];
export const FROM = ['Europe', 'North America', 'China', 'Japan', 'Korea', 'Ottoman world', 'Persian world', 'India', 'Africa', 'Latin America', 'Southeast Asia', 'Oceania'];
const MAPS = new URL('../../content/maps/', import.meta.url);

export const readMaps = (): MapRecord[] => existsSync(MAPS)
  ? readdirSync(MAPS).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(readFileSync(new URL(f, MAPS), 'utf8'))) : [];

const link = (s?: string) => !!s && /^https:\/\/[^/\s]+\.[^/\s]+\/\S*$/.test(s);

/** Everything that must be true before a map may enter the game. An empty list means it passes. */
export function problems(maps: MapRecord[], thisYear = new Date().getUTCFullYear()): string[] {
  const out: string[] = [], ids = new Set<string>(), files = new Set<string>(), scans = new Set<string>(), series = new Map<string, number>();
  for (const m of maps) {
    const bad = (t: string) => out.push(`${m.id || 'map without id'}: ${t}`);
    if (!/^a_[a-z0-9]{5,}$/.test(m.id ?? '')) bad('id is missing or malformed');
    if (ids.has(m.id)) bad('id is used twice'); ids.add(m.id);
    if (m.kind !== 'antique') bad('unknown kind');
    if (!PARTS.includes(m.part)) bad('unknown part of the world');
    if (!m.region?.trim()) bad('region is empty');
    if (!m.title?.trim()) bad('title is empty');
    if (!Number.isInteger(m.firstYear) || !Number.isInteger(m.lastYear)) bad('years are missing');
    else {
      if (m.firstYear > m.lastYear) bad('first year is later than last year');
      if (m.lastYear - m.firstYear > 10) bad('the library gives a range of more than 10 years');
      if (m.lastYear > 1930) bad('was published after 1930');
    }
    if (![1, 2, 3].includes(m.difficulty)) bad('difficulty is missing');
    if (!m.maker?.name?.trim() || !FROM.includes(m.maker.from)) bad('maker or origin is missing');
    else if (m.maker.died !== null && !(m.maker.died < thisYear - 70)) bad('the maker died less than 70 years ago');
    for (const f of [m.files?.map, m.files?.reveal]) {
      if (!f) { bad('file is missing'); continue; }
      if (files.has(f)) bad('file name is used twice'); files.add(f);
      if (!/^[a-z]{12}$/.test(f)) bad('file name must be twelve random letters');
    }
    const s = m.scan, c = s?.crop ?? { x: 0, y: 0, w: s?.width, h: s?.height };
    if (!link(s?.url) || !/^[0-9a-f]{64}$/.test(s?.sha256 ?? '')) bad('scan is missing');
    else {
      if (scans.has(s.url)) bad('scan is used twice'); scans.add(s.url);
      if (!s.searched?.trim()) bad('was not searched for a printed year');
      if (Math.max(c.w, c.h) < 4000) bad('the scan is too small');
      if (s.series) series.set(s.series, (series.get(s.series) ?? 0) + 1);
    }
    if (!(m.clues?.length >= 2 && m.clues.length <= 3)) bad('needs two or three clues');
    m.clues?.forEach((k, i) => {
      if (!k.text?.trim()) bad(`clue ${i + 1} is empty`);
      if (!link(k.source)) bad(`clue ${i + 1} has no source`);
      if (!(k.x >= c.x && k.y >= c.y && k.x <= c.x + c.w && k.y <= c.y + c.h)) bad(`clue ${i + 1} is not tied to a spot on the map`);
    });
    if (!link(m.windowEvidence?.catalogueLink) || !m.windowEvidence.says?.trim()) bad('has no link to the library catalogue, or not what it says');
    if (!m.credit?.trim()) bad('credit is empty');
    if (!m.rights?.trim()) bad('the rights statement is not quoted');
    if (!LICENCES.includes(m.licence)) bad(`licence "${m.licence ?? ''}" is not allowed`);
    if (!m.checked?.date || !m.checked?.result) bad('was not checked');
  }
  for (const [s, n] of series) if (n > 3) out.push(`series ${s}: ${n} maps, at most 3 are allowed`);
  return out;
}
