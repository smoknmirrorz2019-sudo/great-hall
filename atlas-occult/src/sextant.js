// Sextant minigame: bring the reflected body down to the horizon, then Mark.
import { modal, closeModal, esc } from './ui.js';
import { sunPosition, rng } from './geo.js';
import { W } from './world.js';
import { S, hasItem, addXP, unlockLayer, changed } from './state.js';
import { chime, thud } from './audio.js';

export const TOLERANCE = [10, 5, 3];
export const TIER_RULE = ['within 10°', 'within 5°', 'three bodies, each within 3°'];

export function celestialTargets(n = 1, seed = 'x') {
  const now = new Date();
  const p = W.player || W.center;
  const sun = sunPosition(now, p.lat, p.lon);
  const r = rng(seed + now.getHours());
  const list = [];
  if (sun.alt > 3) list.push({ label: 'the Sun', alt: sun.alt, icon: 'sun' });
  else list.push({ label: 'the Pole Star', alt: p.lat, icon: 'star' });
  const stars = ['Vega', 'Arcturus', 'Capella', 'Deneb', 'Altair', 'Rigel'];
  while (list.length < n) {
    const name = stars[Math.floor(r() * stars.length)];
    if (list.some((x) => x.label === name)) continue;
    list.push({ label: name + (sun.alt > 3 ? ' (charted)' : ''), alt: 12 + r() * 60, icon: 'star' });
  }
  return list;
}

// opts: {title, intro, tier, targets:[{label, alt, icon}], unit:'altitude'|'angle'}
export function runSextant(opts) {
  return new Promise((resolve) => {
    const tier = opts.tier ?? 0;
    const tol = TOLERANCE[tier] + (hasItem('lens') ? 1 : 0) + (hasItem('masterSextant') ? 1 : 0);
    const targets = opts.targets;
    let idx = 0; const errors = [];
    let arm = 45, raf = 0, t0 = performance.now();
    const steady = (hasItem('lens') ? 0.55 : 1) * (S().q.pilgrim.blessings.includes('stillWater') ? 0.6 : 1);
    const html = `
      <div class="sx">
        <h2>${esc(opts.title || 'Sextant fix')}</h2>
        <p class="sx-intro">${esc(opts.intro || '')}</p>
        <p class="sx-target">Body <b class="sx-n">1</b> of ${targets.length}: <b class="sx-label"></b>. Pass mark: ${tier === 2 ? 'each within 3°' : `within ${tol}°`}.</p>
        <canvas class="sx-canvas" width="640" height="360" aria-label="Sextant view: horizon on the left, mirror on the right"></canvas>
        <label class="sx-slider-l">Index arm <output class="sx-read">45.0°</output>
          <input type="range" class="sx-slider" min="0" max="90" step="0.1" value="45" aria-label="Index arm angle">
        </label>
        <div class="sx-fine">
          <button class="btn ghost" data-d="-1">−1°</button><button class="btn ghost" data-d="-0.1">−0.1°</button>
          <button class="btn ghost" data-d="0.1">+0.1°</button><button class="btn ghost" data-d="1">+1°</button>
        </div>
        <div class="row"><button class="btn" data-act="mark">Mark the fix</button><button class="btn ghost" data-act="cancel">Put it away</button></div>
        <div class="sx-result" aria-live="polite"></div>
      </div>`;
    const inner = modal(html, {
      cancel: () => { cancelAnimationFrame(raf); closeModal(); resolve({ ok: false, cancelled: true, errors }); },
      mark: () => {
        const err = Math.abs(arm - targets[idx].alt);
        errors.push(err);
        const res = inner.querySelector('.sx-result');
        const pass = err <= (tier === 2 ? tol : tol);
        res.innerHTML = `${esc(targets[idx].label)}: true ${opts.unit === 'angle' ? 'angle' : 'altitude'} ${targets[idx].alt.toFixed(1)}°, you read ${arm.toFixed(1)}° (off by <b>${err.toFixed(1)}°</b>) ${pass ? '✓' : '✗'}`;
        pass ? chime() : thud();
        idx++;
        if (idx < targets.length) { setTarget(); return; }
        cancelAnimationFrame(raf);
        const ok = errors.every((e) => e <= tol);
        const best = Math.min(...errors);
        addXP('celestial', ok ? 20 + tier * 10 : 6);
        if (ok) unlockLayer('bearings');
        changed();
        setTimeout(() => { closeModal(); resolve({ ok, errors, best, tol }); }, 1500);
      },
    }, (root) => {
      root.querySelectorAll('.sx-fine button').forEach((b) => b.addEventListener('click', () => { arm = Math.max(0, Math.min(90, arm + Number(b.dataset.d))); sync(); }));
      const sl = root.querySelector('.sx-slider');
      sl.addEventListener('input', () => { arm = Number(sl.value); sync(); });
      root._cleanup = () => cancelAnimationFrame(raf);
    });
    const cv = inner.querySelector('.sx-canvas');
    const g = cv.getContext('2d');
    function sync() { inner.querySelector('.sx-read').textContent = arm.toFixed(1) + '°'; inner.querySelector('.sx-slider').value = arm; }
    function setTarget() { inner.querySelector('.sx-n').textContent = idx + 1; inner.querySelector('.sx-label').textContent = targets[idx].label; arm = 20 + Math.random() * 50; sync(); }
    setTarget();
    function draw(now) {
      const t = (now - t0) / 1000;
      const W2 = cv.width, H = cv.height;
      const bob = (Math.sin(t * 1.3) * 9 + Math.sin(t * 2.9) * 4) * steady;
      g.clearRect(0, 0, W2, H);
      // sky gradient
      const sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#cfe6f7'); sky.addColorStop(0.55, '#eef6fb'); sky.addColorStop(0.56, '#a9cde0'); sky.addColorStop(1, '#8dbad1');
      g.fillStyle = sky; g.fillRect(0, 0, W2, H);
      const hy = H * 0.55 + bob;
      // left half: horizon glass
      g.strokeStyle = '#3d6e8a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, hy); g.lineTo(W2 / 2, hy); g.stroke();
      // right half: mirror (silvered)
      g.fillStyle = 'rgba(220,226,232,0.55)'; g.fillRect(W2 / 2, 0, W2 / 2, H);
      g.strokeStyle = 'rgba(61,110,138,0.45)'; g.beginPath(); g.moveTo(W2 / 2, hy); g.lineTo(W2, hy); g.stroke();
      const pxPerDeg = 9;
      const by = hy - (targets[idx]?.alt - arm) * pxPerDeg;
      const bx = W2 * 0.75;
      if (targets[idx]?.icon === 'sun') {
        const gr = g.createRadialGradient(bx, by, 4, bx, by, 34);
        gr.addColorStop(0, '#fff8d0'); gr.addColorStop(0.5, '#f6d36b'); gr.addColorStop(1, 'rgba(246,211,107,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(bx, by, 34, 0, 7); g.fill();
        g.fillStyle = '#f3c94a'; g.beginPath(); g.arc(bx, by, 14, 0, 7); g.fill();
      } else {
        g.fillStyle = '#fff'; g.strokeStyle = '#c9a227'; g.lineWidth = 2;
        g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5 - Math.PI / 2; const r = k % 2 ? 6 : 15; g.lineTo(bx + r * Math.cos(a), by + r * Math.sin(a)); } g.closePath(); g.fill(); g.stroke();
      }
      if (by < 0 || by > H) {
        g.fillStyle = '#7a5d1c'; g.font = 'bold 22px Georgia, serif'; g.textAlign = 'center';
        g.fillText(by < 0 ? '▲ the body is above: raise the arm' : '▼ the body is below: lower the arm', W2 * 0.75 - 10, by < 0 ? 36 : H - 22);
      }
      // frame
      g.strokeStyle = '#b08a35'; g.lineWidth = 8; g.strokeRect(4, 4, W2 - 8, H - 8);
      g.strokeStyle = '#e2c46f'; g.lineWidth = 2; g.beginPath(); g.moveTo(W2 / 2, 0); g.lineTo(W2 / 2, H); g.stroke();
      raf = requestAnimationFrame(draw);
    }
    raf = requestAnimationFrame(draw);
  });
}
