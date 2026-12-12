// The Casbah Plaza Mall wing: a warm sandstone market court through the Great Hall's south arch, with mashrabiya
// screens that cut the sun into stars, a glass Earth dome overhead, stalls hung with Marshall's own OpenArt, and the
// Horizon Rotunda, a 360 degree room painted by his panorama. Everything is built in code; images load lazily.
import * as pc from 'playcanvas';
import * as G from '../geo.js';
import { ROOMS } from '../nav.js';
import { createGallery } from '../rooms/dirttt-nap-radio/frames.js';
import * as X from './textures.js';
import { CASBAH, CASBAH_ROOMS, CASBAH_POSTERS, CASBAH_NIGHT, CASBAH_ATRIUM, CASBAH_STALLS, CASBAH_PANORAMA } from './content.js';

export { CASBAH_ROOMS };

export function buildCasbah(ctx) {
  const { app, device, mat, std, hex, addMesh, box, boxMM, omni, boxMesh, sphereMesh, HIGH, EYE, aabbMM, toTexture } = ctx;
  const C = (h) => hex(h);
  const updaters = [], obstacles = [], pick = [], chimes = [];
  const office = {};
  for (const o of CASBAH_ROOMS) office[o.id] = { ...o };
  const block = (x0, x1, z0, z1, pad = 0.5) => obstacles.push({ x0: x0 - pad, x1: x1 + pad, z0: z0 - pad, z1: z1 + pad });
  const glow = (color, intensity = 3, extra = {}) => std({ diffuse: new pc.Color(0, 0, 0), emissive: C(color), emissiveIntensity: intensity, useLighting: false, ...extra });
  const tex = (c, opts) => toTexture(device, c, opts);
  const quad = (w, h) => G.quad(device, w, h);
  function placed(mesh, material, pos, yaw = 0, local = [0, 0, 0], opts = {}) {
    const root = new pc.Entity('placed'); root.setPosition(...pos); root.setEulerAngles(0, yaw, 0); app.root.addChild(root);
    return addMesh(mesh, material, { parent: root, rot: local, ...opts });
  }
  const emissiveCanvas = (c, intensity, { alpha = false } = {}) => {
    const t = tex(c);
    const m = new pc.StandardMaterial();
    m.diffuse = new pc.Color(0, 0, 0); m.useLighting = false; m.emissiveMap = t; m.emissive = new pc.Color(1, 1, 1); m.emissiveIntensity = intensity;
    if (alpha) { m.opacityMap = t; m.opacityMapChannel = 'a'; m.blendType = pc.BLEND_ADDITIVEALPHA; m.depthWrite = false; }
    m.update(); return m;
  };

  // ----------------------------------------------------------------- materials
  const S = HIGH ? 512 : 256;
  const sandTex = tex(X.sandstoneCanvas(S, S), { repeat: true });
  const sand = (tiles, tint = '#FFFFFF', gloss = 0.25) => std({ diffuseMap: sandTex, diffuseMapTiling: new pc.Vec2(tiles[0], tiles[1]), diffuse: C(tint), gloss });
  const wallMat = sand([4, 3]);
  const wallDeep = sand([3, 2], '#E9D2B0');
  const floorTex = tex(X.floorCanvas(S), { repeat: true });
  const floorMat = std({ diffuseMap: floorTex, diffuseMapTiling: new pc.Vec2(4.2, 4.0), gloss: 0.22 });
  const wood = std({ diffuse: C('#7A4A24'), gloss: 0.45 });
  const brass = mat.saffron;
  const latTex = tex(X.mashrabiyaCanvas(HIGH ? 256 : 128), { repeat: true, srgb: false });
  const lattice = (tw, th) => {
    const m = std({ diffuse: C('#C79A5E'), diffuseMap: latTex, diffuseMapTiling: new pc.Vec2(tw, th), opacityMap: latTex, opacityMapChannel: 'a', opacityMapTiling: new pc.Vec2(tw, th), alphaTest: 0.5, gloss: 0.3 });
    m.cull = pc.CULLFACE_NONE; m.update(); return m;
  };
  const skyMat = emissiveCanvas(X.desertSkyCanvas(32, 128), 1.8);

  // ----------------------------------------------------------------- walls with openings (openings: { c, hw, y0?, h })
  function wallX(xa, xb, z0, z1, H, openings, m) {
    let cur = xa;
    for (const o of [...openings].sort((a, b) => a.c - b.c)) {
      if (o.c - o.hw > cur) boxMM(cur, 0, z0, o.c - o.hw, H, z1, m, { name: 'cWall' });
      boxMM(o.c - o.hw, o.h, z0, o.c + o.hw, H, z1, m, { name: 'cLintel' });
      if (o.y0) boxMM(o.c - o.hw, 0, z0, o.c + o.hw, o.y0, z1, m, { name: 'cSill' });
      cur = o.c + o.hw;
    }
    if (xb > cur) boxMM(cur, 0, z0, xb, H, z1, m, { name: 'cWall' });
  }
  function wallZ(za, zb, x0, x1, H, openings, m) {
    let cur = za;
    for (const o of [...openings].sort((a, b) => a.c - b.c)) {
      if (o.c - o.hw > cur) boxMM(x0, 0, cur, x1, H, o.c - o.hw, m, { name: 'cWall' });
      boxMM(x0, o.h, o.c - o.hw, x1, H, o.c + o.hw, m, { name: 'cLintel' });
      if (o.y0) boxMM(x0, 0, o.c - o.hw, x1, o.y0, o.c + o.hw, m, { name: 'cSill' });
      cur = o.c + o.hw;
    }
    if (zb > cur) boxMM(x0, 0, cur, x1, H, zb, m, { name: 'cWall' });
  }

  // ----------------------------------------------------------------- the market court
  const R = ROOMS.casbah, H = R.h, T = 0.6;
  const DOME = { x: 0, z: 35.3, r: 9.5 };
  boxMM(R.x0 - T, -0.3, R.z0, R.x1 + T, 0, R.z1 + T, floorMat, { name: 'casbahFloor', cast: false });
  boxMM(-3.2, -0.3, 20.0, 3.2, 0.03, R.z0, brass, { name: 'casbahThreshold', cast: false });
  // north wall: the Great Hall's south wall already stands across x -12.6..12.6; face it in sandstone and close the corners
  boxMM(R.x0 - T, 0, 20.0, -12.6, H + 0.4, R.z0, wallMat); boxMM(12.6, 0, 20.0, R.x1 + T, H + 0.4, R.z0, wallMat);
  boxMM(R.x0, 0, R.z0, -3.2, H, R.z0 + 0.05, wallMat, { cast: false }); boxMM(3.2, 0, R.z0, R.x1, H, R.z0 + 0.05, wallMat, { cast: false });
  boxMM(-3.2, 9.7, R.z0, 3.2, H, R.z0 + 0.05, wallMat, { cast: false });
  {
    const fill = sand([1, 1]); fill.cull = pc.CULLFACE_NONE; fill.update();
    addMesh(G.spandrel(device, 3.2, 6.5), fill, { pos: [0, 0, R.z0 + 0.06], name: 'casbahSpandrel' });
    addMesh(G.sweep(device, G.archPath(3.05, 6.5, 40), 0.3, 0.2), brass, { pos: [0, 0, R.z0 + 0.12], name: 'casbahArchFrame' });
  }
  // west wall solid, east wall with four tall screened windows, south wall with the rotunda arch and two screens
  boxMM(R.x0 - T, 0, R.z0, R.x0, H, R.z1 + T, wallMat, { name: 'casbahW' });
  const EAST = [25, 31, 37, 43].map((c) => ({ c, hw: 2.0, y0: 2.6, h: 9.4 }));
  wallZ(R.z0, R.z1 + T, R.x1, R.x1 + T, H, EAST, wallMat);
  const SOUTH = [{ c: -8.5, hw: 3.5, y0: 6.2, h: 10.6 }, { c: 0, hw: 2.1, h: 4.5 }, { c: 8.5, hw: 3.5, y0: 6.2, h: 10.6 }];
  wallX(R.x0, R.x1, R.z1, R.z1 + T, H, SOUTH, wallMat);
  // mashrabiya screens in every window, warm sky beyond
  for (const o of EAST) {
    const w = o.hw * 2, h = o.h - o.y0;
    placed(quad(w, h), lattice(w / 1.2, h / 1.2), [R.x1 + 0.3, (o.y0 + o.h) / 2, o.c], -90, [0, 0, 0], { name: 'mashrabiya' });
    placed(quad(w + 1.2, h + 1.2), skyMat, [R.x1 + 2.4, (o.y0 + o.h) / 2, o.c], -90, [0, 0, 0], { cast: false, name: 'sky' });
    boxMM(R.x1 - 0.14, o.y0 - 0.12, o.c - o.hw - 0.1, R.x1, o.y0, o.c + o.hw + 0.1, brass, { name: 'sillTrim' });
  }
  for (const o of SOUTH) {
    if (!o.y0) continue;
    const w = o.hw * 2, h = o.h - o.y0;
    placed(quad(w, h), lattice(w / 1.2, h / 1.2), [o.c, (o.y0 + o.h) / 2, R.z1 + 0.3], 180, [0, 0, 0], { name: 'mashrabiya' });
    placed(quad(w + 1.2, h + 1.2), skyMat, [o.c, (o.y0 + o.h) / 2, R.z1 + 2.2], 180, [0, 0, 0], { cast: false, name: 'sky' });
  }
  // cornice and a brass string course
  boxMM(R.x0, H - 0.35, R.z0, R.x1, H, R.z0 + 0.25, wallDeep); boxMM(R.x0, H - 0.35, R.z1 - 0.25, R.x1, H, R.z1, wallDeep);
  boxMM(R.x0, H - 0.35, R.z0, R.x0 + 0.25, H, R.z1, wallDeep); boxMM(R.x1 - 0.25, H - 0.35, R.z0, R.x1, H, R.z1, wallDeep);
  boxMM(R.x0, 1.0, R.z0 + 0.25, R.x0 + 0.04, 1.08, R.z1, brass, { cast: false });

  // roof with a square opening, a ring that turns it round, and the dome on top
  {
    const y0 = H, y1 = H + 0.4, hx0 = DOME.x - DOME.r, hx1 = DOME.x + DOME.r, hz0 = DOME.z - DOME.r, hz1 = DOME.z + DOME.r;
    const roof = wallDeep;
    boxMM(R.x0 - T, y0, R.z0, R.x1 + T, y1, hz0, roof, { name: 'roof' });
    boxMM(R.x0 - T, y0, hz1, R.x1 + T, y1, R.z1 + T, roof, { name: 'roof' });
    boxMM(R.x0 - T, y0, hz0, hx0, y1, hz1, roof, { name: 'roof' });
    boxMM(hx1, y0, hz0, R.x1 + T, y1, hz1, roof, { name: 'roof' });
    // corner fill between the square hole and the dome's circle (flat, both faces)
    const pos = [], idx = [], nrm = [], uv = [], N = 96;
    for (let i = 0; i <= N; i++) {
      const a = i / N * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const k = DOME.r / Math.max(Math.abs(ca), Math.abs(sa));
      pos.push(DOME.x + ca * DOME.r, y0 + 0.2, DOME.z + sa * DOME.r, DOME.x + ca * k, y0 + 0.2, DOME.z + sa * k);
      nrm.push(0, -1, 0, 0, -1, 0); uv.push(i / N, 0, i / N, 1);
      if (i < N) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const ringMesh = new pc.Mesh(device);
    ringMesh.setPositions(pos); ringMesh.setNormals(nrm); ringMesh.setUvs(0, uv); ringMesh.setIndices(idx); ringMesh.update();
    const rm = sand([2, 2], '#E9D2B0'); rm.cull = pc.CULLFACE_NONE; rm.update();
    addMesh(ringMesh, rm, { name: 'domeCorners' });
    addMesh(pc.Mesh.fromGeometry(device, new pc.TorusGeometry({ ringRadius: DOME.r, tubeRadius: 0.28, segments: 96, sides: 12 })), brass, { pos: [DOME.x, y0 + 0.1, DOME.z], name: 'domeRing' });
  }
  // the geodesic dome: alpha-tested struts that cast lace shadows, and a faint solar glass skin
  function hemisphere(r, lon = 48, lat = 16) {
    const pos = [], nrm = [], uv = [], idx = [];
    for (let i = 0; i <= lat; i++) {
      const th = (i / lat) * Math.PI / 2;
      for (let j = 0; j <= lon; j++) {
        const ph = j / lon * Math.PI * 2;
        const x = Math.cos(ph) * Math.sin(th), y = Math.cos(th), z = Math.sin(ph) * Math.sin(th);
        pos.push(x * r, y * r, z * r); nrm.push(x, y, z); uv.push(j / lon, i / lat);
      }
    }
    for (let i = 0; i < lat; i++) for (let j = 0; j < lon; j++) {
      const a = i * (lon + 1) + j, b = a + lon + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
    const m = new pc.Mesh(device); m.setPositions(pos); m.setNormals(nrm); m.setUvs(0, uv); m.setIndices(idx); m.update();
    return m;
  }
  {
    const lt = tex(X.latticeCanvas(HIGH ? 256 : 128), { repeat: true, srgb: false });
    const strut = std({ diffuse: C('#F4E2B8'), opacityMap: lt, opacityMapChannel: 'a', alphaTest: 0.45, diffuseMapTiling: new pc.Vec2(24, 8), opacityMapTiling: new pc.Vec2(24, 8), metalness: 0.6, gloss: 0.7, emissive: C('#3A2A10'), emissiveIntensity: 0.4 });
    strut.cull = pc.CULLFACE_NONE; strut.update();
    addMesh(hemisphere(DOME.r, HIGH ? 48 : 32, HIGH ? 16 : 12), strut, { pos: [DOME.x, H + 0.2, DOME.z], name: 'domeStruts' });
    const glass = std({ diffuse: C('#BFE3FF'), opacity: 0.1, blendType: pc.BLEND_NORMAL, depthWrite: false, gloss: 0.95, emissive: C('#9FD7FF'), emissiveIntensity: 0.12 });
    glass.cull = pc.CULLFACE_NONE; glass.update();
    addMesh(hemisphere(DOME.r - 0.06, 40, 12), glass, { pos: [DOME.x, H + 0.2, DOME.z], cast: false, name: 'domeGlass' });
  }
  // the live globe inside the dome
  const earthTilt = new pc.Entity('earthTilt'); earthTilt.setPosition(DOME.x, H + 3.6, DOME.z); earthTilt.setEulerAngles(68, 0, 12); app.root.addChild(earthTilt);
  const earth = new pc.Entity('earth'); earthTilt.addChild(earth); // tilted so the visitor below sees continents, not a pole
  const earthMat = std({ diffuse: C('#1F4FD8'), emissive: C('#1F4FD8'), emissiveIntensity: 0.35, gloss: 0.35 });
  addMesh(sphereMesh, earthMat, { parent: earth, scale: [3.6, 3.6, 3.6], cast: false, name: 'earthGlobe' });
  const atmo = std({ diffuse: new pc.Color(0, 0, 0), emissive: C('#7FC4FF'), emissiveIntensity: 0.7, useLighting: false, opacity: 0.07, blendType: pc.BLEND_ADDITIVE, depthWrite: false });
  addMesh(sphereMesh, atmo, { pos: [DOME.x, H + 3.6, DOME.z], scale: [4.0, 4.0, 4.0], cast: false, receive: false, name: 'earthAtmo' });
  const orbit = new pc.Entity('orbit'); orbit.setPosition(DOME.x, H + 3.6, DOME.z); orbit.setEulerAngles(18, 0, 8); app.root.addChild(orbit);
  addMesh(pc.Mesh.fromGeometry(device, new pc.TorusGeometry({ ringRadius: 5.2, tubeRadius: 0.035, segments: 96, sides: 8 })), glow('#9FD7FF', 2.2), { parent: orbit, cast: false });
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; addMesh(sphereMesh, glow(k % 2 ? '#F4C430' : '#EAF7FF', 4), { parent: orbit, pos: [Math.cos(a) * 5.2, 0, Math.sin(a) * 5.2], scale: [0.09, 0.09, 0.09], cast: false }); }
  omni([DOME.x, H + 1.0, DOME.z], '#9FD7FF', 0.8, 12);
  updaters.push((t) => { earth.setLocalEulerAngles(0, t * 6, 0); orbit.setLocalEulerAngles(18, -t * 9, 8); });

  // fountain under the dome
  {
    const basin = G.lathe(device, [[2.7, 0], [2.75, 0.5], [2.6, 0.62], [2.45, 0.58], [2.4, 0.2]], 48);
    addMesh(basin, wallDeep, { pos: [DOME.x, 0, DOME.z], name: 'basin' });
    addMesh(pc.Mesh.fromGeometry(device, new pc.CylinderGeometry({ radius: 2.42, height: 0.02, capSegments: 48 })), std({ diffuse: C('#1F6FD8'), emissive: C('#5FB8FF'), emissiveIntensity: 0.7, gloss: 0.95, opacity: 0.85, blendType: pc.BLEND_NORMAL }), { pos: [DOME.x, 0.46, DOME.z], cast: false, name: 'water' });
    const ped = G.lathe(device, [[0.5, 0], [0.36, 0.3], [0.26, 1.2], [0.5, 1.35], [0.12, 1.5]], 32);
    addMesh(ped, brass, { pos: [DOME.x, 0.4, DOME.z], name: 'jet' });
    addMesh(sphereMesh, glow('#9FD7FF', 3), { pos: [DOME.x, 2.05, DOME.z], scale: [0.18, 0.18, 0.18], cast: false });
    block(DOME.x - 2.8, DOME.x + 2.8, DOME.z - 2.8, DOME.z + 2.8, 0.4);
  }

  // ----------------------------------------------------------------- stalls along the west arcade
  const awnings = [['#E8562A', '#F4E2B8'], ['#1F4FD8', '#F4E2B8'], ['#1FA35B', '#F4E2B8'], ['#F4C430', '#7A4A24']].map((c) => {
    const t = tex(X.awningCanvas(128, 64, c));
    return std({ diffuseMap: t, gloss: 0.2, emissiveMap: t, emissive: new pc.Color(1, 1, 1), emissiveIntensity: 0.08 });
  });
  const goods = ['#E8562A', '#F4C430', '#1FA35B', '#1F4FD8', '#F7F9FF', '#9B5DE5'].map((c) => std({ diffuse: C(c), gloss: 0.5 }));
  const lanternGlow = glow('#FFC46B', 4);
  function lantern(x, y, z) {
    addMesh(sphereMesh, lanternGlow, { pos: [x, y, z], scale: [0.16, 0.2, 0.16], cast: false, name: 'lantern' });
    box(x, y + 0.24, z, 0.08, 0.1, 0.08, brass, { cast: false });
    box(x, y + 0.55, z, 0.015, 0.55, 0.015, brass, { cast: false });
  }
  const WEST = [25.2, 31.0, 36.8, 42.6];
  WEST.forEach((z, i) => {
    boxMM(-13.5, 0, z - 1.9, -12.6, 1.0, z + 1.9, wood, { name: 'stallCounter' });
    boxMM(-13.56, 1.0, z - 1.95, -12.54, 1.06, z + 1.95, brass);
    for (let k = 0; k < 5; k++) addMesh(boxMesh, goods[(i + k) % goods.length], { pos: [-13.05, 1.2, z - 1.5 + k * 0.75], scale: [0.36, 0.28 + (k % 3) * 0.08, 0.36], name: 'goods' });
    for (const s of [-1, 1]) box(-12.5, 2.7, z + s * 2.2, 0.12, 5.4, 0.12, brass, { name: 'stallPost' });
    addMesh(boxMesh, awnings[i % awnings.length], { pos: [-13.6, 5.25, z], rot: [0, 0, -14], scale: [3.0, 0.05, 4.5], name: 'awning' });
    lantern(-12.6, 4.4, z);
    omni([-13.4, 3.6, z], '#FFC88A', HIGH ? 0.7 : 0.6, 5);
    block(-15, -12.4, z - 2.3, z + 2.3, 0.45);
  });

  // ----------------------------------------------------------------- freestanding kiosks
  const KIOSKS = [[6.8, 27.4], [-6.8, 27.4], [6.8, 43.2], [-6.8, 43.2]];
  KIOSKS.forEach(([cx, cz], i) => {
    const s = Math.sign(cx);
    boxMM(cx + s * 1.08, 0, cz - 2.1, cx + s * 1.22, 4.3, cz + 2.1, wallDeep, { name: 'kioskBack' });
    boxMM(Math.min(cx - s * 1.2, cx - s * 0.7), 0, cz - 1.9, Math.max(cx - s * 1.2, cx - s * 0.7), 1.0, cz + 1.9, wood, { name: 'kioskCounter' });
    boxMM(Math.min(cx - s * 1.26, cx - s * 0.66), 1.0, cz - 1.95, Math.max(cx - s * 1.26, cx - s * 0.66), 1.06, cz + 1.95, brass);
    for (const dz of [-2.05, 2.05]) for (const dx of [-1.2, 1.15]) box(cx + s * dx, 2.3, cz + dz, 0.1, 4.6, 0.1, brass, { name: 'kioskPost' });
    addMesh(boxMesh, awnings[(i + 1) % awnings.length], { pos: [cx - s * 0.1, 4.75, cz], rot: [0, 0, s * 12], scale: [3.0, 0.05, 4.6], name: 'kioskAwning' });
    for (let k = 0; k < 4; k++) addMesh(sphereMesh, goods[(i * 2 + k) % goods.length], { pos: [cx - s * 0.95, 1.2, cz - 1.3 + k * 0.85], scale: [0.18, 0.16, 0.18], name: 'goods' });
    lantern(cx - s * 1.25, 3.7, cz);
    block(Math.min(cx - s * 1.3, cx + s * 1.25), Math.max(cx - s * 1.3, cx + s * 1.25), cz - 2.15, cz + 2.15, 0.4);
  });

  // ----------------------------------------------------------------- directory monolith near the entrance (opens the reading)
  {
    const mx = 5.0, mz = 23.8;
    boxMM(mx - 0.65, 0, mz - 0.3, mx + 0.65, 3.6, mz + 0.3, wallDeep, { name: 'monolith' });
    boxMM(mx - 0.7, 3.6, mz - 0.34, mx + 0.7, 3.7, mz + 0.34, brass);
    const c = X.makeCanvas(256, 640), g = c.getContext('2d');
    g.textAlign = 'center'; g.fillStyle = '#F4C430'; g.shadowColor = 'rgba(244,196,48,.6)'; g.shadowBlur = 12;
    g.font = '600 52px Georgia, serif';
    ['CASBAH', 'PLAZA', 'MALL'].forEach((w, k) => g.fillText(w, 128, 120 + k * 70));
    g.font = '500 20px system-ui, sans-serif';
    ['MARKET COURT', 'HORIZON ROTUNDA', 'EARTH DOME'].forEach((w, k) => g.fillText(w, 128, 380 + k * 44));
    g.beginPath(); g.arc(128, 560, 34, 0, Math.PI * 2); g.lineWidth = 4; g.strokeStyle = '#F4C430'; g.stroke();
    placed(quad(1.1, 2.75), emissiveCanvas(c, 2.0, { alpha: true }), [mx, 2.0, mz - 0.31], 180, [0, 0, 0], { cast: false, name: 'monolithSign' });
    block(mx - 0.65, mx + 0.65, mz - 0.3, mz + 0.3, 0.45);
    office.casbah.pick = aabbMM(mx - 0.75, 0, mz - 0.4, mx + 0.75, 3.8, mz + 0.4);
  }
  // great sign over the entrance on the court side, and a smaller one over the rotunda arch
  {
    const sc = X.signCanvas(CASBAH.sign, CASBAH.signSub, HIGH ? 1536 : 768, HIGH ? 384 : 192);
    addMesh(quad(9.6, 2.4), emissiveCanvas(sc, 2.2, { alpha: true }), { pos: [0, 10.8, R.z0 + 0.1], rot: [0, 0, 0], cast: false, name: 'casbahSign' });
    const rc = X.signCanvas('HORIZON ROTUNDA', '360\u00b0 ROOM', HIGH ? 1024 : 512, HIGH ? 256 : 128);
    placed(quad(4.4, 1.1), emissiveCanvas(rc, 2.2, { alpha: true }), [0, 5.3, R.z1 - 0.06], 180, [0, 0, 0], { cast: false, name: 'rotundaSign' });
    const fr = [{ c: [-2.2, 2.3, R.z1 - 0.06], s: [0.16, 4.6, 0.12] }, { c: [2.2, 2.3, R.z1 - 0.06], s: [0.16, 4.6, 0.12] }, { c: [0, 4.56, R.z1 - 0.06], s: [4.56, 0.16, 0.12] }];
    addMesh(G.mergedBoxes(device, fr), brass, { name: 'rotundaFrame' });
  }

  // court lighting: warm fills plus the sun through the dome and screens
  omni([0, 8.5, 26], '#FFE2B8', 1.4, 18);
  omni([0, 8.5, 45], '#FFE2B8', 1.3, 18);
  omni([-10, 6, 35], '#FFD29A', 0.8, 12);
  omni([10, 6, 35], '#FFD29A', 0.6, 12);
  chimes.push({ id: 'casbah', pos: [0, 3.4, 20.3], color: 'orange' }, { id: 'rotunda', pos: [0, 2.6, 50.3], color: 'light' });

  // ----------------------------------------------------------------- art: posters, night domes, atrium, stall banners
  const gallery = createGallery({ app, device, mat, std, addMesh, quadMesh: quad, glow, omni, aabbMM, mergedBoxes: G.mergedBoxes, HIGH });
  const near = ['casbah', 'rotunda'];
  CASBAH_POSTERS.forEach((a, i) => gallery.hang(a, { pos: [R.x0 + 0.005, 3.1, WEST[i]], yaw: 90, w: 1.5, style: 'lacquer', rooms: near, glowAmt: 0.3, lightColor: '#FFD9A8' }));
  gallery.hang(CASBAH_NIGHT[0], { pos: [-9.3, 4.6, R.z0 + 0.06], yaw: 0, w: 4.6, style: 'gilded', rooms: near, glowAmt: 0.34 });
  gallery.hang(CASBAH_NIGHT[1], { pos: [9.3, 4.6, R.z0 + 0.06], yaw: 0, w: 4.6, style: 'gilded', rooms: near, glowAmt: 0.34 });
  gallery.hang(CASBAH_NIGHT[2], { pos: [-8.5, 3.4, R.z1 - 0.005], yaw: 180, w: 4.4, style: 'gilded', rooms: near, glowAmt: 0.34 });
  gallery.hang(CASBAH_ATRIUM[0], { pos: [8.5, 3.4, R.z1 - 0.005], yaw: 180, w: 4.4, style: 'gilded', rooms: near, glowAmt: 0.34 });
  KIOSKS.forEach(([cx, cz], i) => {
    const s = Math.sign(cx);
    gallery.hang(CASBAH_STALLS[i], { pos: [cx + s * 1.075, 2.75, cz], yaw: s > 0 ? -90 : 90, w: 3.5, style: 'lacquer', rooms: near, glowAmt: 0.34, light: false });
  });
  for (const pk of gallery.picks) pick.push(pk);
  updaters.push((t, dt, room) => gallery.update(t, dt, room));

  // the globe's texture is drawn the first time the visitor reaches the wing, so the hall's first load is unchanged
  gallery.whenNear(near, () => setTimeout(() => {
    const et = tex(X.earthCanvas(HIGH ? 1024 : 512, HIGH ? 512 : 256));
    earthMat.diffuse = new pc.Color(1, 1, 1); earthMat.diffuseMap = et; earthMat.emissive = new pc.Color(1, 1, 1); earthMat.emissiveMap = et; earthMat.emissiveIntensity = 0.42; earthMat.diffuse = new pc.Color(0.55, 0.55, 0.55); earthMat.update();
  }, 30));

  // ----------------------------------------------------------------- the Horizon Rotunda: a 360 degree panorama room
  const RR = ROOMS.rotunda, PC = { x: 0, y: EYE, z: 61, r: 7 };
  boxMM(-2.8, -0.3, R.z1 + T, 2.8, 0, 55, wallDeep, { name: 'passageFloor', cast: false });
  boxMM(-2.8, 0, R.z1 + T, -2.2, 4.9, 54.6, wallMat); boxMM(2.2, 0, R.z1 + T, 2.8, 4.9, 54.6, wallMat);
  boxMM(-2.8, 4.5, R.z1 + T, 2.8, 4.9, 54.6, wallDeep);
  const panoMat = new pc.StandardMaterial();
  panoMat.diffuse = new pc.Color(0, 0, 0); panoMat.useLighting = false; panoMat.useFog = false;
  panoMat.emissive = C('#0E3A44'); panoMat.emissiveIntensity = 1; panoMat.cull = pc.CULLFACE_NONE; panoMat.update();
  {
    // sphere seen from inside: longitude grows to the visitor's right, so the panorama is not mirrored
    const lon = HIGH ? 96 : 64, lat = HIGH ? 48 : 32, pos = [], nrm = [], uv = [], idx = [];
    for (let i = 0; i <= lat; i++) {
      const th = i / lat * Math.PI;
      for (let j = 0; j <= lon; j++) {
        const ph = j / lon * Math.PI * 2;
        const x = Math.cos(ph) * Math.sin(th), y = Math.cos(th), z = Math.sin(ph) * Math.sin(th);
        pos.push(x * PC.r, y * PC.r, z * PC.r); nrm.push(-x, -y, -z); uv.push(j / lon, i / lat);
      }
    }
    for (let i = 0; i < lat; i++) for (let j = 0; j < lon; j++) { const a = i * (lon + 1) + j, b = a + lon + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const m = new pc.Mesh(device); m.setPositions(pos); m.setNormals(nrm); m.setUvs(0, uv); m.setIndices(idx); m.update();
    // turn it so the panorama's centre (u = 0.5) faces the visitor walking in (+z)
    addMesh(m, panoMat, { pos: [PC.x, PC.y, PC.z], rot: [0, 90, 0], cast: false, receive: false, name: 'panorama' });
  }
  gallery.whenNear(near, () => gallery.loadItem(CASBAH_PANORAMA, (t) => { panoMat.emissive = new pc.Color(1, 1, 1); panoMat.emissiveMap = t; panoMat.emissiveIntensity = 1.0; panoMat.update(); }));
  office.rotunda.pick = aabbMM(-3, 0.3, RR.z1 - 1.4, 3, 4, RR.z1 - 0.4);

  office.casbah.view = { pos: [0, EYE, 24.2], look: [0, 5.2, 44] };
  office.casbah.khephra = [2.4, 3.0, 27.6];
  office.rotunda.view = { pos: [0, EYE, 59.6], look: [0, 2.0, 68] };
  office.rotunda.khephra = [1.4, 2.4, 60.4];
  for (const o of Object.values(office)) pick.push({ kind: 'office', obj: o, aabb: o.pick });

  return {
    office, obstacles, pick, chimes, gallery,
    update: (t, dt, room) => { for (const u of updaters) u(t, dt, room); },
    art: { pending: () => gallery.pending(), failed: () => gallery.failed(), loaded: () => gallery.loadedCount() }
  };
}
