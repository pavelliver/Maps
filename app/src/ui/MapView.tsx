import OpenSeadragon from 'openseadragon';
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { T } from '../text.ts';
import './mapview.css';

export interface Mark { x: number; y: number; label: string }
export interface MapHandle { goTo: (m: Mark) => void; whole: () => void }
interface Props { source: OpenSeadragon.Options['tileSources']; ratio: number; marks?: Mark[]; describe: string; handle?: Ref<MapHandle> }
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A scan that can be pinched, dragged and double-tapped. Positions of marks are shares of width and height. */
export function MapView({ source, ratio, marks = [], describe, handle }: Props) {
  const box = useRef<HTMLDivElement>(null), view = useRef<OpenSeadragon.Viewer>(null);
  const key = JSON.stringify(source);
  useEffect(() => {
    const v = OpenSeadragon({
      element: box.current!, tileSources: source, showNavigationControl: false, visibilityRatio: 1, constrainDuringPan: true, minZoomImageRatio: 1, maxZoomPixelRatio: 2.5,
      animationTime: calm() ? 0 : 0.6, springStiffness: 9, zoomPerScroll: 1.25, gestureSettingsMouse: { clickToZoom: false, dblClickToZoom: true }, gestureSettingsTouch: { clickToZoom: false, dblClickToZoom: true, flickEnabled: true }, preserveImageSizeOnResize: false,
    });
    // The game uses the keyboard for typing years, so the viewer must not react to it.
    Object.assign((v as unknown as { innerTracker: object }).innerTracker, { keyHandler: null, keyDownHandler: null });
    view.current = v; return () => { v.destroy(); view.current = null; };
  }, [key]);
  useEffect(() => {
    const v = view.current; if (!v) return;
    const put = () => { v.clearOverlays(); for (const m of marks) { const el = document.createElement('span'); el.className = 'mark'; el.textContent = m.label; v.addOverlay({ element: el, location: new OpenSeadragon.Point(m.x, m.y * ratio), placement: OpenSeadragon.Placement.CENTER }); } };
    if (v.world.getItemCount()) put(); else v.addOnceHandler('open', put);
  }, [marks, ratio, key]);
  // When the frame changes size and the whole map was in view, it stays in view.
  useEffect(() => {
    const v = view.current; if (!v) return;
    let home = true; const note = () => { const p = v.viewport; if (p) home = p.getZoom(false) <= p.getHomeZoom() * 1.02; };
    const back = () => { if (home) v.viewport.goHome(true); };
    v.addHandler('zoom', note); v.addHandler('resize', () => requestAnimationFrame(back));
  }, [key]);
  useImperativeHandle(handle, () => ({
    goTo: (m) => { const w = Math.min(0.3, 0.3 * ratio); view.current?.viewport.fitBounds(new OpenSeadragon.Rect(m.x - w / 2, m.y * ratio - w / 2, w, w)); },
    whole: () => view.current?.viewport.goHome(),
  }), [ratio]);
  const zoom = (k: number) => { const p = view.current?.viewport; p?.zoomBy(k); p?.applyConstraints(); };
  return (
    <div className="mapview" role="group" aria-label={describe}>
      <div ref={box} className="scan" />
      <div className="zoom">
        <button type="button" aria-label={T.zoomIn} onClick={() => zoom(1.7)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12" /></svg></button>
        <button type="button" aria-label={T.zoomOut} onClick={() => zoom(1 / 1.7)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12" /></svg></button>
      </div>
    </div>
  );
}
