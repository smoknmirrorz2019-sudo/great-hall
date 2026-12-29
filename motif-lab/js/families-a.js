/* Motif families 1-15. Each gen(i, k) returns primitives for variant i.
   k = { d: detail 10..80, dn: 0..1, n: density 1..9, c: curvature -1..1 } */
import {
  TAU, PI, rad, rng, S, SA, F, A, C, quad, arc, circ, rect, crect, rrect, ngon, star, diamond,
  fnLine, param, xf, xfPrims, reverse, smoothClosed, clipSeg, clipSegCircle, stairs,
} from './geo.js';

/* ---------- 1. Chevron (original geometry kept as "Classic V") ---------- */
function vArms(apex, c, s = 100, oy = 0) {
  const h = rad(apex), tx = Math.sin(h) * s, ty = -Math.cos(h) * s, b = c * s * 0.55;
  return [...quad(-tx, ty + oy, -b, -s * 0.5 + oy, 0, oy, 12), ...quad(0, oy, b, -s * 0.5 + oy, tx, ty + oy, 12, true)];
}
const chevron = {
  key: 'chevron', name: 'Chevron', kind: 'single', ownCurve: true, defD: 42,
  variants: ['Classic V', 'Double V', 'Triple V', 'Nested V', 'Broad Band', 'Split V', 'Stepped V', 'Rounded V', 'Hooked V', 'Echo V'],
  gen(i, k) {
    const ap = k.d, c = k.c, h = rad(ap), tx = Math.sin(h) * 100, ty = -Math.cos(h) * 100;
    switch (i) {
      case 0: return [S(vArms(ap, c))];
      case 1: return [S(vArms(ap, c, 80, -28)), S(vArms(ap, c, 80, 28))];
      case 2: return [-45, 0, 45].map((o) => S(vArms(ap, c, 66, o)));
      case 3: { const m = 2 + Math.min(4, Math.floor(k.n / 2)); return Array.from({ length: m }, (_, j) => S(vArms(ap, c, 100 - j * 10, -j * (70 / m)))); }
      case 4: return [F([...vArms(ap, c, 100, 0), ...reverse(vArms(ap, c, 100, -36))])];
      case 5: { const v = vArms(ap, c); const half = Math.floor(v.length / 4) * 2; return [S(v.slice(0, half - 6)), S(v.slice(half + 6))]; }
      case 6: { const m = k.n + 2; const L = stairs(-tx, ty, 0, 0, m); return [S([...L, ...xf(reverse(L), { sx: -1 }).slice(2)])]; }
      case 7: return [S(quad(-tx, ty, c * 60, Math.abs(ty) * 0.9, tx, ty, 28))];
      case 8: return [S(vArms(ap, c)), S(arc(-tx + 14, ty, 14, PI, PI + 1.6 * PI, 18)), S(arc(tx - 14, ty, 14, 0, -1.6 * PI, 18))];
      default: return [S(vArms(ap, c), false, 1, { dash: [18, 12] })];
    }
  },
};

/* ---------- 2. Arrow (Classic = original geometry) ---------- */
function headAt(x, y, ang, spread, len) {
  return xf([-spread, 0, spread, 0, 0, -len], { a: ang, dx: x, dy: y });
}
function classicArrow(k, opts = {}) {
  const s = 100, tail = s * 0.5, base = -s * 0.5, b = k.c * s * 0.4, hl = s * 0.38 * (opts.hl || 1);
  const spread = Math.tan(rad(k.d)) * hl * (opts.sp || 1), tilt = -Math.atan2(b, Math.abs(base));
  const shaft = quad(0, tail, b, 0, 0, base, 16);
  const head = xf([-spread, base, spread, base, 0, base - hl], { a: tilt });
  return { shaft, head, tail, base, b, hl, spread, tilt };
}
const arrow = {
  key: 'arrow', name: 'Arrow', kind: 'single', ownCurve: true, defD: 26,
  variants: ['Classic Arrow', 'Fletched', 'Double-Headed', 'Open Head', 'Twin Shaft', 'Broadhead', 'Lightning Shaft', 'Ringed Tail', 'Tri-Fan', 'Curved Flight'],
  gen(i, k) {
    const a = classicArrow(k);
    const H = (p) => ({ p, z: true, m: 's', wmax: 6 });
    const base = [S(a.shaft), H(a.head)];
    switch (i) {
      case 0: return base;
      case 1: { const f = []; for (let j = 0; j < 3; j++) { const y = a.tail - j * 12; f.push(S([-14, y + 12, 0, y, 14, y + 12], false, 0.5)); } return [...base, ...f]; }
      case 2: return [...base, H(xf(a.head, { a: PI }))];
      case 3: { const h = a.head; return [S(a.shaft), S([h[0], h[1], h[4], h[5], h[2], h[3]])]; }
      case 4: return [...xfPrims(base, { dx: -20, sx: 0.9, sy: 0.9 }), ...xfPrims(base, { dx: 20, sx: 0.9, sy: 0.9 })];
      case 5: { const b2 = classicArrow(k, { hl: 1.3, sp: 1.6 }); return [S(b2.shaft), F(b2.head)]; }
      case 6: { const z = [0, 50, 14, 22, -12, -4, 10 + a.b * 0.3, -30, 0, -50]; return [S(z), H(a.head)]; }
      case 7: return [...base, C(0, a.tail + 12, 12, 's', 0.6)];
      case 8: return [-0.45, 0, 0.45].flatMap((r) => xfPrims(base, { a: r, sx: 0.8, sy: 0.8, dy: 10 }));
      default: {
        const bend = 40 + k.c * 50; const sh = quad(-60, 50, -40, -bend - 20, 55, -30, 24);
        const n = sh.length; const ang = Math.atan2(sh[n - 1] - sh[n - 3], sh[n - 2] - sh[n - 4]) + PI / 2;
        return [S(sh), H(headAt(sh[n - 2], sh[n - 1], ang, Math.tan(rad(k.d)) * 30, 34))];
      }
    }
  },
};

/* ---------- 3. Spiral (Archimedean = original geometry) ---------- */
function archi(turns, pitch, dir, a = 6, phase = 0, sc = 1) {
  const steps = Math.max(40, turns * 36), o = [];
  for (let i = 0; i <= steps; i++) {
    const th = (i / steps) * turns * TAU * dir, r = (a + (pitch * th * dir) / TAU) * sc;
    o.push(r * Math.cos(th + phase), r * Math.sin(th + phase));
  }
  return o;
}
function polySpiral(sides, turns, step, dir) {
  const o = [0, 0]; let x = 0, y = 0, L = step * 0.5;
  for (let j = 0; j < turns * sides; j++) {
    const a = (j * TAU * dir) / sides; x += Math.cos(a) * L; y += Math.sin(a) * L; o.push(x, y); L += step / sides * 1.0;
  }
  return o;
}
const spiral = {
  key: 'spiral', name: 'Spiral', kind: 'single', ownCurve: true, defD: 40, defC: 0.35,
  variants: ['Archimedean', 'Logarithmic', 'Double Arm', 'Square Spiral', 'Triangle Spiral', 'Fermat Bloom', 'Triple Spiral', 'Volute Scroll', 'Hex Spiral', 'Dotted Spiral'],
  gen(i, k) {
    const t = k.n, pitch = 10 + Math.abs(k.c) * 34, dir = k.c >= 0 ? 1 : -1;
    switch (i) {
      case 0: return [S(archi(t, pitch, dir))];
      case 1: { const end = 4 + pitch * t, b = Math.log(end / 4) / (t * TAU); return [S(param((th) => { const r = 4 * Math.exp(b * th); return [r * Math.cos(th * dir), r * Math.sin(th * dir)]; }, 0, t * TAU, t * 40))]; }
      case 2: return [S(archi(t, pitch, dir, 4, 0)), S(archi(t, pitch, dir, 4, PI))];
      case 3: return [S(polySpiral(4, t, pitch, dir))];
      case 4: return [S(polySpiral(3, t, pitch * 1.3, dir))];
      case 5: { const f = (sg) => param((th) => { const r = sg * pitch * 1.1 * Math.sqrt(th); return [r * Math.cos(th * dir), r * Math.sin(th * dir)]; }, 0, t * TAU, t * 40); return [S(f(1)), S(f(-1))]; }
      case 6: { const tt = Math.max(1, Math.ceil(t / 2)); return [0, 1, 2].flatMap((j) => { const a = -PI / 2 + (j * TAU) / 3; return [S(xf(archi(tt, pitch * 0.5, dir, 3), { dx: Math.cos(a) * 48, dy: Math.sin(a) * 48 })), S([0, 0, Math.cos(a) * 30, Math.sin(a) * 30])]; }); }
      case 7: { const tt = Math.min(t, 4); const L = xf(archi(tt, pitch * 0.45, dir, 3), { dx: -50 }); const R = xf(archi(tt, pitch * 0.45, -dir, 3), { dx: 50, a: PI }); const n = L.length; return [S(L), S(R), S(quad(L[n - 2], L[n - 1], 0, -k.c * 60, R[n - 2], R[n - 1], 20))]; }
      case 8: return [S(polySpiral(6, t, pitch * 0.9, dir))];
      default: { const p = archi(t, pitch, dir); const o = []; for (let j = 0; j < p.length; j += 12) o.push(C(p[j], p[j + 1], 1.5 + (j / p.length) * 7, 'f')); return o; }
    }
  },
};

/* ---------- 4. Zigzag / Sawtooth (band) ---------- */
function zig(P, Am, oy = 0, sgn = 1) {
  const o = [];
  for (let j = 0; j <= 2 * P; j++) o.push(-100 + (j * 200) / (2 * P), oy + sgn * (j % 2 === 0 ? Am / 2 : -Am / 2));
  return o;
}
const zigzag = {
  key: 'zigzag', name: 'Zigzag & Sawtooth', kind: 'band', defD: 40,
  variants: ['Zigzag', 'Sawtooth', 'Double Zig', 'Triple Zig', 'Square Wave', 'Soft Peak', 'Ric-Rac', 'Filled Teeth', 'Diamond Chain', 'Lightning Line'],
  gen(i, k) {
    const P = k.n + 2, Am = 10 + k.dn * 60, w = 200 / P;
    switch (i) {
      case 0: return [S(zig(P, Am))];
      case 1: { const o = [-100, Am / 2]; for (let j = 0; j < P; j++) { const x1 = -100 + (j + 1) * w; o.push(x1, -Am / 2, x1, Am / 2); } return [S(o)]; }
      case 2: return [S(zig(P, Am, -Am * 0.6)), S(zig(P, Am, Am * 0.6))];
      case 3: return [-1, 0, 1].map((o) => S(zig(P, Am * 0.8, o * Am * 0.9)));
      case 4: { const o = []; for (let j = 0; j < 2 * P; j++) { const y = j % 2 ? -Am / 2 : Am / 2; o.push(-100 + (j * w) / 2, y, -100 + ((j + 1) * w) / 2, y); } return [S(o)]; }
      case 5: return [S(fnLine((x) => { const s = Math.sin(((x + 100) / 200) * P * TAU); return Math.sign(s) * Math.sqrt(Math.abs(s)) * (-Am / 2); }, -100, 100, P * 24))];
      case 6: return [S(fnLine((x) => Math.sin(((x + 100) / 200) * P * TAU) * (Am / 2), -100, 100, P * 20), false, 1.5)];
      case 7: return [F([...zig(P, Am), 100, Am / 2, -100, Am / 2])];
      case 8: return [S(zig(P, Am)), S(zig(P, Am, 0, -1))];
      default: { const r = rng(91 + k.n); const o = []; for (let j = 0; j <= 2 * P; j++) o.push(-100 + (j * 200) / (2 * P), (j % 2 ? -1 : 1) * (Am / 2) * (0.35 + r() * 0.9)); return [S(o)]; }
    }
  },
};

/* ---------- 5. Herringbone (tile) ---------- */
const HB_M = [4, 5, 8, 8, 10, 10, 20, 20, 25];
function hbSet(colW, step, offFn, fn) {
  const out = [];
  for (let c = 0; c < 200 / colW; c++) {
    const x0 = -100 + c * colW, dir = c % 2 ? 1 : -1, off = offFn(c);
    let idx = 0;
    for (let y0 = -100 + off - (dir > 0 ? colW : 0); y0 < 100 + off + (dir < 0 ? colW : 0) - 1e-6; y0 += step) out.push(...fn(x0, y0, dir, idx++, c));
  }
  return out;
}
const herringbone = {
  key: 'herringbone', name: 'Herringbone', kind: 'tile', defD: 45,
  variants: ['Classic Herringbone', 'Filled Planks', 'Broken Herringbone', 'Double Line', 'Fine Twill', 'Wide Plank', 'Fishbone Spine', 'Chevron Parquet', 'Outline Planks', 'Two-Tone Planks'],
  gen(i, k) {
    const m = HB_M[k.n - 1], step = 200 / m, cw = i === 5 ? 100 : 50, t = step * (0.25 + k.dn * 0.5);
    const L = (x0, y0, dir) => [S([x0, y0, x0 + cw, y0 + dir * cw])];
    const plank = (x0, y0, dir) => [x0, y0, x0 + cw, y0 + dir * cw, x0 + cw, y0 + dir * cw + t, x0, y0 + t];
    switch (i) {
      case 0: return hbSet(cw, step, (c) => (c % 2 ? step / 2 : 0), L);
      case 1: return hbSet(cw, step, () => 0, (x, y, d) => [F(plank(x, y, d))]);
      case 2: return hbSet(cw, step, (c) => (c % 2 ? step * 0.25 : 0), L);
      case 3: return hbSet(cw, step, () => 0, (x, y, d) => [S([x, y, x + cw, y + d * cw], false, 0.7), S([x, y + step * 0.3, x + cw, y + step * 0.3 + d * cw], false, 0.7)]);
      case 4: return hbSet(cw, step / 2, () => 0, (x, y, d) => [S([x, y, x + cw, y + d * cw], false, 0.5)]);
      case 5: return hbSet(cw, step, () => 0, L);
      case 6: return [...hbSet(cw, step, () => 0, L), ...[0, 1, 2, 3].map((c) => S([-100 + c * 50, -100, -100 + c * 50, 100], false, 1.3))];
      case 7: return hbSet(cw, step, (c) => (c % 2 ? cw : 0), L);
      case 8: return hbSet(cw, step, () => 0, (x, y, d) => [S(plank(x, y, d), true, 0.6)]);
      default: return hbSet(cw, step, () => 0, (x, y, d, j, c) => [((j + c) % 2 ? A : F)(plank(x, y, d))]);
    }
  },
};

/* ---------- 6. Houndstooth (tile, 4x4 unit construction) ---------- */
function toothParts(ox, oy, u) {
  const sq = rect(ox, oy, 2 * u, 2 * u);
  const mix = (mx, my) => [
    [mx, my, mx + u, my, mx, my + u],
    [mx + 2 * u, my, mx + 2 * u, my + u, mx + u, my + 2 * u, mx, my + 2 * u],
  ];
  return { sq, teeth: [...mix(ox + 2 * u, oy), ...mix(ox, oy + 2 * u)] };
}
function inTooth(ux, uy) { // unit coords 0..4
  if (ux < 2 && uy < 2) return true;
  let a, b;
  if (ux >= 2 && uy < 2) { a = ux - 2; b = uy; } else if (ux < 2 && uy >= 2) { a = ux; b = uy - 2; } else return false;
  const s = a + b; return s < 1 || (s >= 2 && s < 3);
}
const houndstooth = {
  key: 'houndstooth', name: 'Houndstooth', kind: 'tile', defD: 40,
  variants: ['Classic Tooth', 'Puppytooth', 'Two-Tone Tooth', 'Outline Tooth', 'Inverted Tooth', 'Pixel Tooth', 'Dotted Tooth', 'Shadow Tooth', 'Teeth Only', 'Overcheck Tooth'],
  gen(i, k) {
    const u = 50, { sq, teeth } = toothParts(-100, -100, u);
    const all = [sq, ...teeth];
    switch (i) {
      case 0: return all.map((p) => F(p));
      case 1: { const o = []; for (const dx of [0, 100]) for (const dy of [0, 100]) { const t = toothParts(-100 + dx, -100 + dy, 25); o.push(F(t.sq), ...t.teeth.map((p) => F(p))); } return o; }
      case 2: return [F(sq), ...teeth.map((p) => A(p))];
      case 3: return all.map((p) => S(p, true, 0.6));
      case 4: { const o = [F(rect(0, 0, 100, 100))]; for (const [mx, my] of [[0, -100], [-100, 0]]) o.push(F([mx + 50, my, mx + 100, my, mx, my + 100, mx, my + 50]), F([mx + 100, my + 50, mx + 100, my + 100, mx + 50, my + 100])); return o; }
      case 5: { const g = 8 + 2 * Math.floor(k.n / 2), cs = 200 / g, o = []; for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) if (inTooth(((x + 0.5) * 4) / g, ((y + 0.5) * 4) / g)) o.push(F(rect(-100 + x * cs, -100 + y * cs, cs + 0.3, cs + 0.3))); return o; }
      case 6: { const g = 8 + 2 * Math.floor(k.n / 2), cs = 200 / g, o = []; for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) if (inTooth(((x + 0.5) * 4) / g, ((y + 0.5) * 4) / g)) o.push(C(-100 + (x + 0.5) * cs, -100 + (y + 0.5) * cs, cs * (0.25 + k.dn * 0.25), 'f')); return o; }
      case 7: return [...all.map((p) => A(xf(p, { dx: 8, dy: 8 }))), ...all.map((p) => F(p))];
      case 8: return teeth.map((p) => F(p));
      default: return [...all.map((p) => F(p)), SA([-100, 75, 100, 75], false, 0.6), SA([75, -100, 75, 100], false, 0.6)];
    }
  },
};

/* ---------- 7. Argyle & Diamond (tile) ---------- */
const argyle = {
  key: 'argyle', name: 'Argyle & Diamond', kind: 'tile', defD: 40,
  variants: ['Classic Argyle', 'Diamond Grid', 'Nested Diamond', 'Harlequin', 'Diamond Dots', 'Outline Argyle', 'Rhombus Chain', 'Stepped Diamond', 'Triple Diamond', 'Lozenge'],
  gen(i, k) {
    const D = diamond(0, 0, 100, 100);
    const over = [SA([-100, -100, 100, 100], false, 0.5, { dash: [10, 8] }), SA([-100, 100, 100, -100], false, 0.5, { dash: [10, 8] })];
    switch (i) {
      case 0: return [F(D), ...over];
      case 1: return [S(D, true)];
      case 2: { const m = 2 + Math.floor(k.n / 2); return Array.from({ length: m }, (_, j) => S(diamond(0, 0, 100 * (1 - j / m), 100 * (1 - j / m)), true)); }
      case 3: return [F(diamond(-50, -50, 50, 50)), A(diamond(50, -50, 50, 50)), A(diamond(-50, 50, 50, 50)), F(diamond(50, 50, 50, 50))];
      case 4: return [C(0, 0, 20 + k.dn * 60, 'f'), ...[[-100, -100], [100, -100], [-100, 100], [100, 100]].map(([x, y]) => C(x, y, 10 + k.dn * 30, 'a'))];
      case 5: return [S(D, true), ...over];
      case 6: return [F(diamond(0, 0, 100, 18 + k.dn * 40))];
      case 7: { const m = 2 + k.n; const q = stairs(0, -100, 100, 0, m); const full = [...q, ...xf(q, { a: PI / 2 }).slice(2), ...xf(q, { a: PI }).slice(2), ...xf(q, { a: -PI / 2 }).slice(2)]; return [F(full)]; }
      case 8: return [-66, 0, 66].map((y, j) => (j === 1 ? A : F)(diamond(0, y, 30 + k.dn * 40, 33)));
      default: return [F(smoothClosed(diamond(0, 0, 90, 90), 8))];
    }
  },
};

/* ---------- 8. Plaid & Tartan (tile; invented setts) ---------- */
function sett(stripes, k) {
  const o = [], sc = 0.5 + k.dn;
  for (const [pos, w0, mode, op] of stripes) {
    const w = Math.min(w0 * sc, 190);
    const cp = Math.max(-100 + w / 2, Math.min(100 - w / 2, pos));
    const mk = mode === 'a' ? A : F;
    o.push(mk(rect(cp - w / 2, -100, w, 200), { o: op }), mk(rect(-100, cp - w / 2, 200, w), { o: op }));
  }
  return o;
}
const plaid = {
  key: 'plaid', name: 'Plaid & Tartan Stripes', kind: 'tile', defD: 40,
  variants: ['Great Hall Sett', 'Lakefront Sett', 'Riverwest Sett', 'Gingham', 'Windowpane', 'Tattersall', 'Block Check', 'Madras Lite', 'Pin Check', 'Shadow Plaid'],
  gen(i, k) {
    switch (i) {
      case 0: return sett([[0, 60, 'f', 0.5], [-70, 14, 'a', 0.7], [70, 14, 'a', 0.7], [0, 5, 'a', 0.9]], k);
      case 1: return sett([[-50, 70, 'f', 0.45], [50, 30, 'f', 0.35], [50, 6, 'a', 0.9], [-50, 6, 'a', 0.8]], k);
      case 2: return sett([[-60, 40, 'a', 0.5], [20, 80, 'f', 0.4], [80, 8, 'f', 0.8], [-20, 4, 'a', 0.9]], k);
      case 3: return sett([[-50, 100, 'f', 0.45]], k);
      case 4: return [S([0, -100, 0, 100], false, 0.6), S([-100, 0, 100, 0], false, 0.6), SA([-60, -100, -60, 100], false, 0.3), SA([-100, -60, 100, -60], false, 0.3)];
      case 5: return [S([-50, -100, -50, 100], false, 0.5), S([-100, -50, 100, -50], false, 0.5), SA([50, -100, 50, 100], false, 0.5), SA([-100, 50, 100, 50], false, 0.5)];
      case 6: return [...sett([[-50, 100, 'f', 0.85]], k), A(rect(0, 0, 100, 100), { o: 0.85 })];
      case 7: { const r = rng(7 + k.n); const st = []; for (let j = 0; j < 8; j++) st.push([-90 + j * 25, 4 + r() * 22, j % 2 ? 'a' : 'f', 0.3 + r() * 0.3]); return sett(st, k); }
      case 8: { const o = []; for (let j = 0; j < 8; j++) { const p = -87.5 + j * 25; const mk = j % 2 ? SA : S; o.push(mk([p, -100, p, 100], false, 0.35), mk([-100, p, 100, p], false, 0.35)); } return o; }
      default: return sett([[-40, 110, 'f', 0.18], [55, 50, 'a', 0.18], [55, 4, 'f', 0.5], [-40, 3, 'a', 0.5]], k);
    }
  },
};

/* ---------- 9. Waves / Sine bands (band) ---------- */
const waves = {
  key: 'waves', name: 'Waves & Sine Bands', kind: 'band', defD: 40,
  variants: ['Sine Band', 'Double Sine', 'Triple Sine', 'Crest Curl', 'Interference', 'Filled Ribbon', 'Trochoid Loops', 'Ripple Decay', 'Scallop Line', 'Soft Square'],
  gen(i, k) {
    const Am = 10 + k.dn * 50, f = k.n, w = (x) => ((x + 100) / 200) * f * TAU;
    const sine = (oy, ph = 0, A2 = Am) => fnLine((x) => oy + (A2 / 2) * Math.sin(w(x) + ph), -100, 100, f * 24 + 24);
    switch (i) {
      case 0: return [S(sine(0))];
      case 1: return [S(sine(-Am * 0.55)), S(sine(Am * 0.55))];
      case 2: return [-1, 0, 1].map((o) => S(sine(o * Am * 0.8)));
      case 3: { const o = [S(sine(0))]; for (let j = 0; j < f; j++) { const x = -100 + ((j + 0.75) * 200) / f; o.push(S(arc(x + 7, -Am / 2 + 7, 7, PI, PI * 2.6, 14), false, 0.7)); } return o; }
      case 4: return [S(fnLine((x) => (Am / 2) * (Math.sin(w(x)) + 0.5 * Math.sin(2.3 * w(x))) * 0.7, -100, 100, f * 30 + 30))];
      case 5: return [F([...sine(-Am * 0.25), ...reverse(sine(Am * 0.25))])];
      case 6: { const R = 200 / (f * TAU); return [S(param((t) => [-100 + R * t - 1.8 * R * Math.sin(t), -(Am / 2) * Math.cos(t)], 0, f * TAU, f * 40))]; }
      case 7: return [S(fnLine((x) => (Am / 2) * Math.sin(w(x) * 2) * Math.exp(-Math.abs(x) / 60), -100, 100, f * 40 + 40))];
      case 8: { const o = []; for (let j = 0; j < f + 1; j++) { const cx = -100 + ((j + 0.5) * 200) / (f + 1); o.push(...arc(cx, 0, 100 / (f + 1), PI, TAU, 14).slice(o.length ? 2 : 0)); } return [S(o)]; }
      default: return [S(fnLine((x) => (Am / 2) * Math.tanh(3 * Math.sin(w(x))), -100, 100, f * 40 + 40))];
    }
  },
};

/* ---------- 10. Scales (tile) ---------- */
function scaleCells(k, fn) {
  const m = 2 + Math.floor((k.n - 1) / 3), r = 100 / m, out = [];
  for (let j = 0; j < 2 * m; j++) {
    const cy = -100 + j * r, off = j % 2 ? r : 0;
    for (let q = 0; q < m; q++) out.push(...fn(-100 + off + q * 2 * r, cy, r, j, q));
  }
  return out;
}
const scales = {
  key: 'scales', name: 'Scales', kind: 'tile', defD: 40,
  variants: ['Classic Scale', 'Alternating Fill', 'Double-Line Scale', 'Ogival Scale', 'Pebble', 'Feather Scale', 'Clamshell', 'Dot Scale', 'Shingle', 'Inverted Scale'],
  gen(i, k) {
    switch (i) {
      case 0: return scaleCells(k, (x, y, r) => [S(arc(x, y, r, 0, PI, 18))]);
      case 1: return scaleCells(k, (x, y, r, j) => [(j % 2 ? A : F)(arc(x, y, r, 0, PI, 18))]);
      case 2: return scaleCells(k, (x, y, r) => [S(arc(x, y, r, 0, PI, 18)), S(arc(x, y, r * 0.62, 0, PI, 14), false, 0.6)]);
      case 3: return scaleCells(k, (x, y, r) => [S([...quad(x - r, y, x - r, y + r * 0.8, x, y + r * 1.25, 10), ...quad(x, y + r * 1.25, x + r, y + r * 0.8, x + r, y, 10, true)])]);
      case 4: return scaleCells(k, (x, y, r) => [F(circ(x, y + r * 0.4, r * (0.55 + k.dn * 0.35), 20, r * 0.45))]);
      case 5: return scaleCells(k, (x, y, r) => [S(arc(x, y, r, 0, PI, 18)), S([x, y, x, y + r], false, 0.5)]);
      case 6: return scaleCells(k, (x, y, r) => [S(arc(x, y, r, 0, PI, 18)), ...[0.25, 0.5, 0.75].map((t) => S([x, y, x + Math.cos(PI * t) * r * 0.9, y + Math.sin(PI * t) * r * 0.9], false, 0.4))]);
      case 7: return scaleCells(k, (x, y, r) => [S(arc(x, y, r, 0, PI, 18)), C(x, y + r * 0.5, r * (0.1 + k.dn * 0.15), 'f')]);
      case 8: return scaleCells(k, (x, y, r) => [S([x - r, y - r * 0.2, x - r, y + r * 0.3, ...arc(x, y + r * 0.3, r, PI, 0, 12).slice(2), x + r, y - r * 0.2], false, 0.8)]);
      default: return scaleCells(k, (x, y, r) => [S(arc(x, y, r, PI, TAU, 18))]);
    }
  },
};

/* ---------- 11. Meander / Greek key (band) ---------- */
const KEYS = {
  run: '0,10 0,0 8,0 8,6 4,6 4,4 6,4 6,2 2,2 2,8 10,8 10,10',
  sq: '0,10 0,0 5,0 5,10 10,10',
  hook: '0,10 0,1 7,1 7,7 3,7 3,4 5,4',
  tee: '5,10 5,3|2,3 8,3',
  spir: '1,10 1,1 9,1 9,8 3,8 3,3 7,3 7,6 5,6',
  step: '0,10 0,8 2,8 2,6 4,6 4,4 6,4 6,6 8,6 8,8 10,8 10,10',
};
function keyBand(code, P, oy = 0, flip = 1, joinPeriods = true) {
  const u = 200 / (10 * P), parts = code.split('|').map((s) => s.split(' ').map((q) => q.split(',').map(Number)));
  const out = [];
  parts.forEach((pts, pi) => {
    if (joinPeriods && pi === 0 && (code === KEYS.run || code === KEYS.sq || code === KEYS.step)) {
      const o = []; for (let p = 0; p < P; p++) pts.forEach(([x, y], j) => { if (p && !j) return; o.push(-100 + (p * 10 + x) * u, oy + flip * (y - 5) * u); }); out.push(o);
    } else for (let p = 0; p < P; p++) out.push(pts.flatMap(([x, y]) => [-100 + (p * 10 + x) * u, oy + flip * (y - 5) * u]));
  });
  return { lines: out, u };
}
const meander = {
  key: 'meander', name: 'Meander & Key', kind: 'band', defD: 40,
  variants: ['Running Key', 'Mirror Key', 'Square Meander', 'Hook Key', 'T-Key', 'Spiral Key', 'Interlock Key', 'Broken Key', 'Stepped Key', 'Wave Scroll'],
  gen(i, k) {
    const P = Math.max(1, Math.floor((k.n + 1) / 2));
    const u = 200 / (10 * P), base = [-100, 5 * u, 100, 5 * u], top = [-100, -5 * u, 100, -5 * u];
    switch (i) {
      case 0: return keyBand(KEYS.run, P).lines.map((p) => S(p));
      case 1: return [...keyBand(KEYS.run, P, -5 * u).lines, ...keyBand(KEYS.run, P, 5 * u, -1).lines].map((p) => S(p));
      case 2: return keyBand(KEYS.sq, P).lines.map((p) => S(p));
      case 3: return [...keyBand(KEYS.hook, P).lines.map((p) => S(p)), S(base)];
      case 4: return [...keyBand(KEYS.tee, P).lines.map((p) => S(p)), S(base), S(top)];
      case 5: return [...keyBand(KEYS.spir, P).lines.map((p) => S(p)), S(base)];
      case 6: return [...keyBand(KEYS.run, P, -6 * u).lines, ...keyBand(KEYS.run, P, 6 * u, -1).lines.map((p) => xf(p, { dx: 5 * u }))].map((p) => S(p));
      case 7: return keyBand(KEYS.run, P).lines.map((p) => S(p, false, 1, { dash: [u * 1.6, u * 0.7] }));
      case 8: return [...keyBand(KEYS.step, P).lines.map((p) => S(p)), S(top)];
      default: {
        const o = [S(base)];
        for (let p = 0; p < P; p++) {
          const ox = -100 + p * 10 * u, cx = ox + 5.5 * u, cy = 0.5 * u;
          const sp = param((t) => { const r = 3.6 * u * (1 - t / (2.6 * PI)); return [cx + Math.cos(PI + t) * r, cy + Math.sin(PI + t) * r]; }, 0, 1.9 * PI, 30);
          o.push(S([...quad(ox, 5 * u, ox + 1.9 * u, 5 * u, sp[0], sp[1], 10), ...sp.slice(2)]));
        }
        return o;
      }
    }
  },
};

/* ---------- 12. Interlocking links (band) ---------- */
const links = {
  key: 'links', name: 'Interlocking Links', kind: 'band', defD: 40,
  variants: ['Oval Chain', 'Square Link', 'Curb Link', 'Double Ring', 'Rope Twist', 'Long-Short Link', 'Box Chain', 'Infinity Link', 'Anchor Link', 'Over-Under Braid'],
  gen(i, k) {
    const P = k.n + 2, w = 200 / P, h = 20 + k.dn * 40, o = [];
    for (let j = 0; j < P; j++) {
      const cx = -100 + (j + 0.5) * w;
      switch (i) {
        case 0: o.push(S(circ(cx, 0, w * 0.72, 28, j % 2 ? h * 0.25 : h * 0.6), true)); break;
        case 1: o.push(S(rrect(cx, 0, w * 1.35, h, h * 0.2), true)); break;
        case 2: o.push(S(xf(circ(0, 0, w * 0.7, 28, h * 0.5), { a: j % 2 ? 0.35 : -0.35, dx: cx }), true)); break;
        case 3: if (j % 2 === 0) o.push(C(cx - w * 0.15, 0, w * 0.5, 's'), C(cx + w * 0.65, 0, w * 0.5, 's')); break;
        case 5: { const big = j % 3 === 0; o.push(S(circ(cx, 0, w * (big ? 0.9 : 0.6), 28, h * (big ? 0.5 : 0.4)), true)); break; }
        case 6: o.push(S(crect(cx, 0, w * 0.8, w * 0.8), true), S(crect(cx, 0, w * 0.4, w * 0.4), true, 0.6)); break;
        case 7: o.push(S(param((t) => { const d = 1 + Math.sin(t) ** 2; return [cx + (w * 0.6 * Math.cos(t)) / d, (h * 0.9 * Math.sin(t) * Math.cos(t)) / d]; }, 0, TAU, 40), true)); break;
        case 8: o.push(S(circ(cx, 0, w * 0.72, 28, h * 0.55), true), S([cx, -h * 0.55, cx, h * 0.55], false, 0.8)); break;
        default: break;
      }
    }
    if (i === 4) {
      const sA = fnLine((x) => (h / 2) * Math.sin(((x + 100) / 200) * P * TAU), -100, 100, P * 24);
      const sB = fnLine((x) => -(h / 2) * Math.sin(((x + 100) / 200) * P * TAU), -100, 100, P * 24);
      o.push(S(sA), S(sB));
      for (let j = 0; j < 2 * P; j++) { const x = -100 + (j + 0.5) * (w / 2); o.push(S([x - 4, -h * 0.2, x + 4, h * 0.2], false, 0.5)); }
    }
    if (i === 9) {
      const cross = w / 2; const strand = (sg, par) => {
        const segs = []; let cur = [];
        for (let s = 0; s <= P * 48; s++) {
          const x = -100 + (s * 200) / (P * 48), ci = Math.round((x + 100) / cross), near = Math.abs(x + 100 - ci * cross) < cross * 0.18;
          if (near && ci % 2 === par) { if (cur.length > 2) segs.push(cur); cur = []; continue; }
          cur.push(x, sg * (h / 2) * Math.sin(((x + 100) / 200) * P * TAU));
        }
        if (cur.length > 2) segs.push(cur); return segs;
      };
      o.push(...strand(1, 0).map((p) => S(p, false, 1.2)), ...strand(-1, 1).map((p) => SA(p, false, 1.2)));
    }
    return o;
  },
};

/* ---------- 13. Hex & Honeycomb (tile) ---------- */
function hexCells(k, fn) {
  const c = 2 + Math.floor((k.n - 1) / 3), rows = Math.max(2, 2 * Math.round((c * 1.1547) / 2)), W = 200 / c, H = 200 / rows;
  const a = W / Math.sqrt(3), b = H / 1.5, out = [];
  for (let r = 0; r < rows; r++) for (let q = 0; q < c; q++) {
    const cx = -100 + (q + (r % 2) * 0.5) * W, cy = -100 + r * H;
    const v = []; for (let s = 0; s < 6; s++) { const ang = rad(-90 + 60 * s); v.push(cx + Math.cos(ang) * a, cy + Math.sin(ang) * b); }
    out.push(...fn({ cx, cy, v, a, b, r, q }));
  }
  return out;
}
const hexf = {
  key: 'hex', name: 'Hex & Honeycomb', kind: 'tile', defD: 40,
  variants: ['Honeycomb', 'Row Cells', 'Hex Dots', 'Hex Rays', 'Nested Hex', 'Tumbling Blocks', 'Hex Flower', 'Inset Hex', 'Hex Y', 'Hex Rings'],
  gen(i, k) {
    const sc = (v, cx, cy, s) => xf(v, { dx: cx * (1 - s), dy: cy * (1 - s), sx: s, sy: s });
    return hexCells(k, ({ cx, cy, v, a, b, r }) => {
      const P = (j) => [v[j * 2], v[j * 2 + 1]];
      switch (i) {
        case 0: return [S(v, true)];
        case 1: return [(r % 2 ? A : F)(sc(v, cx, cy, 0.92))];
        case 2: return [C(cx, cy, Math.min(a, b) * (0.3 + k.dn * 0.5), 'f')];
        case 3: return [S(v, true, 0.6), ...[0, 1, 2, 3, 4, 5].map((j) => S([cx, cy, ...P(j)], false, 0.5))];
        case 4: return [S(v, true), S(sc(v, cx, cy, 0.6), true, 0.7), S(sc(v, cx, cy, 0.25), true, 0.5)];
        case 5: return [F([...P(5), ...P(0), ...P(1), cx, cy]), A([...P(5), cx, cy, ...P(3), ...P(4)]), S(v, true, 0.4)];
        case 6: return [0, 1, 2, 3, 4, 5].map((j) => { const [x, y] = P(j); return C(cx + (x - cx) * 0.5, cy + (y - cy) * 0.5, Math.min(a, b) * 0.32, 's', 0.6); });
        case 7: return [F(sc(v, cx, cy, 0.55 + k.dn * 0.35))];
        case 8: return [S(v, true, 0.5), S([cx, cy, ...P(0)]), S([cx, cy, ...P(2)]), S([cx, cy, ...P(4)])];
        default: return [C(cx, cy, Math.min(a, b) * 0.75, 's'), C(cx, cy, Math.min(a, b) * 0.35, 's', 0.6)];
      }
    });
  },
};

/* ---------- 14. Lattice & Trellis (tile) ---------- */
const lattice = {
  key: 'lattice', name: 'Lattice & Trellis', kind: 'tile', defD: 40,
  variants: ['Diagonal Lattice', 'Square Lattice', 'Knotted Lattice', 'Garden Trellis', 'Woven Lattice', 'Fretwork Grid', 'Double Lattice', 'Cane Weave', 'Diamond Trellis', 'Leaf Trellis'],
  gen(i, k) {
    const m = 1 + Math.ceil(k.n / 2), st = 200 / m, o = [];
    const diag = () => { const r = []; for (let c = -200; c < 200; c += st) { for (const sg of [1, -1]) { const l = clipSeg(-100, -100 * sg + c, 100, 100 * sg + c); if (l) r.push({ l, sg, c }); } } return r; };
    const nodes = () => { const r = []; for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) r.push([-100 + x * st, -100 + y * st]); return r; };
    switch (i) {
      case 0: return diag().map(({ l }) => S(l));
      case 1: for (let j = 0; j < m; j++) { const p = -100 + j * st; o.push(S([p, -100, p, 100]), S([-100, p, 100, p])); } return o;
      case 2: return [...diag().map(({ l }) => S(l, false, 0.7)), ...nodes().map(([x, y]) => C(x, y, 5 + k.dn * 12, 'f')), ...nodes().map(([x, y]) => C(x + st / 2, y + st / 2, 5 + k.dn * 12, 'f'))];
      case 3: return diag().filter(({ l }) => Math.hypot(l[2] - l[0], l[3] - l[1]) > 1).map(({ l, sg }) => { const L = Math.hypot(l[2] - l[0], l[3] - l[1]); const nx = -(l[3] - l[1]) / L, ny = (l[2] - l[0]) / L; return S(param((t) => { const off = Math.sin(t * L / st * PI) * (4 + k.dn * 10) * sg; return [l[0] + (l[2] - l[0]) * t + nx * off, l[1] + (l[3] - l[1]) * t + ny * off]; }, 0, 1, 40)); });
      case 4: { for (let j = 0; j < m; j++) { const p = -100 + (j + 0.5) * st; for (let q = 0; q < m; q++) { const a = -100 + q * st, b = a + st, mid = a + st / 2, g = 7; const over = (j + q) % 2; if (over) { o.push(S([a, p, b, p], false, 1.3), S([p, a, p, mid - g], false, 1.3), S([p, mid + g, p, b], false, 1.3)); } else { o.push(S([p, a, p, b], false, 1.3), S([a, p, mid - g, p], false, 1.3), S([mid + g, p, b, p], false, 1.3)); } } } return o; }
      case 5: for (let j = 0; j < m; j++) { const p = -100 + j * st; o.push(S([p, -100, p, 100], false, 0.7), S([-100, p, 100, p], false, 0.7)); } return [...o, ...nodes().map(([x, y]) => S(diamond(x + st / 2, y + st / 2, st * 0.28, st * 0.28), true))];
      case 6: return diag().flatMap(({ l }) => [S(xf(l, { dx: -3 }), false, 0.5), S(xf(l, { dx: 3 }), false, 0.5)]);
      case 7: for (let j = 0; j < m; j++) { const p = -100 + j * st; o.push(S([p, -100, p, 100], false, 0.6), S([-100, p, 100, p], false, 0.6)); } return [...o, ...diag().map(({ l }) => S(xf(l, { dx: st / 2 }), false, 0.6))].map((q) => { if (!q.p) return q; const c2 = clipSeg(...q.p); return c2 ? { ...q, p: c2 } : null; }).filter(Boolean);
      case 8: { for (let c = -400; c < 400; c += st) for (const sg of [1, -1]) { const l = clipSeg(c - 200 * 0.5 * sg, -200, c + 200 * 0.5 * sg, 200); if (l) o.push(S(l)); } return o; }
      default: return [...diag().map(({ l }) => S(l, false, 0.6)), ...nodes().map(([x, y]) => SA(xf(circ(0, 0, st * 0.18, 14, st * 0.07), { a: PI / 4, dx: x + st / 4, dy: y + st / 4 }), true)), ...nodes().map(([x, y]) => F(xf(circ(0, 0, st * 0.18, 14, st * 0.07), { a: -PI / 4, dx: x + (3 * st) / 4, dy: y + st / 4 })))];
    }
  },
};

/* ---------- 15. Stars & Rosettes (single) ---------- */
const stars = {
  key: 'stars', name: 'Stars & Rosettes', kind: 'single', defD: 40,
  variants: ['Four-Point Star', 'Five-Point Star', 'Seven-Point Star', 'Eight-Point Star', 'Burst Star', 'Petal Rosette', 'Compass Rose', 'Star & Dot', 'Double Star', 'Sparkle'],
  gen(i, k) {
    const ri = 0.25 + k.dn * 0.5;
    switch (i) {
      case 0: return [S(star(0, 0, 100, 100 * ri * 0.6, 4), true)];
      case 1: return [S(star(0, 0, 100, 100 * ri, 5), true)];
      case 2: return [S(star(0, 0, 100, 100 * ri, 7), true)];
      case 3: return [S(star(0, 0, 100, 100 * ri, 8), true)];
      case 4: return [F(star(0, 0, 100, 100 * (0.55 + k.dn * 0.3), 8 + k.n * 2))];
      case 5: { const p = 4 + k.n; return [...Array.from({ length: p }, (_, j) => { const a = (j * TAU) / p; return C(Math.cos(a) * 45, Math.sin(a) * 45, 45 * (0.5 + k.dn * 0.5), 's', 0.7); }), C(0, 0, 18, 'f')]; }
      case 6: return [F(star(0, 0, 100, 16, 4)), A(star(0, 0, 62, 12, 4, -PI / 4)), C(0, 0, 70, 's', 0.5)];
      case 7: return [S(star(0, 0, 100, 100 * ri, 5), true), C(0, 0, 14, 'f')];
      case 8: return [F(star(0, 0, 100, 100 * ri, 5)), A(star(0, 0, 55, 55 * ri, 5, -PI / 2 + PI / 5))];
      default: { const o = []; for (let j = 0; j < 4; j++) { const a0 = -PI / 2 + (j * PI) / 2, a1 = a0 + PI / 2; const cc = 100 * (0.05 + k.dn * 0.25); o.push(...quad(Math.cos(a0) * 100, Math.sin(a0) * 100, Math.cos((a0 + a1) / 2) * cc, Math.sin((a0 + a1) / 2) * cc, Math.cos(a1) * 100, Math.sin(a1) * 100, 12, j > 0)); } return [F(o)]; }
    }
  },
};

export const FAMILIES_A = [chevron, arrow, spiral, zigzag, herringbone, houndstooth, argyle, plaid, waves, scales, meander, links, hexf, lattice, stars];
