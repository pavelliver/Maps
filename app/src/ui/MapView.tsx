import OpenSeadragon from 'openseadragon';
import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react';
import { FIRST_LEVEL, PIECE, pieceName, topLevel } from '../../../rules/pieces.ts';
import { T } from '../text.ts';
import './mapview.css';

export interface Mark { x: number; y: number; label: string }
export interface MapHandle { goTo: (m: Mark) => void; whole: () => void }
/** A map in pieces, or one single picture. */
export type Source = { at: string; key: string; w: number; h: number } | { type: 'image'; url: string };
export const firstPicture = (s: Source) => ('at' in s ? `${s.at}/${s.key}.webp` : s.url);
const forViewer = (s: Source) => ('at' in s ? { width: s.w, height: s.h, tileSize: PIECE, tileOverlap: 1, minLevel: FIRST_LEVEL, maxLevel: topLevel(s.w, s.h), getTileUrl: (l: number, c: number, r: number) => `${s.at}/${pieceName(s.key, l, c, r)}` } : s) as never;
interface Props { children?: ReactNode; source: Source; ratio: number; marks?: Mark[]; describe: string; handle?: Ref<MapHandle> }
/** On phones and tablets held upright the clock hangs over the upper edge, so the map starts below it. */
const under = () => matchMedia('(max-width: 899px) and (min-height: 501px)').matches;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A scan that can be pinched, dragged and double-tapped. Positions of marks are shares of width and height. */
export function MapView({ source, ratio, marks = [], describe, handle, children }: Props) {
  const [open, setOpen] = useState(false), first = 'at' in source ? firstPicture(source) : null;
  const box = useRef<HTMLDivElement>(null), view = useRef<OpenSeadragon.Viewer>(null);
  const key = JSON.stringify(source);
  useEffect(() => {
    const v = OpenSeadragon({
      element: box.current!, tileSources: forViewer(source), showNavigationControl: false, immediateRender: false, blendTime: 0.15, imageLoaderLimit: 6, maxImageCacheCount: 14, drawer: 'canvas', visibilityRatio: 0.75, constrainDuringPan: true, minZoomImageRatio: 1, viewportMargins: under() ? { top: 50 } : undefined, maxZoomPixelRatio: 2.5,
      animationTime: calm() ? 0 : 0.6, springStiffness: 9, zoomPerScroll: 1.25, gestureSettingsMouse: { clickToZoom: false, dblClickToZoom: true }, gestureSettingsTouch: { clickToZoom: false, dblClickToZoom: true, flickEnabled: true }, preserveImageSizeOnResize: false,
    });
    // The game uses the keyboard for typing years, so the viewer must not react to it.
    Object.assign((v as unknown as { innerTracker: object }).innerTracker, { keyHandler: null, keyDownHandler: null });
    v.addOnceHandler('tile-drawn', () => setOpen(true)); v.addOnceHandler('open', () => { if (!('at' in source)) setOpen(true); });
    // A phone may lose its signal for a moment. What did not arrive is wanted again a second later, for as long as the map is open.
    const waits = new Set<number>(), later = (f: () => void) => { const t = window.setTimeout(() => { waits.delete(t); f(); }, 1100); waits.add(t); };
    v.addHandler('tile-load-failed', (e) => later(() => { if (v.world.getIndexOfItem(e.tiledImage) < 0) return; e.tile.exists = true; e.tiledImage.update(true); v.forceRedraw(); }));
    v.addHandler('open-failed', () => later(() => v.open(forViewer(source))));
    view.current = v; return () => { waits.forEach(clearTimeout); v.destroy(); view.current = null; };
  }, [key]);
  useEffect(() => {
    const v = view.current; if (!v) return;
    const put = () => { v.clearOverlays(); for (const m of marks) { const el = document.createElement('span'); el.className = 'mark'; el.textContent = m.label; v.addOverlay({ element: el, location: new OpenSeadragon.Point(m.x, m.y * ratio), placement: OpenSeadragon.Placement.BOTTOM }); } };
    if (v.world.getItemCount()) put(); else v.addOnceHandler('open', put);
  }, [marks, ratio, key]);
  // Until the player moves the map, the whole map stays in view, whatever happens to the frame around it.
  const moved = useRef(false);
  useEffect(() => {
    const v = view.current; if (!v) return; moved.current = false;
    const mark = () => { moved.current = true; };
    for (const e of ['canvas-drag', 'canvas-scroll', 'canvas-pinch', 'canvas-double-click'] as const) v.addHandler(e, mark);
    v.addHandler('resize', () => requestAnimationFrame(() => { if (!moved.current && view.current === v && v.viewport) v.viewport.goHome(true); }));
  }, [key]);
  useImperativeHandle(handle, () => ({
    goTo: (m) => { moved.current = true; const w = Math.min(0.3, 0.3 * ratio); view.current?.viewport.fitBounds(new OpenSeadragon.Rect(m.x - w / 2, m.y * ratio - w / 2, w, w)); },
    whole: () => { moved.current = false; view.current?.viewport.goHome(); },
  }), [ratio]);
  const zoom = (k: number) => { moved.current = true; const p = view.current?.viewport; p?.zoomBy(k); p?.applyConstraints(); };
  return (
    <div className="mapview" role="group" aria-label={describe}>
      {first && !open && <img className="first" src={first} alt="" onError={(e) => { e.currentTarget.hidden = true; }} />}
      <div ref={box} className={`scan ${open ? 'open' : ''}`} />
      <div className="zoom">
        {children}
        <button type="button" aria-label={T.zoomIn} onClick={() => zoom(1.7)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12" /></svg></button>
        <button type="button" aria-label={T.zoomOut} onClick={() => zoom(1 / 1.7)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12" /></svg></button>
      </div>
    </div>
  );
}
