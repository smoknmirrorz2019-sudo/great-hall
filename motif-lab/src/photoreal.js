/* Motif Lab photoreal preview: three.js (bundled locally), procedural fabric maps, print methods, studio light. */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

/* ---------------- procedural noise ---------------- */
function hash(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s, oct = 4) { let t = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { t += a * vnoise(x * f, y * f, s + i); a *= 0.5; f *= 2; } return t; }

/* ---------------- fabric definitions ---------------- */
export const FABRICS = {
  linen: { label: 'Linen', rough: 0.86, sheen: 0.35, sheenRough: 0.7, normal: 1.3, period: 5 },
  wool: { label: 'Wool', rough: 0.95, sheen: 0.8, sheenRough: 0.5, normal: 1.1, period: 7 },
  silk: { label: 'Silk satin', rough: 0.32, sheen: 0.9, sheenRough: 0.25, normal: 0.45, period: 3, aniso: 0.75 },
  denim: { label: 'Denim', rough: 0.88, sheen: 0.2, sheenRough: 0.8, normal: 1.5, period: 5 },
  leather: { label: 'Leather', rough: 0.55, sheen: 0, sheenRough: 0.5, normal: 1.0, period: 1, clearcoat: 0.35 },
};
export const PRINTS = { screen: 'Screen print', embroidery: 'Embroidery', jacquard: 'Woven jacquard', foil: 'Foil' };
export const FORMS = { swatch: 'Flat swatch', folded: 'Folded cloth', drape: 'Draped cloth', tee: 'Tee', bomber: 'Bomber' };
export const ENVS = { studio: 'Studio softbox', daylight: 'Daylight window', golden: 'Golden hour', gallery: 'Gallery cool' };

/* weave height (0..1) and visibility of the warp thread (for jacquard/denim) at pixel x,y */
function weave(fab, x, y, p, seed) {
  const i = Math.floor(x / p), j = Math.floor(y / p), fx = (x / p) - i, fy = (y / p) - j;
  const across = (t) => Math.sin(t * Math.PI); // thread round profile
  let warpUp;
  if (fab === 'denim') warpUp = ((i + j) % 4 + 4) % 4 !== 0;           // 3/1 twill
  else if (fab === 'wool') warpUp = (((i + j) >> 1) % 2 + 2) % 2 === 0; // 2/2 twill
  else if (fab === 'silk') warpUp = ((i * 3 + j) % 5 + 5) % 5 !== 0;    // 4/1 satin floats
  else warpUp = (i + j) % 2 === 0;                                    // plain
  let h = warpUp ? 0.55 + 0.45 * across(fx) * (0.75 + 0.25 * across(fy)) : 0.55 + 0.45 * across(fy) * (0.75 + 0.25 * across(fx));
  if (fab === 'linen') h *= 0.75 + 0.5 * vnoise(x * 0.05, j * 0.7, seed);            // slubs
  if (fab === 'wool') h = h * 0.7 + 0.3 * fbm(x * 0.25, y * 0.25, seed, 3);          // fuzz
  if (fab === 'silk') h = 0.6 + 0.4 * h * 0.5;                                        // smooth
  return { h, warpUp };
}

/* ---------------- texture baking ---------------- */
export function bakeMaps({ ink, size, fabric, print, base }) {
  const N = size, fab = FABRICS[fabric], seed = 7;
  const c = document.createElement('canvas'); c.width = c.height = N;
  const cx = c.getContext('2d', { willReadFrequently: true });
  cx.clearRect(0, 0, N, N); cx.drawImage(ink, 0, 0, N, N);
  const inkPx = cx.getImageData(0, 0, N, N).data;
  const br = parseInt(base.slice(1, 3), 16), bg = parseInt(base.slice(3, 5), 16), bb = parseInt(base.slice(5, 7), 16);
  const alb = new Uint8ClampedArray(N * N * 4), orm = new Uint8ClampedArray(N * N * 4), H = new Float32Array(N * N);
  const scale = N / 1024, p = Math.max(2, fab.period * scale);
  // blurred alpha for embroidery puff
  let blur = null;
  if (print === 'embroidery') {
    const a = new Float32Array(N * N); for (let k = 0; k < N * N; k++) a[k] = inkPx[k * 4 + 3] / 255;
    blur = boxBlur(boxBlur(a, N, Math.round(3 * scale)), N, Math.round(3 * scale));
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = y * N + x, q = k * 4;
    const a = inkPx[q + 3] / 255, ir = inkPx[q], ig = inkPx[q + 1], ib = inkPx[q + 2];
    let r = br, g = bg, b = bb, rough = fab.rough, metal = 0, h;
    if (fabric === 'leather') {
      const cell = fbm(x * 0.06 / scale, y * 0.06 / scale, seed, 5), pore = vnoise(x * 0.9 / scale, y * 0.9 / scale, seed + 3);
      h = 0.6 * cell + 0.4 * (pore > 0.78 ? 0 : 1) * 0.5; const sh = 0.88 + 0.12 * cell; r *= sh; g *= sh; b *= sh; rough = fab.rough * (0.85 + 0.3 * (1 - cell));
    } else {
      const w = weave(fabric, x, y, p, seed); h = w.h;
      const sh = 0.8 + 0.2 * h; r *= sh; g *= sh; b *= sh;
      if (fabric === 'denim' && !w.warpUp) { r = r * 0.45 + 235 * 0.55 * h; g = g * 0.45 + 232 * 0.55 * h; b = b * 0.45 + 222 * 0.55 * h; }
      if (fabric === 'linen') { const n = 0.93 + 0.1 * vnoise(x * 0.02, y * 0.4, seed + 9); r *= n; g *= n; b *= n; }
    }
    if (a > 0.003) {
      if (print === 'screen') {
        const cov = a * 0.94, tex = 0.9 + 0.1 * h;
        r = r * (1 - cov) + ir * tex * cov; g = g * (1 - cov) + ig * tex * cov; b = b * (1 - cov) + ib * tex * cov;
        h = h * (1 - 0.45 * a) + 0.6 * a; rough = rough * (1 - a) + 0.62 * a;
      } else if (print === 'embroidery') {
        const ang = 0.785, t = ((x * Math.cos(ang) + y * Math.sin(ang)) / (2.6 * scale)) % 1, st = Math.sin(t * Math.PI);
        const seam = vnoise(x * 0.35 / scale, y * 0.35 / scale, seed + 5);
        const shade = 0.78 + 0.22 * st;
        r = r * (1 - a) + ir * shade * a; g = g * (1 - a) + ig * shade * a; b = b * (1 - a) + ib * shade * a;
        h = h * 0.25 * (1 - a) + a * (1.4 * blur[k] + 0.55 * st + 0.08 * seam); rough = rough * (1 - a) + 0.38 * a;
      } else if (print === 'jacquard') {
        const w = fabric === 'leather' ? { warpUp: true } : weave(fabric === 'silk' ? 'silk' : 'wool', x, y, p, seed);
        const show = a > 0.5 ? (w.warpUp ? 1 : 0.25) : (w.warpUp ? 0 : 0.2) * a * 2;
        const tex = 0.8 + 0.2 * h;
        r = r * (1 - show) + ir * tex * show; g = g * (1 - show) + ig * tex * show; b = b * (1 - show) + ib * tex * show;
        if (a > 0.5) h = w.warpUp ? h : 1 - h * 0.6;
      } else if (print === 'foil') {
        const cr = vnoise(x * 0.08 / scale, y * 0.08 / scale, seed + 11);
        const lift = 1.15; r = r * (1 - a) + Math.min(255, ir * lift + 30) * a; g = g * (1 - a) + Math.min(255, ig * lift + 30) * a; b = b * (1 - a) + Math.min(255, ib * lift + 30) * a;
        metal = a; rough = rough * (1 - a) + (0.14 + 0.12 * cr) * a; h = h * (1 - a) + (0.7 + 0.15 * cr) * a;
      }
    }
    const qo = ((N - 1 - y) * N + x) * 4; // stored bottom-up so v=1 is the image top
    alb[qo] = r; alb[qo + 1] = g; alb[qo + 2] = b; alb[qo + 3] = 255;
    orm[qo] = 255; orm[qo + 1] = Math.max(0, Math.min(255, rough * 255)); orm[qo + 2] = metal * 255; orm[qo + 3] = 255;
    H[k] = h;
  }
  const nrm = new Uint8ClampedArray(N * N * 4);
  const strength = fab.normal * (print === 'embroidery' ? 2.2 : 1) * 2.2;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const xl = x ? x - 1 : x, xr = x < N - 1 ? x + 1 : x, yu = y ? y - 1 : y, yd = y < N - 1 ? y + 1 : y;
    const dx = (H[y * N + xr] - H[y * N + xl]) * strength, dy = (H[yd * N + x] - H[yu * N + x]) * strength;
    const l = Math.hypot(dx, dy, 1), q = ((N - 1 - y) * N + x) * 4;
    nrm[q] = (-dx / l * 0.5 + 0.5) * 255; nrm[q + 1] = (dy / l * 0.5 + 0.5) * 255; nrm[q + 2] = (1 / l * 0.5 + 0.5) * 255; nrm[q + 3] = 255;
  }
  return { alb, orm, nrm, N };
}
function boxBlur(a, N, r) {
  if (r < 1) return a;
  const t = new Float32Array(N * N), o = new Float32Array(N * N), d = 2 * r + 1;
  for (let y = 0; y < N; y++) { let s = 0; for (let x = -r; x <= r; x++) s += a[y * N + Math.min(N - 1, Math.max(0, x))]; for (let x = 0; x < N; x++) { t[y * N + x] = s / d; s += a[y * N + Math.min(N - 1, x + r + 1)] - a[y * N + Math.max(0, x - r)]; } }
  for (let x = 0; x < N; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[Math.min(N - 1, Math.max(0, y)) * N + x]; for (let y = 0; y < N; y++) { o[y * N + x] = s / d; s += t[Math.min(N - 1, y + r + 1) * N + x] - t[Math.max(0, y - r) * N + x]; } }
  return o;
}
function dataTex(arr, N, srgb) {
  const t = new THREE.DataTexture(arr, N, N, THREE.RGBAFormat);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.flipY = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8;
  t.needsUpdate = true; return t;
}

/* ---------------- environments ---------------- */
function envScene(kind) {
  const s = new THREE.Scene();
  const roomCol = { studio: 0xb9bec6, daylight: 0xc9d2dc, golden: 0x8a7a6a, gallery: 0xa9b3bf }[kind];
  const room = new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20), new THREE.MeshBasicMaterial({ color: roomCol, side: THREE.BackSide }));
  room.position.y = 4; s.add(room);
  const panel = (w, h, col, int, pos, look) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(int), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(...look); s.add(m);
  };
  if (kind === 'studio') { panel(6, 4, 0xffffff, 6, [0, 9, 2], [0, 0, 0]); panel(3, 6, 0xffffff, 3.5, [-8, 4, 3], [0, 0, 0]); panel(3, 6, 0xf4f7ff, 2.2, [8, 4, -2], [0, 0, 0]); }
  if (kind === 'daylight') { panel(8, 6, 0xeaf3ff, 7, [-9.5, 4, 0], [0, 2, 0]); panel(4, 3, 0xfff3e0, 1.5, [6, 6, 6], [0, 0, 0]); }
  if (kind === 'golden') { panel(9, 3, 0xffb36b, 7, [-9, 1.8, 4], [0, 0, 0]); panel(6, 6, 0x9fb8ff, 1.3, [7, 7, -5], [0, 0, 0]); }
  if (kind === 'gallery') { for (let i = -1; i <= 1; i++) panel(1.2, 8, 0xe8f0ff, 5, [i * 3.2, 9.5, 0], [i * 3.2, 0, 0]); panel(8, 4, 0xffffff, 1.2, [0, 4, 9.5], [0, 2, 0]); }
  return s;
}
const KEY = { studio: [0xffffff, 2.2], daylight: [0xf1f6ff, 2.6], golden: [0xffc27a, 2.8], gallery: [0xeef4ff, 2.0] };
const BG = { studio: ['#ffffff', '#e8edf3'], daylight: ['#f7fbff', '#dfe8f2'], golden: ['#fffaf0', '#f1e3cf'], gallery: ['#fbfcff', '#e3e8ef'] };

/* ---------------- geometry: forms ---------------- */
const TEE = 'M 320 215 C 345 248 455 248 480 215 L 555 248 L 665 308 L 618 412 L 545 372 L 545 615 Q 400 640 255 615 L 255 372 L 182 412 L 135 308 L 245 248 Z';
const BOMBER = 'M 318 205 C 345 236 455 236 482 205 L 565 236 L 640 300 L 690 600 L 610 615 L 560 395 L 560 600 Q 400 618 240 600 L 240 395 L 190 615 L 110 600 L 160 300 L 235 236 Z';
function shapeFromPath(d) {
  const sh = new THREE.Shape(), t = d.match(/[MLCQZ]|-?\d+(\.\d+)?/g); let i = 0, cmd;
  const P = () => [+t[i++], -+t[i++]];
  while (i < t.length) {
    if (/[MLCQZ]/.test(t[i])) cmd = t[i++];
    if (cmd === 'M') sh.moveTo(...P()); else if (cmd === 'L') sh.lineTo(...P());
    else if (cmd === 'C') { const a = P(), b = P(), c = P(); sh.bezierCurveTo(...a, ...b, ...c); }
    else if (cmd === 'Q') { const a = P(), b = P(); sh.quadraticCurveTo(...a, ...b); }
    else if (cmd === 'Z') { i += 0; break; }
  }
  return sh;
}
function garmentGeo(d) {
  const g = new THREE.ExtrudeGeometry(shapeFromPath(d), { depth: 6, bevelEnabled: true, bevelThickness: 14, bevelSize: 9, bevelSegments: 6, curveSegments: 24 });
  const pos = g.attributes.position, uv = new Float32Array(pos.count * 2);
  for (let k = 0; k < pos.count; k++) { uv[k * 2] = pos.getX(k) / 800; uv[k * 2 + 1] = 1 + pos.getY(k) / 800; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.translate(-400, 420, -3); g.scale(1 / 260, 1 / 260, 1 / 260); g.computeVertexNormals();
  return g;
}
function swatchGeo() {
  const g = new THREE.PlaneGeometry(2.2, 2.2, 80, 80); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k); p.setY(k, 0.012 * Math.sin(x * 3.1 + z * 1.7) + 0.008 * Math.sin(z * 5.3)); }
  g.computeVertexNormals(); return g;
}
function foldedGeo() {
  const W = 2.2, L = 3.0, g = new THREE.PlaneGeometry(W, L, 90, 160), p = g.attributes.position, r = 0.07, s0 = 2.0;
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k), s = p.getY(k) + L / 2; let X = x, Y, Z;
    const ripple = 0.03 * Math.sin(x * 2.2 + s * 1.4) * Math.exp(-Math.pow((s - 0.9) * 1.3, 2)) + 0.018 * Math.sin(x * 5 - s * 3);
    if (s < s0) { Y = ripple * (1 - Math.max(0, (s - s0 + 0.3) / 0.3)); Z = s; }
    else { const th = (s - s0) / r; if (th < Math.PI) { Y = r - r * Math.cos(th); Z = s0 + r * Math.sin(th); } else { Y = 2 * r + 0.004 * Math.sin(x * 9); Z = s0 - (s - s0 - Math.PI * r); } }
    p.setXYZ(k, X, Y, Z - 1.2);
  }
  g.computeVertexNormals(); return g;
}
function drapeGeo() {
  const N = 56, size = 2.5, top = 0.0, R = 0.62, pts = [], prev = [], cons = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const v = [(i / N - 0.5) * size + 0.06, 0.35, (j / N - 0.5) * size - 0.05]; pts.push(v.slice()); prev.push(v.slice()); }
  const id = (i, j) => j * (N + 1) + i, rest = size / N;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    if (i < N) cons.push([id(i, j), id(i + 1, j), rest]); if (j < N) cons.push([id(i, j), id(i, j + 1), rest]);
    if (i < N - 1) cons.push([id(i, j), id(i + 2, j), rest * 2, 0.12]); if (j < N - 1) cons.push([id(i, j), id(i, j + 2), rest * 2, 0.12]);
  }
  for (let step = 0; step < 320; step++) {
    for (let k = 0; k < pts.length; k++) { const p = pts[k], q = prev[k]; for (let a = 0; a < 3; a++) { const v = (p[a] - q[a]) * 0.97; q[a] = p[a]; p[a] += v; } p[1] -= 0.0016; }
    for (let it = 0; it < 4; it++) for (const [a, b, rl, kk = 1] of cons) {
      const A = pts[a], B = pts[b], dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], d = Math.hypot(dx, dy, dz) || 1e-6, f = ((d - rl) / d) * 0.5 * kk;
      A[0] += dx * f; A[1] += dy * f; A[2] += dz * f; B[0] -= dx * f; B[1] -= dy * f; B[2] -= dz * f;
    }
    for (let pi = 0; pi < pts.length; pi++) {
      const p = pts[pi], rr = Math.hypot(p[0], p[2]);
      if (rr < R && p[1] < top + 0.01 && p[1] > top - 0.12) { p[1] = top + 0.01; const q = prev[pi]; q[0] = p[0] * 0.5 + q[0] * 0.5; q[2] = p[2] * 0.5 + q[2] * 0.5; }
      else if (p[1] < top && rr < R + 0.015) { const s = (R + 0.015) / (rr || 1e-6); p[0] *= s; p[2] *= s; }
      if (p[1] < -1.2) p[1] = -1.2;
    }
  }
  const g = new THREE.PlaneGeometry(1, 1, N, N), P = g.attributes.position;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const v = pts[id(i, j)]; P.setXYZ(j * (N + 1) + i, v[0], v[1], v[2]); }
  g.computeVertexNormals(); return g;
}

/* ---------------- preview controller ---------------- */
export function createPreview(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('data-testid', 'canvas-photoreal');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 100);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.minDistance = 1.6; controls.maxDistance = 9; controls.maxPolarAngle = Math.PI * 0.49;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const key = new THREE.DirectionalLight(0xffffff, 2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 6;
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 20 });
  scene.add(key, key.target);
  const groundMat = new THREE.ShadowMaterial({ opacity: 0.16 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), groundMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.2, 64), new THREE.MeshStandardMaterial({ color: 0xf3f5f8, roughness: 0.6 }));
  pedestal.position.y = -0.6; pedestal.castShadow = pedestal.receiveShadow = true; scene.add(pedestal);
  const mat = new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide });
  const ribMat = new THREE.MeshPhysicalMaterial({ roughness: 0.9, sheen: 0.5, color: 0x333333 });
  const zipMat = new THREE.MeshStandardMaterial({ color: 0xc9ced6, metalness: 1, roughness: 0.25 });
  const group = new THREE.Group(); scene.add(group);
  const geos = {};
  let st = { fabric: 'linen', print: 'screen', form: 'swatch', env: 'studio', quality: 'performance', light: 35, autoRotate: false, base: '#f4f1ea', rib: '#1d2a3a' };
  let inkCanvas = null, dirty = true, raf = 0, envTex = null, bgTex = null, alive = true, texSize = 0, lastBake = '';

  function setEnv() {
    if (envTex) envTex.dispose();
    const es = envScene(st.env); envTex = pmrem.fromScene(es, 0.035).texture; scene.environment = envTex;
    const [c, col] = [document.createElement('canvas'), BG[st.env]]; c.width = 4; c.height = 256; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    if (bgTex) bgTex.dispose(); bgTex = new THREE.CanvasTexture(c); bgTex.colorSpace = THREE.SRGBColorSpace; scene.background = bgTex;
    key.color.set(KEY[st.env][0]); key.intensity = KEY[st.env][1]; scene.environmentIntensity = st.env === 'golden' ? 0.8 : 1.0;
  }
  function placeLight() { const a = (st.light * Math.PI) / 180; key.position.set(Math.cos(a) * 5, 6, Math.sin(a) * 5 + 2); key.target.position.set(0, 0, 0); }
  function setQuality() {
    const hi = st.quality === 'high';
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, hi ? 2 : 1.5));
    renderer.shadowMap.enabled = hi; key.castShadow = hi; groundMat.opacity = hi ? 0.16 : 0;
    mat.needsUpdate = true; resize();
  }
  function buildForm() {
    group.clear();
    const f = st.form;
    if (!geos[f]) geos[f] = f === 'swatch' ? swatchGeo() : f === 'folded' ? foldedGeo() : f === 'drape' ? drapeGeo() : garmentGeo(f === 'tee' ? TEE : BOMBER);
    const m = new THREE.Mesh(geos[f], mat); m.castShadow = true; m.receiveShadow = true; group.add(m);
    pedestal.visible = f === 'drape';
    if (f === 'tee' || f === 'bomber') {
      m.position.y = 0.05;
      ground.position.y = -1.25;
      if (f === 'bomber') {
        ribMat.color.set(st.rib);
        const rib = (x, y, w, h) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.09), ribMat); b.position.set(x, y, 0.02); b.castShadow = true; group.add(b); };
        rib(0, -0.69, 1.24, 0.12); rib(-0.98, -0.78, 0.31, 0.09); rib(0.98, -0.78, 0.31, 0.09);
        const zip = new THREE.Mesh(new THREE.BoxGeometry(0.018, 1.48, 0.1), zipMat); zip.position.set(0, 0.02, 0.03); group.add(zip);
        group.children[group.children.length - 2].rotation.z = 0.06; group.children[group.children.length - 3].rotation.z = -0.06;
      }
      camera.position.set(0, 0.2, 5.2); controls.target.set(0, 0, 0); controls.maxPolarAngle = Math.PI * 0.62;
    } else {
      ground.position.y = f === 'drape' ? -1.2 : -0.002;
      controls.maxPolarAngle = Math.PI * 0.49;
      if (f === 'drape') { camera.position.set(2.4, 2.2, 3.6); controls.target.set(0, -0.3, 0); }
      else if (f === 'folded') { camera.position.set(1.9, 3.6, 3.9); controls.target.set(0, 0, 0.1); }
      else { camera.position.set(0.8, 3.1, 2.6); controls.target.set(0, 0, 0); }
    }
    controls.update(); dirty = true;
  }
  function bake() {
    if (!inkCanvas) return;
    const N = st.quality === 'high' ? 2048 : 1024;
    const sig = [st.fabric, st.print, st.base, N, inkCanvas.__ver].join('|');
    if (sig === lastBake) return; lastBake = sig;
    const t0 = performance.now();
    const { alb, orm, nrm } = bakeMaps({ ink: inkCanvas, size: N, fabric: st.fabric, print: st.print, base: st.base });
    ['map', 'normalMap', 'roughnessMap'].forEach((k) => mat[k] && mat[k].dispose());
    const ormT = dataTex(orm, N, false);
    mat.map = dataTex(alb, N, true); mat.normalMap = dataTex(nrm, N, false); mat.roughnessMap = ormT; mat.metalnessMap = ormT;
    const fab = FABRICS[st.fabric];
    mat.roughness = 1; mat.metalness = 1;
    mat.normalScale.set(1, 1);
    mat.sheen = st.print === 'foil' ? fab.sheen * 0.5 : fab.sheen; mat.sheenRoughness = fab.sheenRough; mat.sheenColor.set(0xffffff);
    mat.anisotropy = fab.aniso || 0; mat.anisotropyRotation = 0;
    mat.clearcoat = fab.clearcoat || (st.print === 'foil' ? 0.2 : 0); mat.clearcoatRoughness = 0.4;
    mat.needsUpdate = true; texSize = N;
    window.__photorealBakeMs = Math.round(performance.now() - t0);
    dirty = true;
  }
  function resize() {
    const w = container.clientWidth || 300, h = container.clientHeight || 300;
    renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = true;
  }
  let frames = 0, fpsT = performance.now(), fps = 0;
  function loop() {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    const moving = controls.update();
    if (st.autoRotate) { group.rotation.y += 0.004; dirty = true; }
    if (moving || dirty) { renderer.render(scene, camera); dirty = false; frames++; }
    const now = performance.now(); if (now - fpsT > 1000) { fps = Math.round((frames * 1000) / (now - fpsT)); frames = 0; fpsT = now; window.__photorealFps = fps; }
  }
  controls.addEventListener('change', () => (dirty = true));
  const ro = new ResizeObserver(resize); ro.observe(container);
  setEnv(); placeLight(); setQuality(); buildForm(); loop();

  return {

    setInk(canvas, base, rib) { inkCanvas = canvas; if (base) st.base = base; if (rib) st.rib = rib; bake(); buildForm(); },
    set(opts) {
      const prev = { ...st }; Object.assign(st, opts);
      if (opts.env && opts.env !== prev.env) setEnv();
      if (opts.light !== undefined) placeLight();
      if (opts.quality && opts.quality !== prev.quality) { setQuality(); lastBake = ''; }
      if (opts.form && opts.form !== prev.form) buildForm();
      if (opts.rib) { ribMat.color.set(st.rib); }
      bake(); dirty = true;
    },
    state: () => ({ ...st, texSize, fps }),
    renderNow() { renderer.render(scene, camera); return renderer.domElement; },
    exportPNG(size = 2048) {
      const oldPR = renderer.getPixelRatio(), w = container.clientWidth, h = container.clientHeight;
      renderer.setPixelRatio(1); renderer.setSize(size, size, false); camera.aspect = 1; camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      const url = renderer.domElement.toDataURL('image/png');
      renderer.setPixelRatio(oldPR); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = true;
      return url;
    },
    dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); renderer.domElement.remove(); },
  };
}
