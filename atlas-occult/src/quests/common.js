// Shared quest helpers: bearing taker, stillness rite, choice lists, time of day.
import { W } from '../world.js';
import { setManualHeading, onHeading } from '../compass.js';
import { esc } from '../ui.js';
import { angleDiff } from '../geo.js';

export function timeBand(d = new Date()) {
  const h = d.getHours();
  if (h >= 5 && h < 11) return 'morning';
  if (h >= 11 && h < 17) return 'day';
  if (h >= 17 && h < 21) return 'evening';
  return 'night';
}

// Renders a heading dial into el. Phone: live device heading. Desktop: drag the dial or nudge.
export function bearingTaker(el, { prompt, onMark }) {
  el.innerHTML = `
    <div class="bt">
      <p>${prompt}</p>
      <div class="bt-dial" role="slider" aria-label="Your facing direction" tabindex="0">
        <div class="bt-ring"></div><div class="bt-arrow"></div><div class="bt-read">0°</div>
      </div>
      <p class="hint bt-src"></p>
      <div class="row">
        <button class="btn ghost" data-n="-5">⟲ 5°</button>
        <button class="btn ghost" data-n="5">5° ⟳</button>
        <button class="btn bt-mark">Mark bearing</button>
      </div>
    </div>`;
  const dial = el.querySelector('.bt-dial');
  const upd = () => {
    if (!el.isConnected || !el.querySelector('.bt-arrow')) return false;
    el.querySelector('.bt-arrow').style.transform = `rotate(${W.heading}deg)`;
    el.querySelector('.bt-read').textContent = `${Math.round(W.heading)}°`;
    dial.setAttribute('aria-valuenow', Math.round(W.heading));
    el.querySelector('.bt-src').textContent = W.headingSource === 'device'
      ? 'Using your phone compass: turn your body to face it, then Mark.'
      : 'No live compass: drag the dial (or nudge it) to the direction you judge from the map, then Mark.';
  };
  upd();
  onHeading(upd);
  const setFrom = (ev) => {
    const r = dial.getBoundingClientRect();
    const x = ev.clientX - (r.left + r.width / 2), y = ev.clientY - (r.top + r.height / 2);
    setManualHeading((Math.atan2(x, -y) * 180) / Math.PI);
  };
  let drag = false;
  dial.addEventListener('pointerdown', (e) => { drag = true; dial.setPointerCapture(e.pointerId); setFrom(e); });
  dial.addEventListener('pointermove', (e) => { if (drag) setFrom(e); });
  dial.addEventListener('pointerup', () => { drag = false; });
  dial.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') setManualHeading(W.heading + 1); if (e.key === 'ArrowLeft') setManualHeading(W.heading - 1); });
  el.querySelectorAll('[data-n]').forEach((b) => b.addEventListener('click', () => setManualHeading(W.heading + Number(b.dataset.n))));
  el.querySelector('.bt-mark').addEventListener('click', () => onMark(W.heading));
  return { update: upd };
}

export function bearingError(measured, truth) { return angleDiff(measured, truth); }

// Stillness rite: hold the ring steady for `secs`. Resolves true when completed.
export function stillness(el, secs = 8, onDone) {
  el.innerHTML = `
    <div class="still">
      <p>Press and hold inside the ring. Keep your finger (and phone) still while the light gathers.</p>
      <div class="still-ring" role="button" aria-label="Hold for stillness"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" class="still-track"/><circle cx="50" cy="50" r="44" class="still-fill" stroke-dasharray="276.5" stroke-dashoffset="276.5"/></svg><span class="still-t">Hold</span></div>
      <p class="hint still-msg" aria-live="polite"></p>
    </div>`;
  const ring = el.querySelector('.still-ring');
  const fill = el.querySelector('.still-fill');
  const msg = el.querySelector('.still-msg');
  let start = 0, raf = 0, sx = 0, sy = 0, shaken = 0;
  const motion = (e) => { const a = e.acceleration; if (a && Math.hypot(a.x || 0, a.y || 0, a.z || 0) > 1.6) shaken++; };
  window.addEventListener('devicemotion', motion);
  const stop = (why) => { cancelAnimationFrame(raf); start = 0; fill.setAttribute('stroke-dashoffset', 276.5); el.querySelector('.still-t').textContent = 'Hold'; if (why) msg.textContent = why; };
  const tick = () => {
    if (!start) return;
    if (shaken > 3) return stop('The light scattered. Breathe, and begin again.');
    const p = Math.min(1, (performance.now() - start) / (secs * 1000));
    fill.setAttribute('stroke-dashoffset', 276.5 * (1 - p));
    el.querySelector('.still-t').textContent = `${Math.ceil(secs * (1 - p))}`;
    if (p >= 1) { window.removeEventListener('devicemotion', motion); msg.textContent = 'Stillness kept.'; start = 0; onDone(); return; }
    raf = requestAnimationFrame(tick);
  };
  ring.addEventListener('pointerdown', (e) => { e.preventDefault(); ring.setPointerCapture(e.pointerId); sx = e.clientX; sy = e.clientY; shaken = 0; start = performance.now(); msg.textContent = ''; tick(); });
  ring.addEventListener('pointermove', (e) => { if (start && Math.hypot(e.clientX - sx, e.clientY - sy) > 14) stop('You moved. Settle, and begin again.'); });
  ring.addEventListener('pointerup', () => { if (start) stop('Released too soon.'); });
  ring.addEventListener('pointercancel', () => stop());
  return () => window.removeEventListener('devicemotion', motion);
}

export function choices(list, act = 'choose') {
  return `<div class="choices">${list.map((c, i) => `<button class="btn choice ${c.locked ? 'locked' : ''}" data-act="${act}" data-arg="${i}" ${c.locked ? 'aria-disabled="true"' : ''}>${esc(c.label)}${c.note ? `<small>${esc(c.note)}</small>` : ''}</button>`).join('')}</div>`;
}
