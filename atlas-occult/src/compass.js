// Compass: device heading on phones (iOS permission button), map-bearing / drag fallback on desktop.
import { W, nearestUndiscovered, distTo, bearingTo } from './world.js';
import { compassPoint, fmtDist } from './geo.js';
import { refreshHeadingCone } from './map.js';

let smooth = null;
let lastDeviceEvent = 0;
const subs = new Set();
export function onHeading(fn) { subs.add(fn); }
function notify() { refreshHeadingCone(); subs.forEach((f) => { try { if (f() === false) subs.delete(f); } catch (e) { subs.delete(f); } }); }

export function compassNeedsPermission() {
  return typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function';
}
export function hasOrientation() { return typeof window.DeviceOrientationEvent !== 'undefined' && ('ontouchstart' in window); }

function handle(e) {
  let h = null;
  if (typeof e.webkitCompassHeading === 'number' && !isNaN(e.webkitCompassHeading)) h = e.webkitCompassHeading;
  else if (e.absolute && typeof e.alpha === 'number') h = (360 - e.alpha) % 360;
  if (h == null) return;
  const so = screen.orientation?.angle ?? window.orientation ?? 0;
  h = (h + so + 360) % 360;
  if (smooth == null) smooth = h;
  const d = ((h - smooth + 540) % 360) - 180;
  smooth = (smooth + d * 0.25 + 360) % 360;
  lastDeviceEvent = Date.now();
  W.heading = smooth; W.headingSource = 'device';
  notify();
}

export async function enableDeviceCompass() {
  try {
    if (compassNeedsPermission()) {
      const r = await DeviceOrientationEvent.requestPermission();
      if (r !== 'granted') return 'denied';
    }
    window.addEventListener('deviceorientationabsolute', handle, true);
    window.addEventListener('deviceorientation', handle, true);
    await new Promise((r) => setTimeout(r, 1200));
    return Date.now() - lastDeviceEvent < 1500 ? 'ok' : 'nodata';
  } catch (e) { return 'error'; }
}

export function setManualHeading(h) { W.heading = (h + 360) % 360; W.headingSource = 'manual'; notify(); }
export function useMapHeading(map) { W.headingSource = 'map'; W.heading = (map.getBearing() + 360) % 360; notify(); }
export function headingChanged() { notify(); }

// Bottom-left brass compass widget.
export function renderWidget(el) {
  const t = nearestUndiscovered();
  const rose = el.querySelector('.cw-rose');
  const needle = el.querySelector('.cw-needle');
  const label = el.querySelector('.cw-label') || { set innerHTML(v) {}, set textContent(v) {} };
  if (!rose || !needle) return;
  rose.style.transform = `rotate(${-W.heading}deg)`;
  if (t && W.player) {
    const b = bearingTo(t);
    needle.style.transform = `rotate(${b - W.heading}deg)`;
    needle.style.opacity = 1;
    label.innerHTML = `<b>${fmtDist(distTo(t))}</b> ${compassPoint(b)} ${Math.round(b)}°`;
  } else {
    needle.style.opacity = 0.3;
    label.textContent = W.player ? 'All found' : '…';
  }
}

export const COMPASS_SVG = `
<svg viewBox="0 0 100 100" class="cw-svg" aria-hidden="true">
  <defs>
    <radialGradient id="brass" cx="40%" cy="35%"><stop offset="0" stop-color="#fff6d5"/><stop offset=".55" stop-color="#e2c46f"/><stop offset="1" stop-color="#b08a35"/></radialGradient>
    <radialGradient id="face" cx="50%" cy="45%"><stop offset="0" stop-color="#fffdf5"/><stop offset="1" stop-color="#f1e7cc"/></radialGradient>
  </defs>
  <circle cx="50" cy="50" r="49" fill="url(#brass)"/>
  <circle cx="50" cy="50" r="42" fill="url(#face)" stroke="#b08a35" stroke-width="1"/>
  <g class="cw-rose">
    ${Array.from({ length: 36 }, (_, i) => `<line x1="50" y1="9" x2="50" y2="${i % 9 === 0 ? 16 : 12}" stroke="#9a7b2f" stroke-width="${i % 9 === 0 ? 1.6 : 0.7}" transform="rotate(${i * 10} 50 50)"/>`).join('')}
    <text x="50" y="25" text-anchor="middle" font-size="10" fill="#a2332c" font-family="Georgia,serif" font-weight="700">N</text>
    <text x="78" y="53.5" text-anchor="middle" font-size="8" fill="#6b5420" font-family="Georgia,serif">E</text>
    <text x="50" y="82" text-anchor="middle" font-size="8" fill="#6b5420" font-family="Georgia,serif">S</text>
    <text x="22" y="53.5" text-anchor="middle" font-size="8" fill="#6b5420" font-family="Georgia,serif">W</text>
  </g>
  <g class="cw-needle">
    <polygon points="50,14 55,50 50,54 45,50" fill="#c9a227" stroke="#7a5d1c" stroke-width=".8"/>
    <polygon points="50,86 55,50 50,46 45,50" fill="#9fb6c9" stroke="#5e7488" stroke-width=".8"/>
  </g>
  <circle cx="50" cy="50" r="4" fill="url(#brass)" stroke="#7a5d1c" stroke-width=".8"/>
</svg>`;
