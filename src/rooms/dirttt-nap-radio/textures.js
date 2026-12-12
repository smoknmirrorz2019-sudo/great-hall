// Canvas art for the DIRTTT NAP RADIO studio. Self-contained: no imports from the rest of the site.
import { STATION } from './content.js';

export const P = { royal: '#1F4FD8', royalDeep: '#0F2E8C', light: '#8FD3FF', orange: '#FF7A1A', white: '#F7F9FF', green: '#1FA35B', saffron: '#F4C430' };
export const SERIF = 'Didot, "Bodoni 72", "Bodoni MT", Baskerville, "Palatino Linotype", Palatino, Georgia, serif';
export const SANS = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", "Segoe UI", Roboto, Arial, sans-serif';
export const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", monospace';
export function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function fit(ctx, text, maxW, size, weight, family) {
  ctx.font = `${weight} ${size}px ${family}`;
  const w = ctx.measureText(text).width;
  if (w > maxW) { size = Math.floor(size * maxW / w); ctx.font = `${weight} ${size}px ${family}`; }
  return size;
}
function arcText(ctx, text, cx, cy, r, mid, inward) {
  const chars = [...text];
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0);
  let a = mid - (inward ? -1 : 1) * total / r / 2;
  chars.forEach((c, i) => {
    const step = widths[i] / r;
    const ang = a + (inward ? -1 : 1) * step / 2;
    ctx.save(); ctx.translate(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
    ctx.rotate(ang + (inward ? -Math.PI / 2 : Math.PI / 2));
    ctx.fillText(c, 0, 0); ctx.restore();
    a += (inward ? -1 : 1) * step;
  });
}

// Station badge: crescent moon over a pillow of night sky, name on the rim, call letters across the middle.
export function logoCanvas(size = 1024) {
  const c = makeCanvas(size, size), ctx = c.getContext('2d');
  const s = size, cx = s / 2, cy = s / 2;
  ctx.clearRect(0, 0, s, s);
  ctx.fillStyle = P.saffron; ctx.beginPath(); ctx.arc(cx, cy, s * 0.49, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createRadialGradient(cx, cy * 0.8, s * 0.05, cx, cy, s * 0.46);
  g.addColorStop(0, '#2A63F0'); g.addColorStop(1, '#0F2E8C');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, s * 0.465, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = P.royalDeep; ctx.beginPath(); ctx.arc(cx, cy, s * 0.36, 0, Math.PI * 2); ctx.fill();
  // stars
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 40; i++) {
    const a = rnd() * Math.PI * 2, d = rnd() * s * 0.33;
    ctx.fillStyle = rnd() < 0.3 ? P.saffron : P.white;
    ctx.globalAlpha = 0.5 + rnd() * 0.5;
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy - s * 0.04 + Math.sin(a) * d * 0.8, s * (0.003 + rnd() * 0.004), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // crescent moon
  ctx.fillStyle = P.saffron; ctx.beginPath(); ctx.arc(cx - s * 0.05, cy - s * 0.1, s * 0.15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = P.royalDeep; ctx.beginPath(); ctx.arc(cx + s * 0.01, cy - s * 0.14, s * 0.13, 0, Math.PI * 2); ctx.fill();
  // ZZZ drifting off the moon
  ctx.fillStyle = P.light; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  [[0.11, -0.2, 0.05], [0.16, -0.26, 0.04], [0.2, -0.31, 0.03]].forEach(([x, y, f]) => { ctx.font = `800 ${Math.round(s * f)}px ${SANS}`; ctx.fillText('Z', cx + s * x, cy + s * y); });
  // call letters band
  rr(ctx, cx - s * 0.33, cy + s * 0.05, s * 0.66, s * 0.17, s * 0.04); ctx.fillStyle = P.orange; ctx.fill();
  ctx.fillStyle = P.white; fit(ctx, STATION.call, s * 0.36, Math.round(s * 0.12), 900, SANS);
  ctx.fillText(STATION.call, cx - s * 0.1, cy + s * 0.14);
  ctx.fillStyle = '#10265F'; fit(ctx, STATION.dial, s * 0.2, Math.round(s * 0.07), 800, SANS);
  ctx.fillText(STATION.dial, cx + s * 0.2, cy + s * 0.14);
  ctx.fillStyle = P.light; ctx.font = `600 ${Math.round(s * 0.04)}px ${SANS}`;
  ctx.fillText(STATION.news.toUpperCase(), cx, cy + s * 0.28);
  // rim text
  ctx.fillStyle = P.white; ctx.font = `800 ${Math.round(s * 0.062)}px ${SERIF}`;
  arcText(ctx, STATION.name, cx, cy, s * 0.405, -Math.PI / 2, false);
  ctx.fillStyle = P.saffron; ctx.font = `700 ${Math.round(s * 0.036)}px ${SANS}`;
  arcText(ctx, STATION.tagline.toUpperCase(), cx, cy, s * 0.41, Math.PI / 2, true);
  return c;
}

// Mic flag: call letters on every face of the cube around the mic.
export function micFlagCanvas(w = 256, h = 256) {
  const c = makeCanvas(w, h), ctx = c.getContext('2d');
  ctx.fillStyle = P.orange; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = P.royalDeep; ctx.fillRect(0, h * 0.68, w, h * 0.32);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = P.white; fit(ctx, STATION.call, w * 0.86, Math.round(h * 0.38), 900, SANS);
  ctx.fillText(STATION.call, w / 2, h * 0.36);
  ctx.fillStyle = P.saffron; fit(ctx, STATION.dial, w * 0.8, Math.round(h * 0.2), 800, SANS);
  ctx.fillText(STATION.dial, w / 2, h * 0.84);
  return c;
}

// Booth window lettering (transparent, reads from the corridor).
export function windowDecalCanvas(w = 1024, h = 384) {
  const c = makeCanvas(w, h), ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = P.orange; ctx.shadowBlur = h * 0.05;
  ctx.fillStyle = P.white; fit(ctx, STATION.callFull, w * 0.8, Math.round(h * 0.34), 900, SANS);
  ctx.fillText(STATION.callFull, w / 2, h * 0.36);
  ctx.fillStyle = P.saffron; fit(ctx, STATION.name, w * 0.8, Math.round(h * 0.17), 800, SERIF);
  ctx.fillText(STATION.name, w / 2, h * 0.66);
  ctx.shadowBlur = 0; ctx.fillStyle = P.light; ctx.font = `600 ${Math.round(h * 0.09)}px ${SANS}`;
  ctx.fillText('HOME OF ' + STATION.news.toUpperCase(), w / 2, h * 0.86);
  return c;
}

export function foamCanvas(w = 256, h = 256) {
  const c = makeCanvas(w, h), ctx = c.getContext('2d');
  const n = 8, s = w / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = i * s, y = j * s;
    const horiz = (i + j) % 2 === 0;
    for (let k = 0; k < 4; k++) {
      const t = k / 4;
      ctx.fillStyle = `rgb(${20 + 30 * t},${50 + 40 * t},${150 + 60 * t})`;
      if (horiz) ctx.fillRect(x, y + t * s, s, s / 4); else ctx.fillRect(x + t * s, y, s / 4, s);
    }
  }
  return c;
}

export function onAirCanvas(w = 512, h = 160) {
  const c = makeCanvas(w, h), ctx = c.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
  rr(ctx, 6, 6, w - 12, h - 12, h * 0.2); ctx.fillStyle = 'rgba(255,122,26,0.25)'; ctx.fill();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const sub = h >= 120;
  const y = sub ? h * 0.42 : h * 0.54;
  ctx.font = `800 ${Math.round(h * (sub ? 0.46 : 0.56))}px ${SANS}`;
  ctx.shadowColor = P.orange; ctx.shadowBlur = h * 0.18; ctx.fillStyle = P.orange; ctx.fillText('ON AIR', w / 2, y);
  ctx.shadowBlur = 0; ctx.fillStyle = '#FFE9D6'; ctx.fillText('ON AIR', w / 2, y);
  if (sub) { ctx.font = `700 ${Math.round(h * 0.17)}px ${SANS}`; ctx.fillStyle = P.saffron; ctx.fillText(STATION.callFull, w / 2, h * 0.79); }
  return c;
}

export function speakerCanvas(w = 128, h = 256) {
  const c = makeCanvas(w, h), ctx = c.getContext('2d');
  ctx.fillStyle = '#0F2E8C'; ctx.fillRect(0, 0, w, h);
  for (const [cy, r] of [[h * 0.26, w * 0.24], [h * 0.66, w * 0.4]]) {
    const g = ctx.createRadialGradient(w / 2, cy, r * 0.1, w / 2, cy, r);
    g.addColorStop(0, '#8FD3FF'); g.addColorStop(0.25, '#1F4FD8'); g.addColorStop(0.9, '#0B2370'); g.addColorStop(1, '#F4C430');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(w / 2, cy, r, 0, Math.PI * 2); ctx.fill();
  }
  return c;
}

// Analog VU meters + LED ladders + scrolling waveform, redrawn every few frames.
export function drawVU(canvas, levels, wave, t) {
  const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
  ctx.fillStyle = '#081F66'; ctx.fillRect(0, 0, w, h);
  const mh = h * 0.62;
  for (let m = 0; m < 2; m++) {
    const x0 = w * (0.02 + m * 0.25), mw = w * 0.22;
    rr(ctx, x0, h * 0.05, mw, mh, 10); ctx.fillStyle = '#FFF6DA'; ctx.fill();
    const cx = x0 + mw / 2, cy = h * 0.05 + mh * 0.95, R = mh * 0.75;
    ctx.strokeStyle = '#0F2E8C'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI * 1.22, Math.PI * 1.78); ctx.stroke();
    ctx.strokeStyle = P.orange; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI * 1.64, Math.PI * 1.78); ctx.stroke();
    for (let k = 0; k <= 10; k++) {
      const a = Math.PI * (1.22 + 0.56 * k / 10);
      ctx.strokeStyle = k > 7 ? P.orange : '#0F2E8C'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); ctx.lineTo(cx + Math.cos(a) * (R - 12), cy + Math.sin(a) * (R - 12)); ctx.stroke();
    }
    ctx.fillStyle = '#0F2E8C'; ctx.font = `700 ${Math.round(mh * 0.14)}px ${SANS}`; ctx.textAlign = 'center';
    ctx.fillText('VU', cx, cy - R * 0.35);
    const a = Math.PI * (1.22 + 0.56 * Math.min(1, levels[m]));
    ctx.strokeStyle = '#10265F'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R * 1.02, cy + Math.sin(a) * R * 1.02); ctx.stroke();
  }
  // LED ladders
  for (let m = 0; m < 2; m++) {
    const x0 = w * (0.52 + m * 0.05), segs = 14, sh = mh / segs;
    for (let s = 0; s < segs; s++) {
      const on = s / segs < levels[m] * 1.05;
      const col = s > 11 ? P.orange : s > 8 ? P.saffron : P.green;
      ctx.fillStyle = on ? col : 'rgba(143,211,255,0.08)';
      ctx.fillRect(x0, h * 0.05 + mh - (s + 1) * sh + 2, w * 0.035, sh - 4);
    }
  }
  // waveform
  const wx = w * 0.64, ww = w * 0.34;
  rr(ctx, wx, h * 0.05, ww, mh, 10); ctx.fillStyle = '#0B2370'; ctx.fill();
  ctx.strokeStyle = P.light; ctx.lineWidth = 2; ctx.beginPath();
  for (let i = 0; i < wave.length; i++) {
    const x = wx + 6 + (ww - 12) * i / (wave.length - 1), y = h * 0.05 + mh / 2 + wave[i] * mh * 0.42;
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = P.saffron; ctx.font = `700 ${Math.round(h * 0.1)}px ${MONO}`; ctx.textAlign = 'left';
  ctx.fillText(STATION.callFull + '  ' + STATION.name, w * 0.02, h * 0.86);
  ctx.fillStyle = P.light; ctx.textAlign = 'right';
  const segs = ['INTRO', 'DIRTTT NAP NEWS', 'DEEP DIVE', 'SHOUTOUT', 'CALL TO ACTION'];
  ctx.fillText('NOW: ' + segs[Math.floor(t / 6) % segs.length], w * 0.98, h * 0.86);
}

