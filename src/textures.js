// Procedural textures painted on canvases. Nothing is downloaded.
import * as pc from 'playcanvas';
import { PALETTE, MOTTO_LINES } from './content.js';

export const SERIF = 'Didot, "Bodoni 72", "Bodoni MT", Baskerville, "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif';
export const SANS = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", "Segoe UI", Roboto, Arial, sans-serif';

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export function toTexture(device, canvas, { srgb = true, mips = true, repeat = false, aniso = 8, name = 'tex' } = {}) {
  const tex = new pc.Texture(device, {
    name,
    width: canvas.width,
    height: canvas.height,
    format: srgb ? pc.PIXELFORMAT_SRGBA8 : pc.PIXELFORMAT_RGBA8,
    mipmaps: mips,
    minFilter: mips ? pc.FILTER_LINEAR_MIPMAP_LINEAR : pc.FILTER_LINEAR,
    magFilter: pc.FILTER_LINEAR,
    addressU: repeat ? pc.ADDRESS_REPEAT : pc.ADDRESS_CLAMP_TO_EDGE,
    addressV: repeat ? pc.ADDRESS_REPEAT : pc.ADDRESS_CLAMP_TO_EDGE,
    anisotropy: aniso
  });
  tex.setSource(canvas);
  return tex;
}

// ---------- noise ----------
function hash(x, y) {
  let h = x * 374761393 + y * 668265263;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x, y, period) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const p = period;
  const a = hash(((xi % p) + p) % p, ((yi % p) + p) % p);
  const b = hash((((xi + 1) % p) + p) % p, ((yi % p) + p) % p);
  const c = hash(((xi % p) + p) % p, (((yi + 1) % p) + p) % p);
  const d = hash((((xi + 1) % p) + p) % p, (((yi + 1) % p) + p) % p);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, oct, basePeriod) {
  let s = 0, amp = 0.5, f = 1;
  for (let i = 0; i < oct; i++) {
    s += amp * vnoise(x * f, y * f, basePeriod * f);
    f *= 2; amp *= 0.5;
  }
  return s;
}

// White marble with light-blue and faint saffron veins, seamless tile.
export function marbleCanvas(size, { tiles = 2, tint = [247, 249, 255], vein = [120, 170, 230], seam = true, warm = 0.25 } = {}) {
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const P = 4; // base period in noise cells across the tile
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * P, ny = (y / size) * P;
      const n = fbm(nx, ny, 5, P);
      const n2 = fbm(nx * 2 + 7.3, ny * 2 + 1.1, 4, P * 2);
      const t = Math.sin((nx + ny * 0.6) * Math.PI * 1.5 + n * 9.0);
      const veinAmt = Math.pow(1 - Math.abs(t), 14) * 0.85 + Math.pow(1 - Math.abs(Math.sin(n2 * 22.0)), 30) * 0.35;
      const cloud = 0.93 + (n - 0.5) * 0.1;
      let r = tint[0] * cloud, g = tint[1] * cloud, b = tint[2] * cloud;
      const wv = veinAmt * (1 - warm), sv = veinAmt * warm;
      r = r * (1 - wv) + vein[0] * wv; g = g * (1 - wv) + vein[1] * wv; b = b * (1 - wv) + vein[2] * wv;
      r = r * (1 - sv) + 244 * sv; g = g * (1 - sv) + 196 * sv; b = b * (1 - sv) + 48 * sv;
      const i = (y * size + x) * 4;
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  if (seam) {
    // tile seams: a soft royal-blue joint between marble slabs
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = PALETTE.royal;
    const step = size / tiles;
    const w = Math.max(2, size / 256);
    for (let i = 0; i <= tiles; i++) {
      ctx.fillRect(i * step - w / 2, 0, w, size);
      ctx.fillRect(0, i * step - w / 2, size, w);
    }
    ctx.globalAlpha = 1;
  }
  return c;
}

// Emissive inlay map for the whole floor (non-repeating). World mapping:
// u = (x + halfW) / (2 * halfW), v = (zMax - z) / len  (v = 0 at the entrance).
export function floorInlayCanvas(W, H, hall, portals, colorOf) {
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  const sx = (x) => ((x + hall.halfW) / (2 * hall.halfW)) * W;
  const sz = (z) => ((hall.zMax - z) / (hall.zMax - hall.zMin)) * H;
  const ppu = W / (2 * hall.halfW); // pixels per unit
  const glow = (color, blur) => { ctx.shadowColor = color; ctx.shadowBlur = blur; };

  // central runner: twin light-blue lines from the entrance to the apse
  ctx.strokeStyle = PALETTE.light; ctx.lineWidth = 0.07 * ppu; glow(PALETTE.light, 0.25 * ppu);
  for (const off of [-1.6, 1.6]) {
    ctx.beginPath(); ctx.moveTo(sx(off), sz(hall.zMax - 1)); ctx.lineTo(sx(off), sz(hall.zMin + 1)); ctx.stroke();
  }
  // saffron diamonds along the runner
  ctx.fillStyle = PALETTE.saffron; glow(PALETTE.saffron, 0.3 * ppu);
  for (let z = hall.zMax - 3; z > hall.zMin + 2; z -= 3.5) {
    if (Math.abs(z - hall.sealZ) < 6) continue;
    const cx = sx(0), cy = sz(z), r = 0.32 * ppu;
    ctx.beginPath(); ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r * 0.6, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r * 0.6, cy); ctx.closePath(); ctx.fill();
  }
  // rings around the seal
  ctx.lineWidth = 0.09 * ppu;
  ctx.strokeStyle = PALETTE.saffron; glow(PALETTE.saffron, 0.35 * ppu);
  ctx.beginPath(); ctx.arc(sx(0), sz(hall.sealZ), 5.4 * ppu, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = PALETTE.light; glow(PALETTE.light, 0.3 * ppu); ctx.lineWidth = 0.05 * ppu;
  ctx.beginPath(); ctx.arc(sx(0), sz(hall.sealZ), 5.9 * ppu, 0, Math.PI * 2); ctx.stroke();

  // leading lines to each portal, in the portal's color
  for (const p of portals) {
    const col = colorOf(p.color);
    ctx.strokeStyle = col; glow(col, 0.35 * ppu); ctx.lineWidth = 0.09 * ppu;
    const x0 = p.z === hall.sealZ ? 5.4 * p.side : 1.6 * p.side;
    ctx.beginPath(); ctx.moveTo(sx(x0), sz(p.z)); ctx.lineTo(sx((hall.halfW - 0.6) * p.side), sz(p.z)); ctx.stroke();
    // threshold glow bar in front of the door
    ctx.fillStyle = col; glow(col, 0.5 * ppu);
    ctx.fillRect(sx((hall.halfW - 1.2) * p.side) - (p.side < 0 ? 0 : 0.5 * ppu), sz(p.z + 2.0), 0.5 * ppu, 4.0 * ppu);
  }
  ctx.shadowBlur = 0;
  return c;
}

// The central seal, drawn as an emissive decal.
export function sealCanvas(size) {
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const cx = size / 2, R = size * 0.48;
  ctx.clearRect(0, 0, size, size);
  ctx.lineCap = 'round';
  const ring = (r, w, col, blur) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.shadowColor = col; ctx.shadowBlur = blur; ctx.beginPath(); ctx.arc(cx, cx, r, 0, Math.PI * 2); ctx.stroke(); };
  ring(R * 0.97, size * 0.012, PALETTE.saffron, size * 0.02);
  ring(R * 0.88, size * 0.005, PALETTE.light, size * 0.015);
  // 13 stars on the band, one per house of the trust
  ctx.fillStyle = PALETTE.white; ctx.shadowColor = PALETTE.light; ctx.shadowBlur = size * 0.02;
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2 - Math.PI / 2;
    star(ctx, cx + Math.cos(a) * R * 0.925, cx + Math.sin(a) * R * 0.925, size * 0.016, size * 0.007, 5);
  }
  // compass rays
  ctx.shadowColor = PALETTE.saffron; ctx.shadowBlur = size * 0.015;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const long = i % 4 === 0, mid = i % 2 === 0;
    const r1 = R * 0.22, r2 = R * (long ? 0.84 : mid ? 0.66 : 0.52);
    const w = size * (long ? 0.05 : 0.028);
    ctx.fillStyle = long ? PALETTE.saffron : mid ? PALETTE.orange : PALETTE.light;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r2, cx + Math.sin(a) * r2);
    ctx.lineTo(cx + Math.cos(a + Math.PI / 2) * w * 0.5 + Math.cos(a) * r1, cx + Math.sin(a + Math.PI / 2) * w * 0.5 + Math.sin(a) * r1);
    ctx.lineTo(cx + Math.cos(a - Math.PI / 2) * w * 0.5 + Math.cos(a) * r1, cx + Math.sin(a - Math.PI / 2) * w * 0.5 + Math.sin(a) * r1);
    ctx.closePath(); ctx.fill();
  }
  ring(R * 0.2, size * 0.01, PALETTE.saffron, size * 0.02);
  // monogram
  ctx.shadowColor = PALETTE.saffron; ctx.shadowBlur = size * 0.02;
  ctx.fillStyle = PALETTE.white;
  ctx.font = `600 ${Math.round(size * 0.1)}px ${SERIF}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('A.C.T.', cx, cx + size * 0.005);
  ctx.shadowBlur = 0;
  return c;
}

function star(ctx, x, y, r1, r2, n) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? r2 : r1;
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill();
}

// Vault: royal blue coffering with a sprinkle of white and saffron stars (tileable along the hall).
export function vaultCanvas(w, h) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, '#1A44C4'); g.addColorStop(0.5, '#2457E0'); g.addColorStop(1, '#1A44C4');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // coffers
  const cols = 8, rows = 2;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const cw = w / cols, ch = h / rows;
    const x = i * cw + cw * 0.12, y = j * ch + ch * 0.12;
    ctx.fillStyle = 'rgba(15,46,140,0.55)'; ctx.fillRect(x, y, cw * 0.76, ch * 0.76);
    ctx.fillStyle = 'rgba(143,211,255,0.10)'; ctx.fillRect(x + cw * 0.08, y + ch * 0.08, cw * 0.6, ch * 0.6);
  }
  return c;
}
export function vaultStarsCanvas(w, h) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
  const cols = 8, rows = 2;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const cw = w / cols, ch = h / rows;
    const x = i * cw + cw / 2, y = j * ch + ch / 2;
    ctx.fillStyle = (i + j) % 3 === 0 ? PALETTE.saffron : PALETTE.white;
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = cw * 0.08;
    star(ctx, x, y, cw * 0.09, cw * 0.035, 4);
  }
  ctx.shadowBlur = 0;
  // coffer rim glow lines
  ctx.strokeStyle = 'rgba(244,196,48,0.55)'; ctx.lineWidth = Math.max(1, w / 512);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const cw = w / cols, ch = h / rows;
    ctx.strokeRect(i * cw + cw * 0.12, j * ch + ch * 0.12, cw * 0.76, ch * 0.76);
  }
  return c;
}

// Window tracery: opaque stone everywhere except a pointed arch with mullions and a rose.
// Alpha is used as an opacity mask (alpha test), so it also shapes the light shafts.
export function traceryCanvas(w, h) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'destination-out';
  const pad = w * 0.08;
  const archTop = h * 0.04, springY = h * 0.34, bottom = h - pad;
  const L = pad, R = w - pad;
  const pointedArch = (l, r, top, spring, bot) => {
    const span = r - l;
    ctx.beginPath();
    ctx.moveTo(l, bot); ctx.lineTo(l, spring);
    ctx.quadraticCurveTo(l, top + (spring - top) * 0.15, (l + r) / 2, top);
    ctx.quadraticCurveTo(r, top + (spring - top) * 0.15, r, spring);
    ctx.lineTo(r, bot); ctx.closePath(); ctx.fill();
    return span;
  };
  pointedArch(L, R, archTop, springY, bottom);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#fff';
  // mullions
  const mw = w * 0.05;
  ctx.fillRect(w / 2 - mw / 2, springY + h * 0.06, mw, bottom - springY);
  ctx.fillRect(L, h * 0.62, R - L, mw * 0.8);
  // rose ring
  ctx.strokeStyle = '#fff'; ctx.lineWidth = mw * 0.8;
  ctx.beginPath(); ctx.arc(w / 2, springY - h * 0.03, w * 0.16, 0, Math.PI * 2); ctx.stroke();
  ctx.fillRect(w / 2 - mw / 2, springY - h * 0.03 + w * 0.16, mw, h * 0.1);
  return c;
}

// The bright sky seen through the windows (emissive).
export function skyPaneCanvas(w, h) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#E9F6FF'); g.addColorStop(0.45, PALETTE.light); g.addColorStop(1, '#5AA9F0');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  return c;
}

// Motto banner. progress 0..1 lights letters left to right; the unlit engraving always shows faintly.
let _litCache = null;
export function drawMotto(canvas, progress, flash = 0, text = MOTTO_LINES) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const n = text.length, gap = n === 2 ? 0.32 : 0.29;
  const lines = text.map((t, i) => [t, h * (0.53 + (i - (n - 1) / 2) * gap)]);
  // fit the longest line to 90% of the banner, whatever serif the device has
  let size = Math.round(h * (n === 2 ? 0.2 : 0.235));
  ctx.font = `600 ${size}px ${SERIF}`;
  const widest = Math.max(...lines.map(([t]) => ctx.measureText(t).width));
  if (widest > w * 0.9) size = Math.floor(size * (w * 0.9) / widest);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `600 ${size}px ${SERIF}`;
  ctx.fillStyle = 'rgba(143,211,255,0.3)';
  for (const [t, y] of lines) ctx.fillText(t, w / 2, y);
  if (progress <= 0) return;
  if (!_litCache || _litCache.width !== w || _litCache.height !== h) {
    _litCache = makeCanvas(w, h);
  }
  const lc = _litCache.getContext('2d');
  lc.globalCompositeOperation = 'source-over';
  lc.clearRect(0, 0, w, h);
  lc.textAlign = 'center'; lc.textBaseline = 'middle';
  lc.font = `600 ${size}px ${SERIF}`;
  lc.shadowColor = PALETTE.orange; lc.shadowBlur = h * 0.06;
  lc.fillStyle = PALETTE.saffron;
  for (const [t, y] of lines) lc.fillText(t, w / 2, y);
  lc.shadowBlur = 0; lc.fillStyle = '#FFE28F';
  for (const [t, y] of lines) lc.fillText(t, w / 2, y);
  const edge = progress * w * 1.15;
  if (progress < 1) {
    lc.globalCompositeOperation = 'destination-in';
    const m = lc.createLinearGradient(edge - w * 0.08, 0, edge, 0);
    m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)');
    lc.fillStyle = m; lc.fillRect(0, 0, w, h);
    lc.globalCompositeOperation = 'source-over';
  }
  ctx.drawImage(_litCache, 0, 0);
  if (progress < 1) {
    const sg = ctx.createRadialGradient(edge - w * 0.04, h * 0.5, 0, edge - w * 0.04, h * 0.5, h * 0.45);
    sg.addColorStop(0, 'rgba(255,244,214,0.85)'); sg.addColorStop(0.35, 'rgba(255,122,26,0.35)'); sg.addColorStop(1, 'rgba(255,122,26,0)');
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = sg; ctx.fillRect(edge - w * 0.04 - h * 0.5, 0, h, h);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (flash > 0) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(255,190,90,${0.18 * flash})`; ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  }
}

// Banner cloth (diffuse): royal blue with saffron trim and a fringe.
export function bannerClothCanvas(w, h) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#1C49CF'); g.addColorStop(1, '#163CB0');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // woven texture
  ctx.globalAlpha = 0.06; ctx.fillStyle = '#fff';
  for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.saffron;
  ctx.fillRect(0, h * 0.04, w, h * 0.025);
  ctx.fillRect(0, h * 0.93, w, h * 0.025);
  return c;
}

// Text label for a doorway (transparent background, used as emissive + opacity).
export function labelCanvas(text, color, w = 1024, h = 192) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let fs = Math.round(h * 0.5);
  ctx.font = `600 ${fs}px ${SERIF}`;
  const tw = ctx.measureText(text).width;
  if (tw > w * 0.9) { fs = Math.floor(fs * (w * 0.9) / tw); ctx.font = `600 ${fs}px ${SERIF}`; }
  ctx.shadowColor = color; ctx.shadowBlur = h * 0.12;
  ctx.fillStyle = color; ctx.fillText(text, w / 2, h * 0.52);
  ctx.shadowBlur = 0; ctx.fillStyle = '#FFFFFF';
  ctx.fillText(text, w / 2, h * 0.52);
  return c;
}

// Founder plaque face (diffuse): white marble slab with engraved saffron text.
export function plaqueCanvas(w, h, plaque) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#F7F9FF'); g.addColorStop(1, '#E3ECFA');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = PALETTE.royal; ctx.fillRect(0, 0, w, h * 0.2);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.saffron;
  ctx.font = `600 ${Math.round(h * 0.075)}px ${SERIF}`;
  ctx.fillText(plaque.title, w / 2, h * 0.1);
  ctx.fillStyle = '#16337F';
  ctx.font = `${Math.round(h * 0.042)}px ${SERIF}`;
  const lines = wrap(ctx, plaque.body.join('  '), w * 0.84);
  let y = h * 0.29;
  for (const l of lines.slice(0, 9)) { ctx.fillText(l, w / 2, y); y += h * 0.062; }
  ctx.fillStyle = '#C98A00';
  ctx.font = `italic 600 ${Math.round(h * 0.06)}px ${SERIF}`;
  ctx.fillText(plaque.sign, w / 2, h * 0.86);
  ctx.fillStyle = '#16337F';
  ctx.font = `${Math.round(h * 0.034)}px ${SANS}`;
  ctx.fillText(plaque.role.toUpperCase(), w / 2, h * 0.93);
  return c;
}

export function wrap(ctx, text, maxW) {
  const words = text.split(/\s+/); const lines = []; let line = '';
  for (const wd of words) {
    const t = line ? line + ' ' + wd : wd;
    if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = wd; } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

// Soft round particle sprite.
export function dotCanvas(size) {
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  return c;
}

// Environment cubemap for ambient light and metal reflections, painted from a direction function.
export function envCubemap(device, size = 128) {
  const faces = [];
  const dirs = [
    (u, v) => [1, -v, -u], (u, v) => [-1, -v, u],
    (u, v) => [u, 1, v], (u, v) => [u, -1, -v],
    (u, v) => [u, -v, 1], (u, v) => [-u, -v, -1]
  ];
  const lerp = (a, b, t) => a + (b - a) * t;
  for (let f = 0; f < 6; f++) {
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const u = ((x + 0.5) / size) * 2 - 1, v = ((y + 0.5) / size) * 2 - 1;
      let [dx, dy, dz] = dirs[f](u, v);
      const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      // vault (royal blue) above, warm saffron glow at the horizon, pale marble floor below
      let r, g, b;
      if (dy > 0) {
        const t = Math.pow(dy, 0.6);
        r = lerp(250, 40, t); g = lerp(214, 92, t); b = lerp(140, 225, t);
      } else {
        const t = Math.pow(-dy, 0.5);
        r = lerp(250, 236, t); g = lerp(222, 238, t); b = lerp(170, 240, t);
      }
      // bright window bands along +x / -x at mid height
      const win = Math.max(0, Math.abs(dx) - 0.55) * Math.max(0, 1 - Math.abs(dy - 0.2) * 3) * (0.5 + 0.5 * Math.cos(dz * 14));
      r = lerp(r, 235, Math.min(1, win * 3)); g = lerp(g, 246, Math.min(1, win * 3)); b = lerp(b, 255, Math.min(1, win * 3));
      const i = (y * size + x) * 4;
      img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    faces.push(c);
  }
  const cube = new pc.Texture(device, {
    name: 'env', cubemap: true, width: size, height: size,
    format: pc.PIXELFORMAT_SRGBA8, mipmaps: true,
    minFilter: pc.FILTER_LINEAR_MIPMAP_LINEAR, magFilter: pc.FILTER_LINEAR,
    addressU: pc.ADDRESS_CLAMP_TO_EDGE, addressV: pc.ADDRESS_CLAMP_TO_EDGE
  });
  cube.setSource(faces);
  return cube;
}

// Rose window glass (emissive), with saffron tracery.
export function roseCanvas(size) {
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const cx = size / 2, R = size * 0.49;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, size, size);
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cx, R, 0, Math.PI * 2); ctx.clip();
  const g = ctx.createRadialGradient(cx, cx, 0, cx, cx, R);
  g.addColorStop(0, '#FFF6D8'); g.addColorStop(0.18, PALETTE.saffron); g.addColorStop(0.24, '#DFF2FF');
  g.addColorStop(0.6, PALETTE.light); g.addColorStop(0.95, '#4E9BEA');
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  // petals
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,122,26,0.55)' : i % 3 === 1 ? 'rgba(31,163,91,0.45)' : 'rgba(247,249,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a) * R * 0.55, cx + Math.sin(a) * R * 0.55, R * 0.2, R * 0.09, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // tracery
  ctx.strokeStyle = '#1A1A1A'; ctx.lineWidth = size * 0.018;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * R * 0.25, cx + Math.sin(a) * R * 0.25); ctx.lineTo(cx + Math.cos(a) * R, cx + Math.sin(a) * R); ctx.stroke();
  }
  for (const r of [0.25, 0.82, 0.985]) { ctx.beginPath(); ctx.arc(cx, cx, R * r, 0, Math.PI * 2); ctx.stroke(); }
  return c;
}

// Jewelry Studio door sign: a royal-blue board with rounded ends, white lettering with a saffron glow,
// and a saffron diamond at each end. No border lines. Alpha outside the board.
export function studioSignCanvas(text, w = 1024, h = 192) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  const r = h * 0.5;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#2B5DEB'); g.addColorStop(0.55, PALETTE.royal); g.addColorStop(1, '#1843C2');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(r, 0); ctx.lineTo(w - r, 0); ctx.arc(w - r, r, r, -Math.PI / 2, Math.PI / 2); ctx.lineTo(r, h); ctx.arc(r, r, r, Math.PI / 2, Math.PI * 1.5);
  ctx.closePath(); ctx.fill();
  // soft top sheen
  const s = ctx.createLinearGradient(0, 0, 0, h * 0.5);
  s.addColorStop(0, 'rgba(255,255,255,0.18)'); s.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = s; ctx.fill();
  // saffron diamonds
  const dia = (x) => { const d = h * 0.17; ctx.beginPath(); ctx.moveTo(x, h / 2 - d); ctx.lineTo(x + d * 0.75, h / 2); ctx.lineTo(x, h / 2 + d); ctx.lineTo(x - d * 0.75, h / 2); ctx.closePath(); ctx.fill(); };
  ctx.shadowColor = PALETTE.saffron; ctx.shadowBlur = h * 0.12; ctx.fillStyle = PALETTE.saffron;
  dia(h * 0.62); dia(w - h * 0.62);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let fs = Math.round(h * 0.46);
  ctx.font = `600 ${fs}px ${SERIF}`;
  const room = w - h * 1.9;
  const tw = ctx.measureText(text).width;
  if (tw > room) { fs = Math.floor(fs * room / tw); ctx.font = `600 ${fs}px ${SERIF}`; }
  ctx.shadowColor = PALETTE.saffron; ctx.shadowBlur = h * 0.14;
  ctx.fillStyle = '#FFFFFF'; ctx.fillText(text, w / 2, h * 0.53);
  ctx.shadowBlur = 0; ctx.fillText(text, w / 2, h * 0.53);
  return c;
}

// Small white title plate for a framed piece: royal-blue serif title on white, saffron dot.
export function piecePlateCanvas(title, w = 512, h = 96) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = PALETTE.white; ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let fs = Math.round(h * 0.36);
  ctx.font = `600 ${fs}px ${SERIF}`;
  const tw = ctx.measureText(title).width;
  if (tw > w * 0.86) { fs = Math.floor(fs * (w * 0.86) / tw); ctx.font = `600 ${fs}px ${SERIF}`; }
  ctx.fillStyle = PALETTE.royalDeep; ctx.fillText(title, w / 2, h * 0.54);
  return c;
}

// Real to Reels Studio Alley marquee: royal-blue board, orange rim with saffron bulbs, two lines of type
export function marqueeSignCanvas(top, main, w = 1024, h = 288) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  const rr = (x, y, ww, hh, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + ww - r, y); ctx.quadraticCurveTo(x + ww, y, x + ww, y + r); ctx.lineTo(x + ww, y + hh - r); ctx.quadraticCurveTo(x + ww, y + hh, x + ww - r, y + hh); ctx.lineTo(x + r, y + hh); ctx.quadraticCurveTo(x, y + hh, x, y + hh - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath(); };
  ctx.fillStyle = PALETTE.orange; rr(0, 0, w, h, h * 0.14); ctx.fill();
  const inset = h * 0.1;
  const g = ctx.createLinearGradient(0, inset, 0, h - inset);
  g.addColorStop(0, '#2B5DEB'); g.addColorStop(0.6, PALETTE.royal); g.addColorStop(1, '#1843C2');
  ctx.fillStyle = g; rr(inset, inset, w - inset * 2, h - inset * 2, h * 0.08); ctx.fill();
  // bulbs around the rim
  const br = h * 0.028; ctx.fillStyle = PALETTE.saffron; ctx.shadowColor = PALETTE.saffron; ctx.shadowBlur = br * 3;
  const n = 22;
  for (let i = 0; i <= n; i++) { const x = inset * 0.5 + (w - inset) * i / n; for (const y of [inset * 0.5, h - inset * 0.5]) { ctx.beginPath(); ctx.arc(x, y, br, 0, Math.PI * 2); ctx.fill(); } }
  for (let i = 1; i < 5; i++) { const y = inset * 0.5 + (h - inset) * i / 5; for (const x of [inset * 0.5, w - inset * 0.5]) { ctx.beginPath(); ctx.arc(x, y, br, 0, Math.PI * 2); ctx.fill(); } }
  ctx.shadowBlur = 0;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const room = w - inset * 4;
  const fit = (txt, size, weight) => { let fs = size; ctx.font = `${weight} ${fs}px ${SERIF}`; const tw = ctx.measureText(txt).width; if (tw > room) { fs = Math.floor(fs * room / tw); ctx.font = `${weight} ${fs}px ${SERIF}`; } };
  fit(top, Math.round(h * 0.2), 600); ctx.fillStyle = PALETTE.saffron; ctx.fillText(top, w / 2, h * 0.33);
  fit(main, Math.round(h * 0.34), 700); ctx.shadowColor = PALETTE.orange; ctx.shadowBlur = h * 0.06; ctx.fillStyle = '#FFFFFF';
  ctx.fillText(main, w / 2, h * 0.64); ctx.shadowBlur = 0; ctx.fillText(main, w / 2, h * 0.64);
  return c;
}

// Menfinity Suits door sign: a black board with a crimson rim, white lettering, a red rule between two lines
// and a red diamond at each end. Alpha outside the board.
export function menfinitySignCanvas(top, main, w = 1024, h = 288) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  const rr = (x, y, ww, hh, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + ww - r, y); ctx.quadraticCurveTo(x + ww, y, x + ww, y + r); ctx.lineTo(x + ww, y + hh - r); ctx.quadraticCurveTo(x + ww, y + hh, x + ww - r, y + hh); ctx.lineTo(x + r, y + hh); ctx.quadraticCurveTo(x, y + hh, x, y + hh - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath(); };
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#1a1a1e'); bg.addColorStop(0.5, '#070709'); bg.addColorStop(1, '#111115');
  ctx.fillStyle = bg; rr(0, 0, w, h, h * 0.1); ctx.fill();
  const inset = h * 0.045;
  ctx.strokeStyle = PALETTE.crimson; ctx.lineWidth = Math.max(3, h * 0.02);
  rr(inset, inset, w - inset * 2, h - inset * 2, h * 0.07); ctx.stroke();
  // red diamonds at each end
  const dia = (x) => { const d = h * 0.13; ctx.beginPath(); ctx.moveTo(x, h / 2 - d); ctx.lineTo(x + d * 0.72, h / 2); ctx.lineTo(x, h / 2 + d); ctx.lineTo(x - d * 0.72, h / 2); ctx.closePath(); ctx.fill(); };
  ctx.shadowColor = PALETTE.crimson; ctx.shadowBlur = h * 0.1; ctx.fillStyle = PALETTE.crimson;
  dia(h * 0.6); dia(w - h * 0.6);
  ctx.shadowBlur = 0;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const room = w - h * 1.9;
  // top line, letter-spaced
  const spaced = (txt, y, size, weight, color, gap) => {
    ctx.font = weight + ' ' + size + 'px ' + SERIF; ctx.fillStyle = color;
    const chars = [...txt];
    const total0 = chars.reduce((s, ch) => s + ctx.measureText(ch).width + gap, -gap);
    const k = total0 > room ? room / total0 : 1;
    ctx.font = weight + ' ' + Math.round(size * k) + 'px ' + SERIF;
    const widths = chars.map((ch) => ctx.measureText(ch).width);
    const total = widths.reduce((s, m) => s + m + gap * k, -gap * k);
    let x = w / 2 - total / 2;
    for (let i = 0; i < chars.length; i++) { ctx.fillText(chars[i], x + widths[i] / 2, y); x += widths[i] + gap * k; }
  };
  spaced(top, h * 0.31, Math.round(h * 0.155), 600, '#F4F1EA', h * 0.045);
  // crimson rule
  ctx.fillStyle = PALETTE.crimson; ctx.fillRect(w / 2 - w * 0.16, h * 0.445, w * 0.32, Math.max(2, h * 0.012));
  // main line
  let fs = Math.round(h * 0.32);
  ctx.font = '700 ' + fs + 'px ' + SERIF;
  const tw = ctx.measureText(main).width;
  if (tw > room) { fs = Math.floor(fs * room / tw); ctx.font = '700 ' + fs + 'px ' + SERIF; }
  ctx.shadowColor = 'rgba(216,32,46,0.9)'; ctx.shadowBlur = h * 0.07;
  ctx.fillStyle = '#FFFFFF'; ctx.fillText(main, w / 2, h * 0.67); ctx.shadowBlur = 0; ctx.fillText(main, w / 2, h * 0.67);
  // small TM at the upper right of the main line
  const mw = ctx.measureText(main).width;
  ctx.font = '600 ' + Math.round(fs * 0.3) + 'px ' + SERIF; ctx.fillStyle = '#F4F1EA';
  ctx.fillText('\u2122', Math.min(w - inset * 2.2, w / 2 + mw / 2 + fs * 0.16), h * 0.67 - fs * 0.38);
  return c;
}
