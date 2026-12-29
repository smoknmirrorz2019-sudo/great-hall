/* Motif registry (300 generators), repeat engine, SVG + canvas renderers */
import { FAMILIES_A } from './families-a.js';
import { FAMILIES_B } from './families-b.js';
import { rng, TAU } from './geo.js';

export const FAMILIES = [...FAMILIES_A, ...FAMILIES_B];
const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export const REGISTRY = [];
export const BY_ID = new Map();
FAMILIES.forEach((fam) => {
  fam.variants.forEach((name, i) => {
    const m = { id: `${fam.key}--${slug(name)}`, name, family: fam.key, familyName: fam.name, index: i, kind: fam.kind, ownCurve: !!fam.ownCurve, rare: !!fam.rare, fam };
    REGISTRY.push(m); BY_ID.set(m.id, m);
  });
});
/* legacy ids from Motif Lab v1 */
export const LEGACY = { chevron: 'chevron--classic-v', arrow: 'arrow--classic-arrow', spiral: 'spiral--archimedean' };

export const REPEATS = [
  ['single', 'Single'], ['row', 'Row'], ['column', 'Column'], ['grid', 'Grid'], ['radial', 'Radial'],
  ['halfdrop', 'Half-drop'], ['brick', 'Brick'], ['mirror', 'Mirror'], ['rotate4', 'Rotate-4'], ['ogee', 'Ogee'], ['border', 'Border'], ['scatter', 'All-over scatter'],
];

export function familyDefaults(fam) {
  const d = { detail: fam.defD ?? 40, density: 3, curvature: fam.defC ?? (fam.ownCurve ? 0.15 : 0) };
  if (fam.key === 'spiral') d.density = 4;
  if (fam.kind === 'tile') return { ...d, repeat: 'grid', count: 8, spacing: 100, scale: 0.5, width: 4 };
  if (fam.kind === 'band') return { ...d, repeat: 'column', count: 4, spacing: 130, scale: 0.9, width: 7 };
  return { ...d, repeat: 'single', count: 3, spacing: 150, scale: 1, width: 10 };
}

/* ---------- primitive generation with cache ---------- */
const cache = new Map();
export function motifPrims(id, l) {
  const m = BY_ID.get(id) || BY_ID.get(LEGACY[id]);
  if (!m) throw new Error('Unknown motif ' + id);
  const d = Math.round(l.detail ?? 40), n = Math.max(1, Math.min(9, Math.round(l.density ?? 3))), c = +(l.curvature ?? 0);
  const key = `${m.id}|${d}|${n}|${m.ownCurve ? c.toFixed(2) : 0}`;
  let prims = cache.get(key);
  if (!prims) {
    prims = m.fam.gen(m.index, { d, dn: (d - 10) / 70, n, c });
    if (cache.size > 600) cache.clear();
    cache.set(key, prims);
  }
  if (!m.ownCurve && Math.abs(c) > 0.001) prims = bend(prims, c);
  return prims;
}
function bend(prims, c) {
  const k = 0.006 * c;
  return prims.map((q) => {
    if (q.c) return { ...q, c: [q.c[0], q.c[1] + k * q.c[0] * q.c[0], q.c[2]] };
    const p = q.p.slice(); for (let i = 0; i < p.length; i += 2) p[i + 1] += k * p[i] * p[i]; return { ...q, p };
  });
}

/* ---------- SVG unit ---------- */
const f1 = (v) => (Math.round(v * 10) / 10).toString();
function signedArea(p) { let a = 0; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; a += p[i] * p[j + 1] - p[j] * p[i + 1]; } return a; }
function pathD(q) {
  if (q.c) { const [x, y, r] = q.c; return `M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0Z`; }
  let p = q.p;
  if (q.z && (q.m === 'f' || q.m === 'a' || q.m === 'fs') && signedArea(p) < 0) { const r = []; for (let i = p.length - 2; i >= 0; i -= 2) r.push(p[i], p[i + 1]); p = r; }
  let s = `M${f1(p[0])} ${f1(p[1])}`;
  for (let i = 2; i < p.length; i += 2) s += `L${f1(p[i])} ${f1(p[i + 1])}`;
  return q.z ? s + 'Z' : s;
}
function effMode(q, solid) { return solid && q.m === 's' && (q.z || q.c) ? 'fs' : q.m; }
export function unitSVG(prims, l) {
  const groups = new Map();
  for (const q of prims) {
    const m = effMode(q, l.solid);
    const sw = Math.min((l.width || 1) * (q.w ?? 1), q.wmax ?? Infinity);
    const key = `${m}|${m === 'f' || m === 'a' ? 0 : f1(sw)}|${q.o ?? 1}|${q.dash ? q.dash.join(',') : ''}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(pathD(q));
  }
  let out = '';
  for (const [key, ds] of groups) {
    const [m, sw, o, dash] = key.split('|');
    const ink = l.color, acc = l.accent || ink;
    let attrs;
    if (m === 'f') attrs = `fill="${ink}"`;
    else if (m === 'a') attrs = `fill="${acc}"`;
    else if (m === 'fs') attrs = `fill="${ink}" stroke="${ink}" stroke-width="${sw}" stroke-linejoin="round"`;
    else attrs = `fill="none" stroke="${m === 'A' ? acc : ink}" stroke-width="${sw}" stroke-linecap="butt" stroke-linejoin="miter" stroke-miterlimit="4"`;
    if (dash) attrs += ` stroke-dasharray="${dash}"`;
    if (o !== '1') attrs += ` opacity="${o}"`;
    out += `<path d="${ds.join('')}" ${attrs}/>`;
  }
  return out;
}

/* ---------- repeat placements: [x, y, rotDeg, flipX, flipY] ---------- */
export function placements(l) {
  const n = Math.max(1, Math.round(l.count)), sp = l.spacing, out = [];
  const grid = (fn) => { for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) fn(r, c, (c - (n - 1) / 2) * sp, (r - (n - 1) / 2) * sp); };
  switch (l.repeat) {
    case 'single': out.push([0, 0, 0]); break;
    case 'row': for (let i = 0; i < n; i++) out.push([(i - (n - 1) / 2) * sp, 0, 0]); break;
    case 'column': for (let i = 0; i < n; i++) out.push([0, (i - (n - 1) / 2) * sp, 0]); break;
    case 'grid': grid((r, c, x, y) => out.push([x, y, 0])); break;
    case 'radial': for (let i = 0; i < n; i++) { const th = (i / n) * TAU; out.push([Math.cos(th) * sp, Math.sin(th) * sp, (i / n) * 360 + 90]); } break;
    case 'halfdrop': grid((r, c, x, y) => out.push([x, y + (c % 2 ? sp / 2 : 0), 0])); break;
    case 'brick': grid((r, c, x, y) => out.push([x + (r % 2 ? sp / 2 : 0), y, 0])); break;
    case 'mirror': grid((r, c, x, y) => out.push([x, y, 0, c % 2 === 1, r % 2 === 1])); break;
    case 'rotate4': grid((r, c, x, y) => out.push([x, y, [0, 90, 270, 180][(r % 2) * 2 + (c % 2)]])); break;
    case 'ogee': grid((r, c, x, y) => out.push([x, y + (c % 2 ? sp / 2 : 0), 0, (r + c) % 2 === 1, false])); break;
    case 'border': {
      const side = Math.max(2, n), half = ((side - 1) * sp) / 2;
      for (let i = 0; i < side - 1; i++) {
        const t = -half + i * sp;
        out.push([t, -half, 0], [half, t, 90], [-t, half, 180], [-half, -t, 270]);
      }
      break;
    }
    case 'scatter': {
      const r = rng(4242 + n * 17 + Math.round(sp)), cnt = n * n, ext = (n * sp) / 2;
      for (let i = 0; i < cnt; i++) out.push([(r() * 2 - 1) * ext, (r() * 2 - 1) * ext, Math.floor(r() * 360)]);
      break;
    }
    default: out.push([0, 0, 0]);
  }
  return out;
}

/* ---------- canvas renderer (thumbnails, fast) ---------- */
export function drawPrims(ctx, prims, l) {
  for (const q of prims) {
    const m = effMode(q, l.solid);
    ctx.globalAlpha = q.o ?? 1;
    ctx.beginPath();
    if (q.c) ctx.arc(q.c[0], q.c[1], q.c[2], 0, TAU);
    else { const p = q.p; ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); if (q.z) ctx.closePath(); }
    const ink = l.color, acc = l.accent || ink;
    if (m === 'f' || m === 'a' || m === 'fs') { ctx.fillStyle = m === 'a' ? acc : ink; ctx.fill('nonzero'); }
    if (m === 's' || m === 'A' || m === 'fs') {
      ctx.strokeStyle = m === 'A' ? acc : ink; ctx.lineWidth = Math.min((l.width || 1) * (q.w ?? 1), q.wmax ?? Infinity);
      ctx.setLineDash(q.dash || []); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1; ctx.setLineDash([]);
}
export function drawThumb(canvas, m, colors) {
  const ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height, fam = m.fam;
  const def = familyDefaults(fam);
  const l = { detail: def.detail, density: def.density, curvature: def.curvature, color: colors.ink, accent: colors.accent, solid: false };
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = colors.bg; ctx.fillRect(0, 0, W, H);
  const prims = motifPrims(m.id, l);
  if (fam.kind === 'tile') {
    const s = W / 400; l.width = 1.6 / s;
    for (const dx of [-100, 100]) for (const dy of [-100, 100]) { ctx.setTransform(s, 0, 0, s, W / 2 + dx * s, H / 2 + dy * s); drawPrims(ctx, prims, l); }
  } else if (fam.kind === 'band') {
    const s = W / 230; l.width = 2.2 / s;
    for (const dy of [-70, 0, 70]) { ctx.setTransform(s, 0, 0, s, W / 2, H / 2 + dy * s * 0.9); drawPrims(ctx, prims, l); }
  } else {
    let s = W / 240; if (fam.key === 'spiral') s = W / 330;
    l.width = 2.4 / s; ctx.setTransform(s, 0, 0, s, W / 2, H / 2); drawPrims(ctx, prims, l);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
