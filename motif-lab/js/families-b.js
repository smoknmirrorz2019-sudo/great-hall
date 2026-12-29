/* Motif families 16-30, including the R.A.R.E. pattern families
   (Mirrorz Grid, Circuit Kente, Restricted Camo, Aerospace Patch Field, Renaissance Cipher, Reversible Quilt Qollection).
   All geometry is original. */
import {
  TAU, PI, rad, rng, S, SA, F, A, C, quad, arc, circ, rect, crect, rrect, ngon, star, diamond,
  fnLine, param, xf, xfPrims, reverse, smoothClosed, clipSeg, clipSegCircle, clipPoly, stairs, wrap,
} from './geo.js';

/* ---------- 16. Concentric rings (single) ---------- */
const rings = {
  key: 'rings', name: 'Concentric Rings', kind: 'single', defD: 40,
  variants: ['Concentric Rings', 'Square Rings', 'Drift Rings', 'Dashed Rings', 'Ring of Dots', 'Ellipse Ripple', 'Rainbow Arcs', 'Bullseye', 'Corner Arcs', 'Ring Cluster'],
  gen(i, k) {
    const m = k.n + 1, o = [];
    for (let j = 0; j < m; j++) {
      const r = (100 * (j + 1)) / m;
      switch (i) {
        case 0: o.push(C(0, 0, r)); break;
        case 1: o.push(S(crect(0, 0, 2 * r, 2 * r), true)); break;
        case 2: o.push(C(j * k.dn * 8 - m * k.dn * 4, 0, r)); break;
        case 3: o.push(C(0, 0, r, 's', 1, { dash: [6 + k.dn * 14, 6] })); break;
        case 4: { const cnt = Math.max(4, Math.round((TAU * r) / 18)); for (let q = 0; q < cnt; q++) { const a = (q * TAU) / cnt; o.push(C(Math.cos(a) * r, Math.sin(a) * r, 2 + k.dn * 5, 'f')); } break; }
        case 5: o.push(S(circ(0, 0, r, 40, r * 0.55), true)); break;
        case 6: o.push(S(arc(0, 40, r, PI, TAU, 30))); break;
        case 7: { const rr = (100 * (m - j)) / m; o.push(C(0, 0, rr, j % 2 ? 'a' : 'f')); break; }
        case 8: o.push(S(arc(-100, 100, r * 2, -PI / 2, 0, 24))); break;
        default: for (const [cx, cy] of [[-40, -25], [40, -25], [0, 45]]) o.push(C(cx, cy, (55 * (j + 1)) / m, 's', 0.7));
      }
    }
    return o;
  },
};

/* ---------- 17. Moiré (single) ---------- */
const moire = {
  key: 'moire', name: 'Moiré', kind: 'single', defD: 30,
  variants: ['Rotated Lines', 'Twin Rings', 'Twin Radials', 'Lines Over Rings', 'Wavy Interference', 'Grid Moiré', 'Dot Moiré', 'Counter Spirals', 'Zigzag Moiré', 'Ellipse Moiré'],
  gen(i, k) {
    const m = 10 + k.n * 3, ang = rad(2 + k.dn * 14), st = 200 / m, o = [];
    const lines = (a, mk) => { for (let j = -m; j <= m; j++) { const p = j * st; const l = xf([-200, p, 200, p], { a }); const c = clipSegCircle(...l, 100); if (c) o.push(mk(c, false, 0.5)); } };
    switch (i) {
      case 0: lines(0, S); lines(ang, SA); break;
      case 1: for (let j = 1; j <= m / 2; j++) { o.push(C(-6 - k.dn * 20, 0, j * st * 2 * 0.5, 's', 0.5), C(6 + k.dn * 20, 0, j * st * 0.98, 'A', 0.5)); } break;
      case 2: for (const [cx, mk] of [[-12, S], [12, SA]]) for (let j = 0; j < m * 2; j++) { const a = (j * PI) / m; const c = clipSegCircle(cx, 0, cx + Math.cos(a) * 300, Math.sin(a) * 300, 100); if (c) o.push(mk(c, false, 0.5)); } break;
      case 3: lines(ang * 3, S); for (let j = 1; j <= m / 2; j++) o.push(C(0, 0, j * st, 'A', 0.5)); break;
      case 4: for (let j = 0; j <= m; j++) { const y = -100 + j * st; o.push(S(fnLine((x) => y + 6 * Math.sin(x / 12), -100, 100, 60), false, 0.5), SA(fnLine((x) => y + 6 * Math.sin(x / (12 + k.dn * 8) + 1), -100, 100, 60), false, 0.5)); } break;
      case 5: for (const [a, mk] of [[0, S], [ang, SA]]) for (let j = -m; j <= m; j++) { const p = j * st; for (const l of [xf([-200, p, 200, p], { a }), xf([p, -200, p, 200], { a })]) { const c = clipSeg(...l, 100); if (c) o.push(mk(c, false, 0.4)); } } break;
      case 6: for (const [a, mode] of [[0, 'f'], [ang, 'a']]) for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) { const [px, py] = xf([x * st, y * st], { a }); if (px * px + py * py < 9800) o.push(C(px, py, st * 0.22, mode)); } break;
      case 7: { const sp = (dir, mk) => { const pts = []; const t = 5 + k.n; for (let s = 0; s <= t * 60; s++) { const th = (s / 60) * TAU, r = (th / (t * TAU)) * 100; pts.push(Math.cos(th * dir) * r, Math.sin(th * dir) * r); } o.push(mk(pts, false, 0.6)); }; sp(1, S); sp(-1, SA); break; }
      case 8: for (let j = 0; j <= m; j++) { const y = -100 + j * st; const z = (per, mk) => { const p = []; for (let x = -100; x <= 100; x += per) p.push(x, y + ((x / per) % 2 ? 4 : -4)); o.push(mk(p, false, 0.5)); }; z(10, S); z(11 + k.dn * 4, SA); } break;
      default: for (let j = 1; j <= m / 2; j++) { const r = j * st; o.push(S(circ(0, 0, r, 40, r * 0.6), true, 0.5), SA(xf(circ(0, 0, r, 40, r * 0.6), { a: ang * 2 }), true, 0.5)); }
    }
    return o;
  },
};

/* ---------- 18. Dotted halftone (tile) ---------- */
const halftone = {
  key: 'halftone', name: 'Dotted Halftone', kind: 'tile', defD: 45,
  variants: ['Linear Halftone', 'Radial Halftone', 'Diagonal Halftone', 'Hex-Pack Halftone', 'Line Halftone', 'Square Halftone', 'Ring Halftone', 'Cross Halftone', 'Wave Halftone', 'Stipple'],
  gen(i, k) {
    const g = 6 + k.n * 2, cell = 200 / g, mx = cell * 0.5 * (0.6 + k.dn * 0.5), o = [];
    if (i === 9) { const r = rng(909 + k.n); for (let j = 0; j < g * g * 0.7; j++) o.push(C(-100 + r() * 200, -100 + r() * 200, 0.8 + r() * mx * 0.6, 'f')); return o; }
    const fv = [
      (x) => (x + 100) / 200, (x, y) => 1 - Math.hypot(x, y) / 141, (x, y) => (x + y + 200) / 400, (x, y) => 1 - Math.hypot(x, y) / 141,
      (x) => (x + 100) / 200, (x, y) => (y + 100) / 200, (x, y) => Math.hypot(x, y) / 141, (x, y) => 1 - Math.abs(x) / 100,
      (x, y) => 0.5 + 0.5 * Math.sin(x / 25 + y / 45),
    ][i];
    for (let r = 0; r < g; r++) for (let q = 0; q < g; q++) {
      const off = i === 3 && r % 2 ? cell / 2 : 0;
      const x = -100 + (q + 0.5) * cell + off, y = -100 + (r + 0.5) * cell, v = Math.max(0, Math.min(1, fv(x, y)));
      if (v < 0.06) continue;
      if (i === 4) o.push(F(crect(x, y, cell * 1.01, cell * v * 0.9)));
      else if (i === 5) o.push(F(crect(x, y, 2 * mx * v, 2 * mx * v)));
      else if (i === 6) o.push(C(x, y, mx * v, 's', 0.4));
      else if (i === 7) { const s = mx * v; o.push(S([x - s, y, x + s, y], false, 0.5), S([x, y - s, x, y + s], false, 0.5)); }
      else o.push(C(x, y, mx * v, 'f'));
    }
    return o;
  },
};

/* ---------- 19. Reversible Quilt Qollection (tile blocks) ---------- */
const quilt = {
  key: 'quilt', name: 'Reversible Quilt Qollection', kind: 'tile', rare: true, defD: 40,
  variants: ['Log Cabin', 'Flying Geese', 'Pinwheel', 'Sawtooth Star', 'Nine Patch', 'Courthouse Steps', 'Hourglass', 'Churn Dash', 'Bow Tie', 'Half-Square Triangles'],
  gen(i, k) {
    const o = [], frame = S(rect(-100, -100, 200, 200), true, 0.3);
    switch (i) {
      case 0: case 5: {
        const rounds = 2 + Math.floor(k.n / 3), u = 200 / (2 * rounds + 1); let x0 = -u / 2, y0 = -u / 2, x1 = u / 2, y1 = u / 2;
        o.push(A(rect(x0, y0, u, u)));
        for (let r = 0; r < rounds; r++) {
          if (i === 0) {
            o.push(F(rect(x1, y0, u, y1 - y0))); x1 += u; o.push(F(rect(x0, y1, x1 - x0, u))); y1 += u;
            o.push(A(rect(x0 - u, y0, u, y1 - y0), { o: 0.8 })); x0 -= u; o.push(A(rect(x0, y0 - u, x1 - x0, u), { o: 0.8 })); y0 -= u;
          } else {
            o.push(F(rect(x0, y0 - u, x1 - x0, u)), F(rect(x0, y1, x1 - x0, u))); y0 -= u; y1 += u;
            o.push(A(rect(x0 - u, y0, u, y1 - y0)), A(rect(x1, y0, u, y1 - y0))); x0 -= u; x1 += u;
          }
        }
        break;
      }
      case 1: for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) { const x = -100 + c * 100, y = -100 + r * 50; o.push(F([x, y + 50, x + 50, y, x + 100, y + 50]), A([x, y, x + 50, y, x, y + 50], { o: 0.7 }), A([x + 50, y, x + 100, y, x + 100, y + 50], { o: 0.7 })); } break;
      case 2: o.push(F([-100, -100, 0, -100, 0, 0]), F([100, -100, 100, 0, 0, 0]), F([100, 100, 0, 100, 0, 0]), F([-100, 100, -100, 0, 0, 0]), A([-100, -100, -100, 0, 0, 0], { o: 0.6 }), A([100, -100, 0, -100, 0, 0], { o: 0.6 }), A([100, 100, 100, 0, 0, 0], { o: 0.6 }), A([-100, 100, 0, 100, 0, 0], { o: 0.6 })); break;
      case 3: { const u = 200 / 4; o.push(F(rect(-u, -u, 2 * u, 2 * u))); for (let s = 0; s < 4; s++) { const rot = (s * PI) / 2; o.push(A(xf([-u, -u, -u / 2 * 0, -2 * u, -u, -2 * u], { a: rot })), A(xf([u, -u, u, -2 * u, 0, -2 * u], { a: rot }))); } break; }
      case 4: for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push(((r + c) % 2 ? A : F)(rect(-100 + (c * 200) / 3, -100 + (r * 200) / 3, 200 / 3, 200 / 3))); break;
      case 6: o.push(F([-100, -100, 100, -100, 0, 0]), F([-100, 100, 100, 100, 0, 0]), A([-100, -100, -100, 100, 0, 0]), A([100, -100, 100, 100, 0, 0])); break;
      case 7: { const t = 200 / 3; o.push(A(crect(0, 0, t, t))); for (let s = 0; s < 4; s++) { const a = (s * PI) / 2; o.push(F(xf([-100, -100, -100 + t, -100, -100, -100 + t], { a })), F(xf([-t / 2, -100, t / 2, -100, t / 2, -100 + t / 2, -t / 2, -100 + t / 2], { a }))); } break; }
      case 8: { const c = 30 + k.dn * 20; o.push(F([-100, -100, 0, -100, 0, -c, -c, 0, -100, 0]), F([100, 100, 0, 100, 0, c, c, 0, 100, 0]), A(crect(0, 0, 2 * c * 0.7, 2 * c * 0.7))); break; }
      default: { const g = 2 + Math.floor(k.n / 3) * 2, s = 200 / g; for (let r = 0; r < g; r++) for (let c = 0; c < g; c++) { const x = -100 + c * s, y = -100 + r * s; const t = (r + c) % 2 ? [x, y, x + s, y, x, y + s] : [x + s, y, x + s, y + s, x, y]; o.push(F(t), A((r + c) % 2 ? [x + s, y, x + s, y + s, x, y + s] : [x, y, x + s, y + s, x, y], { o: 0.55 })); } }
    }
    o.push(frame);
    return o;
  },
};

/* ---------- 20. Strip Weave (Kente-inspired generic strip geometry, tile) ---------- */
function stripBlock(type, x, y, w, h, idx, mk, mk2) {
  const o = [];
  switch (type) {
    case 0: for (let b = 0; b < 3; b++) o.push((idx % 2 ? mk2 : mk)(rect(x, y + h * (0.12 + b * 0.3), w, h * 0.16))); break;
    case 1: o.push(mk(rect(x, y, w / 2, h / 2)), mk(rect(x + w / 2, y + h / 2, w / 2, h / 2)), mk2(rect(x + w / 2, y, w / 2, h / 2)), mk2(rect(x, y + h / 2, w / 2, h / 2))); break;
    case 2: o.push(mk([...stairs(x, y + h, x + w, y, 4), x + w, y + h])); break;
    case 3: o.push(idx % 2 ? mk(rect(x, y, w, h)) : mk2(rect(x, y + h * 0.3, w, h * 0.4))); break;
    case 4: o.push((idx % 2 ? mk2 : mk)(diamond(x + w / 2, y + h / 2, w / 2, h / 2))); break;
    case 5: o.push(mk(rect(x + w * 0.15, y, w * 0.12, h)), mk(rect(x + w * 0.73, y, w * 0.12, h)), mk2(crect(x + w / 2, y + h / 2, w * 0.3, h * 0.3))); break;
    case 6: o.push(S([x + w * 0.1, y + h * 0.75, x + w / 2, y + h * 0.3, x + w * 0.9, y + h * 0.75], false, 1.2)); break;
    case 7: o.push(mk([x, y + h, x + w / 2, y, x + w, y + h]), mk2([x, y, x + w / 2, y, x, y + h * 0.5])); break;
    case 8: o.push(mk(rect(x + w * 0.1, y + h * 0.1, w * 0.8, h * 0.8)), mk2(crect(x + w / 2, y + h / 2, w * 0.4, h * 0.4))); break;
  }
  return o;
}
const strip = {
  key: 'strip', name: 'Strip Weave', kind: 'tile', defD: 40, note: 'Kente-inspired strip-cloth geometry, generic and original',
  variants: ['Ladder Strip', 'Checker Strip', 'Step Strip', 'Bar & Block', 'Diamond Strip', 'Twin Stripe Strip', 'Arrow Strip', 'Triangle Strip', 'Window Strip', 'Mixed Weave'],
  gen(i, k) {
    const ns = 4, rowsN = 2 + Math.floor(k.n / 2), sw = 200 / ns, bh = 200 / rowsN, o = [];
    for (let s = 0; s < ns; s++) {
      const x = -100 + s * sw;
      for (let r = 0; r < rowsN; r++) {
        const type = i === 9 ? (s + r) % 9 : i, alt = (s + r) % 2;
        o.push(...stripBlock(type, x + 2, -100 + r * bh, sw - 4, bh, alt, alt ? A : F, alt ? F : A));
      }
      o.push(F(rect(x, -100, 2 + k.dn * 3, 200)));
    }
    return o;
  },
};

/* ---------- 21. Circuit traces (tile, seeded) ---------- */
function traceWalk(r, x, y, steps, st) {
  const p = [x, y]; let dir = Math.floor(r() * 8);
  for (let s = 0; s < steps; s++) {
    dir = (dir + [0, 0, 1, 7][Math.floor(r() * 4)]) % 8; if (dir % 2 && r() < 0.5) dir = (dir + 1) % 8;
    const a = (dir * PI) / 4, len = st * (1 + Math.floor(r() * 3));
    x = Math.max(-92, Math.min(92, x + Math.cos(a) * len)); y = Math.max(-92, Math.min(92, y + Math.sin(a) * len)); p.push(x, y);
  }
  return p;
}
function pad(x, y, r = 5) { return [C(x, y, r, 's', 0.5), C(x, y, r * 0.4, 'f')]; }
const circuit = {
  key: 'circuit', name: 'Circuit Traces', kind: 'tile', defD: 40,
  variants: ['Bus Lines', 'Via Field', 'Chip Pinout', 'Trace Maze', 'Ground Hatch', 'Radial Bus', 'Pad Array', 'Serpentine', 'Diff Pair', 'Edge Connector'],
  gen(i, k) {
    const r = rng(2100 + i * 37 + k.n * 3), o = [], n = 3 + k.n, st = 20, w = 0.6;
    switch (i) {
      case 0: for (let j = 0; j < n; j++) { const y = -80 + (j * 160) / (n - 1 || 1), y2 = y + 30; o.push(S([-100, y, -20 + j * 4, y, 10 + j * 4, Math.min(95, y2), 100, Math.min(95, y2)], false, w)); } break;
      case 1: for (let y = -90; y <= 90; y += 30) for (let x = -90; x <= 90; x += 30) if (r() < 0.55) { o.push(...pad(x, y, 4 + k.dn * 3)); if (r() < 0.5) o.push(S([x, y, x + 15, y + (r() < 0.5 ? 15 : 0)], false, w)); } break;
      case 2: { o.push(S(crect(0, 0, 80, 80), true, 1)); const pins = 3 + Math.floor(k.n / 2); for (let s = 0; s < 4; s++) for (let j = 0; j < pins; j++) { const t = -30 + (j * 60) / (pins - 1); const seg = [t, -40, t, -55, t + (t > 0 ? 15 : -15), -70, t + (t > 0 ? 15 : -15), -100]; o.push(S(xf(seg, { a: (s * PI) / 2 }), false, w)); const [px, py] = xf([t + (t > 0 ? 15 : -15), -70], { a: (s * PI) / 2 }); o.push(...pad(px, py, 3.5)); } o.push(C(-28, -28, 4, 'f')); break; }
      case 3: for (let j = 0; j < n; j++) { const p = traceWalk(r, -90 + r() * 180, -90 + r() * 180, 5, st); o.push(S(p, false, w), ...pad(p[0], p[1], 4), ...pad(p[p.length - 2], p[p.length - 1], 4)); } break;
      case 4: { for (let c = -200; c < 200; c += 8) { const l = clipSeg(c, -100, c + 120, 20); if (l && l[0] >= -100) { const l2 = clipSeg(...l, 100); if (l2 && l2[1] <= 20) o.push(S(l2, false, 0.3)); } } o.push(S(rect(-100, -100, 200, 120), true, 0.6)); for (let j = 0; j < 4; j++) o.push(S([-80 + j * 50, 20, -80 + j * 50, 50, -60 + j * 50, 70, -60 + j * 50, 100], false, w)); break; }
      case 5: { o.push(C(0, 0, 18, 's', 1)); const m = 6 + k.n; for (let j = 0; j < m; j++) { const a = (j * TAU) / m; const p = xf([18, 0, 50, 0, 70, 20, 96, 20], { a }); o.push(S(p, false, w), ...pad(p[6], p[7], 4)); } break; }
      case 6: { const g = 6 + Math.floor(k.n / 2), s = 180 / (g - 1); for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) if (r() > 0.12) o.push(C(-90 + x * s, -90 + y * s, s * (0.18 + k.dn * 0.15), 'f')); break; }
      case 7: { const p = [-100, -80]; const L = 3 + k.n; for (let j = 0; j < L; j++) { const y = -80 + (j * 160) / (L - 1); p.push(j % 2 ? -80 : 80, y); if (j < L - 1) p.push(j % 2 ? -80 : 80, -80 + ((j + 1) * 160) / (L - 1)); } p.push(100, 80); o.push(S(p, false, w)); break; }
      case 8: for (let j = 0; j < Math.min(n, 6); j++) { const y = -75 + j * 30; for (const d of [0, 7]) o.push(S([-100, y + d, -30, y + d, -10, y + d + 20, 100, y + d + 20], false, 0.5)); } break;
      default: { const f = 4 + Math.floor(k.n / 2), wd = 160 / f; for (let j = 0; j < f; j++) { const x = -80 + j * wd + wd / 2; o.push(F(rrect(x, 80, wd * 0.6, 30, 4)), S([x, 65, x, 20, x + (j % 2 ? 20 : -20), 0, x + (j % 2 ? 20 : -20), -100], false, w)); } }
    }
    return o;
  },
};

/* ---------- 22. Circuit Kente (R.A.R.E. hybrid: strip weave + circuitry, tile) ---------- */
const circuitKente = {
  key: 'circuit-kente', name: 'Circuit Kente', kind: 'tile', rare: true, defD: 40,
  variants: ['Trace Ladder', 'Chip Strip', 'Via Checker', 'Bus Steps', 'Serpentine Strips', 'Pad Bars', 'Diff Weave', 'Signal Arrows', 'Node Windows', 'Motherboard Mix'],
  gen(i, k) {
    const ns = 4, rowsN = 2 + Math.floor(k.n / 3), sw = 50, bh = 200 / rowsN, o = [];
    for (let s = 0; s < ns; s++) {
      const x = -100 + s * sw; o.push(F(rect(x, -100, 2.5, 200)));
      for (let r = 0; r < rowsN; r++) {
        const y = -100 + r * bh, cx = x + sw / 2, cy = y + bh / 2, alt = (s + r) % 2, t = i === 9 ? (s * 3 + r) % 9 : i;
        switch (t) {
          case 0: for (let b = 0; b < 3; b++) { const yy = y + bh * (0.2 + b * 0.3); o.push(S([x + 6, yy, x + sw - 6, yy], false, 0.6), C(x + 6, yy, 2.5, 'f'), C(x + sw - 6, yy, 2.5, 'f')); } break;
          case 1: o.push((alt ? A : F)(crect(cx, cy, sw * 0.5, bh * 0.45))); for (let b = 0; b < 3; b++) { const yy = cy - bh * 0.15 + b * bh * 0.15; o.push(S([x + 4, yy, x + sw * 0.25, yy], false, 0.5), S([x + sw * 0.75, yy, x + sw - 4, yy], false, 0.5)); } break;
          case 2: for (let q = 0; q < 2; q++) for (let p = 0; p < 2; p++) { const xx = x + sw * (0.3 + q * 0.4), yy = y + bh * (0.3 + p * 0.4); o.push((q + p + alt) % 2 ? C(xx, yy, 5, 'f') : C(xx, yy, 5, 's', 0.6)); } break;
          case 3: o.push(S([x + 5, y + bh - 5, x + 5, cy, cx, cy, cx, y + 8, x + sw - 5, y + 8], false, 0.7)); break;
          case 4: { const p = [x + 6, y + 6]; for (let q = 0; q < 4; q++) p.push(q % 2 ? x + 6 : x + sw - 6, y + 6 + (q * (bh - 12)) / 3, q % 2 ? x + 6 : x + sw - 6, y + 6 + ((q + 1) * (bh - 12)) / 3); o.push(S(p, false, 0.6)); break; }
          case 5: o.push((alt ? A : F)(rect(x + 4, y + bh * 0.1, sw - 8, bh * 0.25)), ...pad(cx, y + bh * 0.65, 5)); break;
          case 6: for (const d of [-4, 4]) o.push(S([x + 4, y + 6 + d, cx, y + 6 + d, cx, y + bh - 6 + d, x + sw - 4, y + bh - 6 + d], false, 0.5)); break;
          case 7: o.push(S([x + sw * 0.2, cy + 8, cx, cy - 8, x + sw * 0.8, cy + 8], false, 1.1), S([cx, cy - 8, cx, y + 3], false, 0.5)); break;
          default: o.push((alt ? A : F)(rect(x + 7, y + 7, sw - 14, bh - 14)), C(cx, cy, 4, alt ? 'f' : 'a'));
        }
      }
    }
    return o;
  },
};

/* ---------- 23. Restricted Camo (tile, seeded, seam-wrapped) ---------- */
function blob(r, cx, cy, R, lob = 3) {
  const ph = [r() * TAU, r() * TAU, r() * TAU], amp = [0.25 + r() * 0.2, 0.12 + r() * 0.1, 0.06];
  const p = []; const n = 14;
  for (let j = 0; j < n; j++) { const a = (j * TAU) / n; const rr = R * (1 + amp[0] * Math.sin(lob * a + ph[0]) + amp[1] * Math.sin(2 * lob * a + ph[1]) + amp[2] * Math.sin(5 * a + ph[2])); p.push(cx + Math.cos(a) * rr * 1.25, cy + Math.sin(a) * rr * 0.85); }
  return smoothClosed(p, 3);
}
const camo = {
  key: 'camo', name: 'Restricted Camo', kind: 'tile', rare: true, defD: 45,
  variants: ['Woodland Blobs', 'Digital Pixel', 'Tiger Stripe', 'Splinter', 'Dazzle Blocks', 'Blob Spots', 'Brush Drag', 'Desert Fleck', 'Hex Camo', 'Mirrorz Camo'],
  gen(i, k) {
    const r = rng(2300 + i * 101 + k.n * 7), o = [], cnt = 4 + k.n, sz = 18 + k.dn * 30;
    const put = (p, mk, ex) => wrap(p).forEach((q) => o.push(mk(q, ex)));
    switch (i) {
      case 0: for (let j = 0; j < cnt; j++) put(blob(r, -100 + r() * 200, -100 + r() * 200, sz), A); for (let j = 0; j < cnt; j++) put(blob(r, -100 + r() * 200, -100 + r() * 200, sz * 0.8), F); for (let j = 0; j < cnt / 2; j++) put(blob(r, -100 + r() * 200, -100 + r() * 200, sz * 0.5), F, { o: 0.45 }); break;
      case 1: { const g = 20, cs = 10, cen = Array.from({ length: cnt }, () => [r() * g, r() * g, r() < 0.5]); for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) { let best = null, bd = 1e9; for (const c of cen) { const dx = Math.min(Math.abs(x - c[0]), g - Math.abs(x - c[0])), dy = Math.min(Math.abs(y - c[1]), g - Math.abs(y - c[1])); const d = dx * dx + dy * dy + r() * 6; if (d < bd) { bd = d; best = c; } } if (bd < (sz / 6) ** 2) o.push((best[2] ? A : F)(rect(-100 + x * cs, -100 + y * cs, cs + 0.3, cs + 0.3))); } break; }
      case 2: for (let j = 0; j < cnt; j++) { const y = -100 + r() * 200, x = -100 + r() * 200, L = 60 + r() * 80, t = 6 + k.dn * 14; const top = fnLine((u) => y - t * Math.sin(((u - x) / L) * PI) + 6 * Math.sin(u / 9), x, x + L, 16); const bot = fnLine((u) => y + t * 0.3 * Math.sin(((u - x) / L) * PI) + 6 * Math.sin(u / 9), x, x + L, 16); put([...top, ...reverse(bot)], j % 2 ? A : F); } break;
      case 3: for (let j = 0; j < cnt + 2; j++) { const cx = -100 + r() * 200, cy = -100 + r() * 200, a = -0.5 + r() * 0.3; const p = []; const nv = 5 + Math.floor(r() * 3); for (let v = 0; v < nv; v++) { const ang = (v * TAU) / nv + r() * 0.5; const rr = sz * (0.5 + r()); p.push(Math.cos(ang) * rr * 1.8, Math.sin(ang) * rr * 0.5); } put(xf(p, { a, dx: cx, dy: cy }), j % 2 ? A : F); } break;
      case 4: { const q = [[-100, -100], [0, -100], [-100, 0], [0, 0]]; q.forEach(([x0, y0], j) => { const a = [0.3, -0.8, 1.2, -0.2][j], wd = 8 + k.dn * 12; for (let s = -8; s < 8; s += 2) { const band = xf(rect(-150, s * wd, 300, wd), { a, dx: x0 + 50, dy: y0 + 50 }); const c = clipPoly(band, x0, y0, x0 + 100, y0 + 100); if (c) o.push((j % 2 ? A : F)(c)); } }); break; }
      case 5: for (let j = 0; j < cnt * 2; j++) put(circ(-100 + r() * 200, -100 + r() * 200, sz * (0.3 + r() * 0.4), 18), j % 3 ? F : A); break;
      case 6: for (let j = 0; j < cnt; j++) { const y = -100 + r() * 200, x = -100 + r() * 200; const p = fnLine((u) => y + 10 * Math.sin(u / 14 + j), x, x + 70 + r() * 60, 20); wrap(p).forEach((q) => o.push((j % 2 ? SA : S)(q, false, 3 + k.dn * 3))); } break;
      case 7: for (let j = 0; j < cnt; j++) { const cx = -100 + r() * 200, cy = -100 + r() * 200; for (let d = 0; d < 9; d++) put(circ(cx + (r() - 0.5) * sz * 2, cy + (r() - 0.5) * sz * 2, 1.5 + r() * 3, 8), d % 2 ? A : F); } break;
      case 8: { const c = 5, W = 40, H = 200 / 6, a = W / Math.sqrt(3), b = H / 1.5; for (let rr = 0; rr < 6; rr++) for (let q = 0; q < c; q++) { const v = r(); if (v < 0.35) continue; const cx = -100 + (q + (rr % 2) * 0.5) * W, cy = -100 + rr * H; const p = []; for (let s = 0; s < 6; s++) { const ang = rad(-90 + 60 * s); p.push(cx + Math.cos(ang) * a, cy + Math.sin(ang) * b); } put(p, v < 0.7 ? F : A); } break; }
      default: for (let j = 0; j < cnt; j++) { const p = blob(r, -100 + r() * 100, -100 + r() * 200, sz); const mk = j % 2 ? A : F; put(p, mk); put(xf(p, { sx: -1 }), mk); }
    }
    return o;
  },
};

/* ---------- 24. Mirrorz Grid (tile, R.A.R.E.) ---------- */
const mirrorz = {
  key: 'mirrorz', name: 'Mirrorz Grid', kind: 'tile', rare: true, defD: 40,
  variants: ['Beveled Mirror', 'Kaleido Shard', 'Infinity Mirror', 'Broken Mirror', 'Mirror Diamond', 'Reflection Bars', 'Mirror Mosaic', 'Twin Grid', 'Mirror Ball', 'Mirror Hall'],
  gen(i, k) {
    const o = [];
    switch (i) {
      case 0: { const b = 12 + k.dn * 20; o.push(S(rect(-96, -96, 192, 192), true, 0.6), S(rect(-96 + b, -96 + b, 192 - 2 * b, 192 - 2 * b), true), S([-96, -96, -96 + b, -96 + b]), S([96, -96, 96 - b, -96 + b]), S([96, 96, 96 - b, 96 - b]), S([-96, 96, -96 + b, 96 - b]), SA([-60, 20, 10, -50], false, 1.4), SA([-40, 40, 30, -30], false, 0.6)); break; }
      case 1: { const pts = [[-100, -100], [0, -100], [100, -100], [100, 0], [100, 100], [0, 100], [-100, 100], [-100, 0]]; for (let j = 0; j < 8; j++) { const [a, b] = pts[j], [c, d] = pts[(j + 1) % 8]; o.push((j % 2 ? A : F)([0, 0, a, b, c, d], { o: j % 4 < 2 ? 1 : 0.55 })); } break; }
      case 2: { const m = k.n + 2; for (let j = 0; j < m; j++) { const s = 96 * Math.pow(0.78, j); o.push(S(crect(0, 0, 2 * s, 2 * s), true, 1 - j * 0.06)); } break; }
      case 3: { const r = rng(2400 + k.n), ix = -20 + r() * 40, iy = -20 + r() * 40, rays = 7 + k.n, ends = []; for (let j = 0; j < rays; j++) { const a = (j * TAU) / rays + r() * 0.4; let x = ix, y = iy; const p = [x, y]; for (let s = 0; s < 4; s++) { const L = 18 + r() * 22; x += Math.cos(a + (r() - 0.5) * 0.5) * L; y += Math.sin(a + (r() - 0.5) * 0.5) * L; p.push(x, y); } const c = []; for (let q = 0; q < p.length; q += 2) c.push(Math.max(-100, Math.min(100, p[q])), Math.max(-100, Math.min(100, p[q + 1]))); o.push(S(c, false, 0.6)); ends.push(c.slice(4, 6)); } for (let j = 0; j < ends.length; j++) { const [a, b] = ends[j], [c, d] = ends[(j + 1) % ends.length]; o.push(S([a, b, c, d], false, 0.4)); } o.push(S(rect(-100, -100, 200, 200), true, 0.5)); break; }
      case 4: o.push(F(diamond(0, 0, 96, 96)), A([-50, -10, -10, -50, 0, -40, -40, 0], { o: 0.8 })); break;
      case 5: { const n = 4 + k.n; let x = -100; for (let j = 0; j < n; j++) { const w = (200 / n) * (0.4 + 0.6 * Math.abs(Math.cos((j / (n - 1)) * PI))); o.push((j % 2 ? A : F)(rect(-100 + (j * 200) / n, -100, w * 0.8, 200))); x += w; } break; }
      case 6: { const g = 6 + Math.floor(k.n / 2), s = 200 / g, r = rng(2460 + k.n); for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) { const v = r(); o.push((v < 0.2 ? A : F)(crect(-100 + (x + 0.5) * s, -100 + (y + 0.5) * s, s * 0.86, s * 0.86), { o: v < 0.2 ? 1 : 0.35 + v * 0.5 })); } break; }
      case 7: { const m = 2 + Math.floor(k.n / 2), st = 200 / m; for (let j = 0; j < m; j++) { const p = -100 + j * st; o.push(S([p, -100, p, 100]), S([-100, p, 100, p]), SA([p + st / 2, -100, p + st / 2, 100], false, 0.4), SA([-100, p + st / 2, 100, p + st / 2], false, 0.4)); } break; }
      case 8: { o.push(C(0, 0, 90, 's')); for (let j = -3; j <= 3; j++) { const y = j * 22; const w = Math.sqrt(Math.max(0, 8100 - y * y)); o.push(S([-w, y, w, y], false, 0.4)); const rx = (j / 4) * 90; o.push(S(param((t) => [rx * Math.cos(t), 90 * Math.sin(t)], -PI / 2, PI / 2, 24), false, 0.4)); } o.push(A(circ(-35, -40, 14, 14, 9), { o: 0.9 })); break; }
      default: { for (let j = 1; j <= 3 + k.n; j++) { const s = 100 * (j / (3 + k.n)); o.push(S(crect(0, 0, 2 * s, 2 * s * 0.75), true, 0.5)); } o.push(S([-100, -75, 100, 75], false, 0.4), S([100, -75, -100, 75], false, 0.4)); }
    }
    return o;
  },
};

/* ---------- 25. Renaissance Cipher (invented glyphs, seeded) ---------- */
const EDGES = (() => { const e = []; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const X = x + dx, Y = y + dy; if (X < 3 && Y >= 0 && Y < 3) e.push([x, y, X, Y]); } return e; })();
function glyph(seed, s = 30, cx = 0, cy = 0) {
  const r = rng(seed), o = [], P = (v) => (v - 1) * s, n = 3 + Math.floor(r() * 3);
  const used = new Set();
  for (let j = 0; j < n; j++) { let e; do { e = EDGES[Math.floor(r() * EDGES.length)]; } while (used.has(e) && used.size < EDGES.length); used.add(e); o.push(S([cx + P(e[0]), cy + P(e[1]), cx + P(e[2]), cy + P(e[3])])); }
  if (r() < 0.5) o.push(C(cx + P(Math.floor(r() * 3)), cy + P(Math.floor(r() * 3)), s * 0.14, 'f'));
  if (r() < 0.4) { const a = Math.floor(r() * 4) * (PI / 2); o.push(S(arc(cx, cy, s * 0.55, a, a + PI, 12))); }
  if (r() < 0.2) o.push(C(cx, cy, s * 0.3, 's'));
  return o;
}
const cipher = {
  key: 'cipher', name: 'Renaissance Cipher', kind: 'single', rare: true, defD: 40, note: 'Invented glyph alphabet',
  variants: ['Sigil', 'Cipher Row', 'Cipher Column', 'Cipher Wheel', 'Cipher Grid', 'Ligature Band', 'Seal', 'Codex Page', 'Astrolabe', 'Mirror Cipher'],
  gen(i, k) {
    const b = 2500 + k.n * 131, o = [];
    switch (i) {
      case 0: return glyph(b, 70).map((q) => ({ ...q, w: 1.2 }));
      case 1: for (let j = 0; j < 5; j++) o.push(...glyph(b + j, 14, -80 + j * 40, 0)); return o;
      case 2: for (let j = 0; j < 5; j++) o.push(...glyph(b + j * 3, 14, 0, -80 + j * 40)); return o;
      case 3: o.push(C(0, 0, 100, 's', 0.6), C(0, 0, 68, 's', 0.6), ...glyph(b, 26)); for (let j = 0; j < 8; j++) { const a = (j * TAU) / 8; o.push(...xfPrims(glyph(b + 10 + j, 9), { a: a + PI / 2, dx: Math.cos(a) * 84, dy: Math.sin(a) * 84 })); } return o;
      case 4: for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) o.push(...glyph(b + y * 3 + x, 20, -66 + x * 66, -66 + y * 66)); return o;
      case 5: for (let j = 0; j < 6; j++) o.push(...glyph(b + j * 7, 13, -84 + j * 33.6, 0)); o.push(S([-100, 18, 100, 18], false, 0.8), S([-100, -22, 100, -22], false, 0.4)); return o;
      case 6: o.push(C(0, 0, 100, 's', 1.2), C(0, 0, 86, 's', 0.5), ...glyph(b, 45)); for (let j = 0; j < 12; j++) { const a = (j * TAU) / 12; o.push(C(Math.cos(a) * 93, Math.sin(a) * 93, 2.5, 'f')); } return o;
      case 7: o.push(S(rect(-90, -100, 180, 200), true, 0.6)); for (let y = 0; y < 4; y++) { o.push(S([-80, -60 + y * 45 + 18, 80, -60 + y * 45 + 18], false, 0.3)); for (let x = 0; x < 4; x++) o.push(...glyph(b + y * 4 + x, 10, -60 + x * 40, -62 + y * 45)); } return o;
      case 8: o.push(C(0, 0, 100, 's'), C(0, 0, 80, 's', 0.5), S([-100, 0, 100, 0], false, 0.3), S([0, -100, 0, 100], false, 0.3)); for (let j = 0; j < 24; j++) { const a = (j * TAU) / 24, L = j % 6 ? 6 : 14; o.push(S([Math.cos(a) * 100, Math.sin(a) * 100, Math.cos(a) * (100 - L), Math.sin(a) * (100 - L)], false, 0.5)); } for (let j = 0; j < 4; j++) { const a = (j * PI) / 2 + PI / 4; o.push(...glyph(b + j, 10, Math.cos(a) * 55, Math.sin(a) * 55)); } o.push(...glyph(b + 9, 16)); return o;
      default: for (let j = 0; j < 3; j++) { const g = glyph(b + j * 5, 22, -24, -66 + j * 66); o.push(...g, ...xfPrims(g, { sx: -1 })); } return o;
    }
  },
};

/* ---------- 26. Aerospace Patch Field (single, R.A.R.E.) ---------- */
const aero = {
  key: 'aero', name: 'Aerospace Patch Field', kind: 'single', rare: true, defD: 40,
  variants: ['Mission Roundel', 'Shield Patch', 'Wing Badge', 'Orbit Patch', 'Rocket', 'Ringed Planet', 'Mission Tab', 'Constellation', 'Delta Badge', 'Vector Compass'],
  gen(i, k) {
    const o = [];
    switch (i) {
      case 0: o.push(C(0, 0, 100, 's', 1.4), C(0, 0, 82, 's', 0.6), F(star(0, 0, 44, 18, 5))); for (let j = 0; j < 6 + k.n; j++) { const a = (j * TAU) / (6 + k.n); o.push(C(Math.cos(a) * 91, Math.sin(a) * 91, 2.5, 'f')); } return o;
      case 1: { const sh = [-80, -95, 80, -95, 80, 10, ...quad(80, 10, 75, 70, 0, 100, 12, true), ...quad(0, 100, -75, 70, -80, 10, 12, true)]; o.push(S(sh, true, 1.4), F([-50, 10, 0, -30, 50, 10, 50, 35, 0, -5, -50, 35])); for (let j = -1; j <= 1; j++) o.push(A(star(j * 34, -62, 12, 5, 5))); return o; }
      case 2: { o.push(C(0, 0, 26, 's', 1.2), F(star(0, 0, 14, 6, 5))); for (const sg of [1, -1]) for (let j = 0; j < 5; j++) { const y = -14 + j * 8, L = 74 - j * 12; o.push(S(quad(sg * 28, y, sg * (28 + L * 0.5), y - 12 + j * 2, sg * (28 + L), y - 4 + j * 4, 10), false, 0.9)); } return o; }
      case 3: o.push(F(circ(0, 0, 32, 28)), S(xf(circ(0, 0, 92, 40, 32), { a: -0.35 }), true, 0.8), F(xf(crect(0, 0, 14, 8), { a: -0.35, dx: 86, dy: -30 })), S(xf([-12, 0, 12, 0], { a: -0.35, dx: 86, dy: -30 }), false, 0.5)); return o;
      case 4: { const body = [0, -100, ...quad(0, -100, 30, -70, 28, -20, 10, true), 28, 50, -28, 50, -28, -20, ...quad(-28, -20, -30, -70, 0, -100, 10, true)]; o.push(S(body, true, 1.2), C(0, -40, 11, 's'), F([28, 10, 55, 55, 55, 70, 28, 50]), F([-28, 10, -55, 55, -55, 70, -28, 50]), A([-18, 52, 0, 100, 18, 52])); return o; }
      case 5: { const ringBack = xf(arc(0, 0, 98, PI, TAU, 24, 24), { a: -0.25 }), ringFront = xf(arc(0, 0, 98, 0, PI, 24, 24), { a: -0.25 }); o.push(S(ringBack, false, 0.7), F(circ(0, 0, 46, 32)), A(xf(rect(-46, -6, 92, 10), {}), { o: 0.5 }), S(ringFront, false, 1.2)); return o; }
      case 6: o.push(S(rrect(0, 0, 200, 72, 34), true, 1.3)); for (let j = 0; j < 3; j++) o.push(F([-40 + j * 28, -36, -24 + j * 28, -36, -54 + j * 28, 36, -70 + j * 28, 36])); o.push(A(star(56, 0, 20, 8, 5))); return o;
      case 7: { const r = rng(2600 + k.n), pts = Array.from({ length: 7 }, () => [-75 + r() * 150, -75 + r() * 150]); o.push(C(0, 0, 100, 's', 0.6)); for (let j = 0; j < pts.length - 1; j++) o.push(S([...pts[j], ...pts[j + 1]], false, 0.5)); pts.forEach(([x, y], j) => o.push(F(star(x, y, 8 + (j % 3) * 3, 3, 4)))); return o; }
      case 8: o.push(S([0, -100, 95, 70, -95, 70], true, 1.4), SA(quad(-70, 40, 0, -40, 70, 20, 20), false, 1.6), F(star(0, 20, 16, 7, 5))); return o;
      default: o.push(C(0, 0, 100, 's'), C(0, 0, 14, 'f')); for (let j = 0; j < 36; j++) { const a = (j * TAU) / 36, L = j % 9 ? 6 : 16; o.push(S([Math.cos(a) * 100, Math.sin(a) * 100, Math.cos(a) * (100 - L), Math.sin(a) * (100 - L)], false, 0.5)); } o.push(F([0, -80, 12, 0, 0, 0, -12, 0]), A([0, 80, 12, 0, 0, 0, -12, 0])); return o;
    }
  },
};

/* ---------- 27. Petal Geometry (single) ---------- */
function petal(len, wid, a, r0 = 0) {
  return xf([...quad(r0, 0, r0 + len * 0.5, -wid, r0 + len, 0, 10), ...quad(r0 + len, 0, r0 + len * 0.5, wid, r0, 0, 10, true)], { a });
}
const petals = {
  key: 'petal', name: 'Petal Geometry', kind: 'single', defD: 40,
  variants: ['Petal Rosette', 'Daisy', 'Geometric Tulip', 'Leaf Sprig', 'Lotus Tiers', 'Wave Fan', 'Clover', 'Vine Scroll', 'Bud', 'Petal Ring'],
  gen(i, k) {
    const pn = 4 + k.n, wd = 14 + k.dn * 26, o = [];
    switch (i) {
      case 0: for (let j = 0; j < pn; j++) o.push(S(petal(95, wd, (j * TAU) / pn), true)); o.push(C(0, 0, 12, 'f')); return o;
      case 1: for (let j = 0; j < pn * 2; j++) o.push(F(petal(92, wd * 0.45, (j * TAU) / (pn * 2), 14))); o.push(C(0, 0, 20, 'a')); return o;
      case 2: o.push(F([-40, -50, -20, -20, 0, -60, 20, -20, 40, -50, 40, -10, ...quad(40, -10, 30, 20, 0, 25, 8, true), ...quad(0, 25, -30, 20, -40, -10, 8, true)]), S([0, 25, 0, 100], false, 1), A(petal(60, 14, -PI / 4 - PI / 2, 0).map((v, j) => v + (j % 2 ? 90 : 0))), A(petal(60, 14, PI / 4 - PI / 2 + PI, 0).map((v, j) => v + (j % 2 ? 80 : 0)))); return o;
      case 3: { o.push(S(quad(0, 100, 20, 0, 0, -100, 30))); for (let j = 0; j < 6; j++) { const y = 70 - j * 30, sg = j % 2 ? 1 : -1; o.push(F(petal(40 - j * 3, wd * 0.5, sg > 0 ? -0.6 : PI + 0.6).map((v, q) => v + (q % 2 ? y : 8)))); } return o; }
      case 4: for (let t = 0; t < 2; t++) { const n = 5 + t * 2; for (let j = 0; j < n; j++) { const a = -PI + (PI * (j + 0.5)) / n; o.push((t ? A : F)(petal(100 - t * 35, wd * (1 - t * 0.3), a).map((v, q) => v + (q % 2 ? 60 : 0)))); } } return o;
      case 5: for (let j = 0; j < 4 + Math.floor(k.n / 2); j++) o.push(S(arc(0, 80, 100 - j * (90 / (4 + Math.floor(k.n / 2))), PI, TAU, 30))); return o;
      case 6: for (let j = 0; j < 4; j++) { const a = (j * PI) / 2 - PI / 4; o.push(F(circ(Math.cos(a) * 38, Math.sin(a) * 38, 34, 24))); } o.push(S(quad(0, 0, 30, 60, 10, 100, 10), false, 1.2)); return o;
      case 7: { const f = 2 + Math.floor(k.n / 3); o.push(S(fnLine((x) => 30 * Math.sin(((x + 100) / 200) * f * TAU), -100, 100, 80))); for (let j = 0; j < f * 2; j++) { const x = -100 + ((j + 0.25) * 200) / (f * 2), y = 30 * Math.sin(((x + 100) / 200) * f * TAU); o.push(F(petal(34, wd * 0.4, j % 2 ? PI / 2 + 0.4 : -PI / 2 - 0.4).map((v, q) => v + (q % 2 ? y : x)))); } return o; }
      case 8: o.push(F([0, -100, ...quad(0, -100, 60, 0, 0, 40, 14, true), ...quad(0, 40, -60, 0, 0, -100, 14, true)]), A([0, 40, -40, 70, -10, 46, 0, 60, 10, 46, 40, 70]), S([0, 60, 0, 100], false, 1)); return o;
      default: for (let j = 0; j < pn; j++) o.push(F(petal(40, wd * 0.5, (j * TAU) / pn, 58))); o.push(C(0, 0, 50, 's', 0.6)); return o;
    }
  },
};

/* ---------- 28. Op-Art & Bargello (tile) ---------- */
const opart = {
  key: 'opart', name: 'Op-Art & Bargello', kind: 'tile', defD: 40,
  variants: ['Flame Stitch', 'Bulge Checker', 'Stepped Bars', 'Ray Burst', 'Warp Lines', 'Turning Squares', 'Checker Twist', 'Dot Warp', 'Wave Stripes', 'Ziggurat'],
  gen(i, k) {
    const o = [], n = 4 + k.n;
    switch (i) {
      case 0: { const h = 200 / n, Am = 20 + k.dn * 40; const z = (y) => { const p = []; for (let j = 0; j <= 8; j++) p.push(-100 + j * 25, y + (j % 2 ? -Am / 2 : Am / 2)); return p; }; for (let j = 0; j < n; j++) { const y = -100 + j * h; o.push((j % 2 ? A : F)([...z(y), ...reverse(z(y + h))], { o: j % 3 === 2 ? 0.55 : 1 })); } return o; }
      case 1: { const w = (u) => 100 * Math.sign(u) * Math.pow(Math.abs(u) / 100, 0.55 + k.dn * 0.4); const g = n, s = 200 / g; for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) if ((x + y) % 2) { const x0 = -100 + x * s, y0 = -100 + y * s; o.push(F([w(x0), w(y0), w(x0 + s), w(y0), w(x0 + s), w(y0 + s), w(x0), w(y0 + s)])); } return o; }
      case 2: for (let j = 0; j < n * 2; j++) { const x = -100 + (j * 200) / (n * 2), wd = (200 / (n * 2)) * (0.2 + 0.7 * Math.abs(Math.sin((j / (n * 2)) * PI))); o.push(F(rect(x, -100, wd, 200))); } return o;
      case 3: { const m = n * 2; for (let j = 0; j < m; j += 2) { const a0 = (j * TAU) / m, a1 = ((j + 1) * TAU) / m; const c = clipPoly([0, 0, Math.cos(a0) * 300, Math.sin(a0) * 300, Math.cos(a1) * 300, Math.sin(a1) * 300]); if (c) o.push(F(c)); } return o; }
      case 4: for (let j = 0; j <= n * 2; j++) { const y0 = -100 + (j * 200) / (n * 2); o.push(S(fnLine((x) => y0 + (1 - (y0 / 100) ** 2) * 18 * Math.cos((x / 100) * PI / 2) * Math.sign(y0 || 1), -100, 100, 40), false, 0.7)); } return o;
      case 5: for (let j = 0; j < n; j++) { const s = 96 * (1 - j / n); o.push(S(xf(crect(0, 0, 2 * s, 2 * s), { a: rad(j * (4 + k.dn * 12)) }), true, 0.7)); } return o;
      case 6: { const g = 6, s = 200 / g; for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) { const cx = -100 + (x + 0.5) * s, cy = -100 + (y + 0.5) * s, d = Math.hypot(cx, cy) / 141; o.push(((x + y) % 2 ? A : F)(xf(crect(0, 0, s * 0.8, s * 0.8), { a: d * PI * (0.2 + k.dn * 0.6), dx: cx, dy: cy }))); } return o; }
      case 7: { const g = n + 2, s = 200 / g; for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) { const cx = -100 + (x + 0.5) * s, cy = -100 + (y + 0.5) * s, d = Math.hypot(cx, cy); o.push(C(cx, cy, s * 0.45 * (0.25 + 0.75 * Math.abs(Math.cos(d / 30))), 'f')); } return o; }
      case 8: { const h = 200 / n; for (let j = 0; j < n; j += 2) { const top = fnLine((x) => -100 + j * h + 10 * Math.sin(x / 18), -100, 100, 40), bot = fnLine((x) => -100 + (j + 1) * h + 10 * Math.sin(x / 18), -100, 100, 40); o.push(F([...top, ...reverse(bot)])); } return o; }
      default: for (let j = 0; j < n; j++) { const s = 100 * (1 - j / n); o.push((j % 2 ? A : F)(crect(0, 0, 2 * s, 2 * s))); } return o;
    }
  },
};

/* ---------- 29. Truchet Tiles (tile, seeded) ---------- */
const truchet = {
  key: 'truchet', name: 'Truchet Tiles', kind: 'tile', defD: 40,
  variants: ['Quarter Arcs', 'Diagonal Maze', 'Half Squares', 'Double Arcs', 'Corner Wedge', 'Arcs & Dots', 'Bar Maze', 'Circle Cross', 'Inset Weave', 'Bicolor Triangles'],
  gen(i, k) {
    const m = 2 + Math.floor(k.n / 2), s = 200 / m, r = rng(2900 + i * 13 + m), o = [];
    for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) {
      const x0 = -100 + x * s, y0 = -100 + y * s, f = r() < 0.5, h = s / 2;
      const A1 = f ? [x0, y0, 0] : [x0 + s, y0, PI / 2], A2 = f ? [x0 + s, y0 + s, PI] : [x0, y0 + s, -PI / 2];
      const qa = (c, rr) => arc(c[0], c[1], rr, c[2], c[2] + PI / 2, 10);
      switch (i) {
        case 0: o.push(S(qa(A1, h)), S(qa(A2, h))); break;
        case 1: o.push(S(f ? [x0, y0, x0 + s, y0 + s] : [x0 + s, y0, x0, y0 + s])); break;
        case 2: o.push(F(f ? [x0, y0, x0 + s, y0, x0, y0 + s] : [x0 + s, y0, x0 + s, y0 + s, x0, y0 + s])); break;
        case 3: o.push(S(qa(A1, s / 3)), S(qa(A1, (2 * s) / 3)), S(qa(A2, s / 3)), S(qa(A2, (2 * s) / 3))); break;
        case 4: o.push(F([A1[0], A1[1], ...qa(A1, s * (0.5 + k.dn * 0.5))])); break;
        case 5: o.push(S(qa(A1, h)), S(qa(A2, h)), C(x0 + (f ? s : 0), y0, s * 0.12, 'f'), C(x0 + (f ? 0 : s), y0 + s, s * 0.12, 'f')); break;
        case 6: o.push(F(f ? crect(x0 + h, y0 + h, s, s * 0.2) : crect(x0 + h, y0 + h, s * 0.2, s))); break;
        case 7: o.push(S(qa(A1, h), false, 0.7), S(qa(A2, h), false, 0.7), S(f ? [x0 + h, y0 + h - 5, x0 + h, y0 + h + 5] : [x0 + h - 5, y0 + h, x0 + h + 5, y0 + h], false, 0.6)); break;
        case 8: o.push(S(crect(x0 + h, y0 + h, s * 0.5, s * 0.5), true, 0.6), S(f ? [x0 + s * 0.25, y0 + s * 0.25, x0 + s * 0.75, y0 + s * 0.75] : [x0 + s * 0.75, y0 + s * 0.25, x0 + s * 0.25, y0 + s * 0.75], false, 0.6)); break;
        default: { const t1 = f ? [x0, y0, x0 + s, y0, x0, y0 + s] : [x0 + s, y0, x0 + s, y0 + s, x0, y0 + s], t2 = f ? [x0 + s, y0, x0 + s, y0 + s, x0, y0 + s] : [x0, y0, x0 + s, y0, x0, y0 + s]; o.push(F(t1), A(t2)); }
      }
    }
    return o;
  },
};

/* ---------- 30. Deco Rays (single) ---------- */
const deco = {
  key: 'deco', name: 'Deco Rays & Fans', kind: 'single', defD: 40,
  variants: ['Sunburst', 'Deco Fan', 'Rays & Rings', 'Stepped Fan', 'Radiant Wedges', 'Sunrise', 'Deco Arch', 'Spotlight Beams', 'Fan Field', 'Starburst Lines'],
  gen(i, k) {
    const m = 12 + k.n * 4, o = [];
    switch (i) {
      case 0: for (let j = 0; j < m; j++) { const a = (j * TAU) / m, r1 = j % 2 ? 70 : 100; o.push(S([Math.cos(a) * 20, Math.sin(a) * 20, Math.cos(a) * r1, Math.sin(a) * r1])); } return o;
      case 1: for (let j = 1; j <= 4; j++) o.push(S(arc(0, 60, j * 35, PI, TAU, 30))); for (let j = 0; j <= 8; j++) { const a = PI + (j * PI) / 8; o.push(S([0, 60, Math.cos(a) * 140, 60 + Math.sin(a) * 140], false, 0.5)); } return o;
      case 2: for (let j = 0; j < m; j++) { const a = (j * TAU) / m; o.push(S([Math.cos(a) * 30, Math.sin(a) * 30, Math.cos(a) * 100, Math.sin(a) * 100], false, 0.6)); } o.push(C(0, 0, 30, 's'), C(0, 0, 60, 's', 0.6), C(0, 0, 100, 's')); return o;
      case 3: for (let t = 0; t < 4; t++) { const r = 100 - t * 22, steps = 6 + t; const p = []; for (let j = 0; j <= steps; j++) { const a0 = PI + (j * PI) / steps; p.push(Math.cos(a0) * r, 60 + Math.sin(a0) * r); } o.push((t % 2 ? A : F)([...p, 0, 60])); } return o;
      case 4: for (let j = 0; j < m; j += 2) { const a0 = (j * TAU) / m, a1 = ((j + 1) * TAU) / m; o.push(F([0, 0, ...arc(0, 0, 100, a0, a1, 4)])); } return o;
      case 5: o.push(F([...arc(0, 60, 45, PI, TAU, 24)])); for (let j = 0; j <= 10; j++) { const a = PI + (j * PI) / 10; o.push(S([Math.cos(a) * 55, 60 + Math.sin(a) * 55, Math.cos(a) * 140, 60 + Math.sin(a) * 140], false, 0.8)); } o.push(S([-100, 62, 100, 62])); return o;
      case 6: for (let j = 0; j < 4; j++) { const w = 90 - j * 20; o.push(S([-w, 100, -w, -10 + j * 15, ...arc(0, -10 + j * 15, w, PI, TAU, 24).slice(2), w, 100])); } return o;
      case 7: for (let j = 0; j < 5; j++) { const x = -80 + j * 40; o.push((j % 2 ? A : F)([x - 4, 100, x + 4, 100, x * 1.6 + 22, -100, x * 1.6 - 22, -100], { o: 0.65 })); } return o;
      case 8: for (const [cx, cy] of [[-50, -10], [50, -10], [0, 90], [-100, 90], [100, 90]]) for (let j = 1; j <= 3; j++) o.push(S(arc(cx, cy, j * 16, PI, TAU, 18), false, 0.7)); return o;
      default: { const r = rng(3000 + k.n); for (let j = 0; j < m * 2; j++) { const a = (j * TAU) / (m * 2), L = 40 + r() * 60; o.push(S([Math.cos(a) * 12, Math.sin(a) * 12, Math.cos(a) * L, Math.sin(a) * L], false, 0.5)); } return o; }
    }
  },
};

export const FAMILIES_B = [rings, moire, halftone, quilt, strip, circuit, circuitKente, camo, mirrorz, cipher, aero, petals, opart, truchet, deco];
