/* Motif Lab geometry kit: flat point arrays [x0,y0,x1,y1,...] in a ±100 motif box.
   Primitive = { p:[..], z:closed, m:mode, w:widthMul, o:opacity, dash:[a,b], wmax } or { c:[cx,cy,r], m }
   modes: 's' stroke ink, 'A' stroke accent, 'f' fill ink, 'a' fill accent, 'fs' fill+stroke ink */
export const TAU = Math.PI * 2;
export const PI = Math.PI;
export const rad = (d) => (d * Math.PI) / 180;

export function rng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const S = (p, z = false, w, extra) => ({ p, z, m: 's', w, ...extra });
export const SA = (p, z = false, w, extra) => ({ p, z, m: 'A', w, ...extra });
export const F = (p, extra) => ({ p, z: true, m: 'f', ...extra });
export const A = (p, extra) => ({ p, z: true, m: 'a', ...extra });
export const C = (x, y, r, m = 's', w, extra) => ({ c: [x, y, r], m, w, ...extra });

export function seg(x0, y0, x1, y1) { return [x0, y0, x1, y1]; }
export function quad(x0, y0, cx, cy, x1, y1, n = 16, skipFirst = false) {
  const o = [];
  for (let i = skipFirst ? 1 : 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    o.push(u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1);
  }
  return o;
}
export function arc(cx, cy, r, a0, a1, n = 24, ry = r) {
  const o = [];
  for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; o.push(cx + Math.cos(a) * r, cy + Math.sin(a) * ry); }
  return o;
}
export function circ(cx, cy, r, n = 32, ry = r) { const o = arc(cx, cy, r, 0, TAU, n, ry); o.length -= 2; return o; }
export function rect(x, y, w, h) { return [x, y, x + w, y, x + w, y + h, x, y + h]; }
export function crect(cx, cy, w, h) { return rect(cx - w / 2, cy - h / 2, w, h); }
export function rrect(cx, cy, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  const x0 = cx - w / 2 + r, x1 = cx + w / 2 - r, y0 = cy - h / 2 + r, y1 = cy + h / 2 - r;
  return [...arc(x1, y0, r, -PI / 2, 0, 6), ...arc(x1, y1, r, 0, PI / 2, 6), ...arc(x0, y1, r, PI / 2, PI, 6), ...arc(x0, y0, r, PI, 1.5 * PI, 6)];
}
export function ngon(cx, cy, r, n, rot = -PI / 2, ry = r) {
  const o = [];
  for (let i = 0; i < n; i++) { const a = rot + (i * TAU) / n; o.push(cx + Math.cos(a) * r, cy + Math.sin(a) * ry); }
  return o;
}
export function star(cx, cy, R, r, n, rot = -PI / 2) {
  const o = [];
  for (let i = 0; i < n * 2; i++) { const a = rot + (i * PI) / n, rr = i % 2 ? r : R; o.push(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  return o;
}
export function diamond(cx, cy, rx, ry) { return [cx, cy - ry, cx + rx, cy, cx, cy + ry, cx - rx, cy]; }
export function fnLine(f, x0, x1, n = 80) {
  const o = [];
  for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; o.push(x, f(x)); }
  return o;
}
export function param(f, t0, t1, n = 80) {
  const o = [];
  for (let i = 0; i <= n; i++) { const [x, y] = f(t0 + ((t1 - t0) * i) / n); o.push(x, y); }
  return o;
}
export function xf(p, { dx = 0, dy = 0, a = 0, sx = 1, sy = 1 } = {}) {
  const c = Math.cos(a), s = Math.sin(a), o = new Array(p.length);
  for (let i = 0; i < p.length; i += 2) {
    const x = p[i] * sx, y = p[i + 1] * sy;
    o[i] = x * c - y * s + dx; o[i + 1] = x * s + y * c + dy;
  }
  return o;
}
export function xfPrims(prims, t) {
  const sc = Math.abs(t.sx ?? 1);
  return prims.map((q) => {
    if (q.c) { const [x, y] = xf([q.c[0], q.c[1]], t); return { ...q, c: [x, y, q.c[2] * sc] }; }
    return { ...q, p: xf(q.p, t) };
  });
}
export function reverse(p) { const o = []; for (let i = p.length - 2; i >= 0; i -= 2) o.push(p[i], p[i + 1]); return o; }
export function smoothClosed(pts, sub = 4) {
  const n = pts.length / 2, o = [];
  const P = (i) => [pts[((i + n) % n) * 2], pts[((i + n) % n) * 2 + 1]];
  for (let i = 0; i < n; i++) {
    const [x0, y0] = P(i - 1), [x1, y1] = P(i), [x2, y2] = P(i + 1), [x3, y3] = P(i + 2);
    for (let j = 0; j < sub; j++) {
      const t = j / sub, t2 = t * t, t3 = t2 * t;
      o.push(
        0.5 * (2 * x1 + (-x0 + x2) * t + (2 * x0 - 5 * x1 + 4 * x2 - x3) * t2 + (-x0 + 3 * x1 - 3 * x2 + x3) * t3),
        0.5 * (2 * y1 + (-y0 + y2) * t + (2 * y0 - 5 * y1 + 4 * y2 - y3) * t2 + (-y0 + 3 * y1 - 3 * y2 + y3) * t3)
      );
    }
  }
  return o;
}
/* Liang-Barsky clip of a segment to a box */
export function clipSeg(x0, y0, x1, y1, b = 100) {
  let t0 = 0, t1 = 1; const dx = x1 - x0, dy = y1 - y0;
  const P = [-dx, dx, -dy, dy], Q = [x0 + b, b - x0, y0 + b, b - y0];
  for (let i = 0; i < 4; i++) {
    if (P[i] === 0) { if (Q[i] < 0) return null; continue; }
    const r = Q[i] / P[i];
    if (P[i] < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; }
  }
  return [x0 + t0 * dx, y0 + t0 * dy, x0 + t1 * dx, y0 + t1 * dy];
}
export function clipSegCircle(x0, y0, x1, y1, R = 100) {
  const dx = x1 - x0, dy = y1 - y0, a = dx * dx + dy * dy, b = 2 * (x0 * dx + y0 * dy), c = x0 * x0 + y0 * y0 - R * R;
  const disc = b * b - 4 * a * c; if (disc <= 0) return null;
  const sq = Math.sqrt(disc); let t0 = (-b - sq) / (2 * a), t1 = (-b + sq) / (2 * a);
  t0 = Math.max(0, t0); t1 = Math.min(1, t1); if (t0 >= t1) return null;
  return [x0 + t0 * dx, y0 + t0 * dy, x0 + t1 * dx, y0 + t1 * dy];
}
/* Sutherland-Hodgman clip of polygon to axis box */
export function clipPoly(p, x0 = -100, y0 = -100, x1 = 100, y1 = 100) {
  let pts = [];
  for (let i = 0; i < p.length; i += 2) pts.push([p[i], p[i + 1]]);
  const edges = [
    (q) => q[0] >= x0, (q) => q[0] <= x1, (q) => q[1] >= y0, (q) => q[1] <= y1,
  ];
  const inter = [
    (a, b) => [x0, a[1] + ((b[1] - a[1]) * (x0 - a[0])) / (b[0] - a[0])],
    (a, b) => [x1, a[1] + ((b[1] - a[1]) * (x1 - a[0])) / (b[0] - a[0])],
    (a, b) => [a[0] + ((b[0] - a[0]) * (y0 - a[1])) / (b[1] - a[1]), y0],
    (a, b) => [a[0] + ((b[0] - a[0]) * (y1 - a[1])) / (b[1] - a[1]), y1],
  ];
  for (let e = 0; e < 4; e++) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const cur = pts[i], prev = pts[(i + pts.length - 1) % pts.length];
      const ci = edges[e](cur), pi = edges[e](prev);
      if (ci) { if (!pi) out.push(inter[e](prev, cur)); out.push(cur); } else if (pi) out.push(inter[e](prev, cur));
    }
    pts = out; if (!pts.length) return null;
  }
  return pts.flat();
}
/* dashes a polyline into segments (for over/under gaps etc.) */
export function polyLen(p) { let L = 0; for (let i = 2; i < p.length; i += 2) L += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return L; }
/* staircase between two points */
export function stairs(x0, y0, x1, y1, n) {
  const o = [x0, y0];
  for (let j = 0; j < n; j++) {
    const xa = x0 + ((x1 - x0) * (j + 1)) / n, ya = y0 + ((y1 - y0) * j) / n, yb = y0 + ((y1 - y0) * (j + 1)) / n;
    o.push(xa, ya, xa, yb);
  }
  return o;
}
/* wrap a closed shape across tile seams: returns copies shifted by ±200 when its bbox crosses an edge */
export function wrap(p, b = 100) {
  let mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity;
  for (let i = 0; i < p.length; i += 2) { mnx = Math.min(mnx, p[i]); mxx = Math.max(mxx, p[i]); mny = Math.min(mny, p[i + 1]); mxy = Math.max(mxy, p[i + 1]); }
  const xs = [0], ys = [0];
  if (mnx < -b) xs.push(2 * b); if (mxx > b) xs.push(-2 * b);
  if (mny < -b) ys.push(2 * b); if (mxy > b) ys.push(-2 * b);
  const out = [];
  for (const dx of xs) for (const dy of ys) out.push(dx || dy ? xf(p, { dx, dy }) : p);
  return out;
}
