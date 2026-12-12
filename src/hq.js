// The SmoknMirrorzACTpublishing.NFT Headquarters Offices wing: corridor + five offices, all built in code.
import * as pc from 'playcanvas';
import * as G from './geo.js';
import * as T from './textures.js';
import * as H from './hq-textures.js';
import { ROOMS, DOORS } from './nav.js';
import { OFFICES, HQ } from './hq-content.js';
import { MOTTO_STACK, PLAQUE } from './content.js';
import { buildDirtttNapStudio, BOOTH_WINDOW } from './rooms/dirttt-nap-radio/studio.js';
import { createGallery } from './rooms/dirttt-nap-radio/frames.js';
import { FOUNDER_ART, CORRIDOR_ART, TERMINAL_ART, FOUNDER_PORTRAITS, FOUNDER_NAMEPLATE } from './hq-art.js';

export function buildHQ(ctx) {
  const { app, device, mat, std, hex, addMesh, box, boxMM, omni, boxMesh, sphereMesh, PALETTE, HIGH, EYE, aabbMM, vaultMat, tex } = ctx;
  const P = PALETTE;
  const updaters = [];
  const office = {};
  for (const o of OFFICES) office[o.id] = { ...o };
  const obstacles = []; // { x0, x1, z0, z1 } boxes the visitor cannot walk into (already padded)
  const pick = [];
  const chimes = [];
  const C = (h) => hex(h);
  const glow = (color, intensity = 3, extra = {}) => std({ diffuse: new pc.Color(0, 0, 0), emissive: C(color), emissiveIntensity: intensity, useLighting: false, ...extra });
  const additive = (color, intensity = 1, opacity = 0.4) => std({ diffuse: new pc.Color(0, 0, 0), emissive: C(color), emissiveIntensity: intensity, useLighting: false, opacity, blendType: pc.BLEND_ADDITIVE, depthWrite: false });
  const canvasTex = (c, opts = {}) => T.toTexture(device, c, opts);
  const emissiveCanvasMat = (c, intensity = 1.5, { additiveBlend = false, alpha = false, mips = true } = {}) => {
    const t = canvasTex(c, { mips });
    const m = new pc.StandardMaterial();
    m.diffuse = new pc.Color(0, 0, 0); m.useLighting = false;
    m.emissiveMap = t; m.emissive = new pc.Color(1, 1, 1); m.emissiveIntensity = intensity;
    if (alpha) { m.opacityMap = t; m.opacityMapChannel = 'a'; m.blendType = pc.BLEND_ADDITIVEALPHA; m.depthWrite = false; }
    else if (additiveBlend) { m.blendType = pc.BLEND_ADDITIVE; m.depthWrite = false; }
    m.update();
    m._tex = t;
    return m;
  };
  const cyl = (r, h, segs = 24) => pc.Mesh.fromGeometry(device, new pc.CylinderGeometry({ radius: r, height: h, heightSegments: 1, capSegments: segs }));
  const torus = (R, r, segs = 48) => pc.Mesh.fromGeometry(device, new pc.TorusGeometry({ ringRadius: R, tubeRadius: r, segments: segs, sides: 12 }));
  const cone = (r0, r1, h) => pc.Mesh.fromGeometry(device, new pc.ConeGeometry({ baseRadius: r0, peakRadius: r1, height: h, capSegments: 24 }));
  // place a mesh at pos, turned by yaw (Y) on a parent, then pitch/roll locally
  function placed(mesh, material, pos, yaw = 0, local = [0, 0, 0], scale = [1, 1, 1], opts = {}) {
    const root = new pc.Entity('placed'); root.setPosition(...pos); root.setEulerAngles(0, yaw, 0); app.root.addChild(root);
    const e = addMesh(mesh, material, { parent: root, rot: local, scale, ...opts });
    return { root, e };
  }
  const quadMesh = (w, h) => G.quad(device, w, h);
  const block = (x0, x1, z0, z1, pad = 0.55) => obstacles.push({ x0: x0 - pad, x1: x1 + pad, z0: z0 - pad, z1: z1 + pad });

  // ----------------------------------------------------------------- walls with openings
  // Wall slab across x (thin in z) from xa..xb at z0..z1, height H, with openings [{ c, hw, h }] along x.
  function wallAlongX(xa, xb, z0, z1, H, openings, material) {
    let cur = xa;
    for (const o of [...openings].sort((a, b) => a.c - b.c)) {
      if (o.c - o.hw > cur) boxMM(cur, 0, z0, o.c - o.hw, H, z1, material, { name: 'wall' });
      boxMM(o.c - o.hw, o.h, z0, o.c + o.hw, H, z1, material, { name: 'lintel' });
      cur = o.c + o.hw;
    }
    if (xb > cur) boxMM(cur, 0, z0, xb, H, z1, material, { name: 'wall' });
  }
  // Wall slab along z (thin in x) from za..zb at x0..x1, openings along z.
  function wallAlongZ(za, zb, x0, x1, H, openings, material) {
    let cur = za;
    for (const o of [...openings].sort((a, b) => a.c - b.c)) {
      if (o.c - o.hw > cur) boxMM(x0, 0, cur, x1, H, o.c - o.hw, material, { name: 'wall' });
      boxMM(x0, o.h, o.c - o.hw, x1, H, o.c + o.hw, material, { name: 'lintel' });
      if (o.y0) boxMM(x0, 0, o.c - o.hw, x1, o.y0, o.c + o.hw, material, { name: 'sill' });
      cur = o.c + o.hw;
    }
    if (zb > cur) boxMM(x0, 0, cur, x1, H, zb, material, { name: 'wall' });
  }
  // Arch dressing for an opening: frame + spandrels on both faces. yaw 0 = wall across x, 90 = wall along z.
  function archDress(pos, yaw, hw, h, thickness, fillMat, frameMat, glowColor) {
    const jamb = h - hw;
    const root = new pc.Entity('arch'); root.setPosition(...pos); root.setEulerAngles(0, yaw, 0); app.root.addChild(root);
    const sp = G.spandrel(device, hw, jamb);
    for (const s of [-1, 1]) addMesh(sp, fillMat, { parent: root, pos: [0, 0, s * (thickness / 2 + 0.002)], name: 'spandrel' });
    const frame = G.sweep(device, G.archPath(hw - 0.12, jamb, 32), 0.24, thickness + 0.14);
    addMesh(frame, frameMat, { parent: root, name: 'archFrame' });
    if (glowColor) {
      const g = G.sweep(device, G.archPath(hw - 0.1, jamb, 32), 0.05, 0.03);
      const gm = glow(glowColor, 3.2);
      for (const s of [-1, 1]) addMesh(g, gm, { parent: root, pos: [0, 0, s * (thickness / 2 + 0.085)], cast: false, name: 'archGlow' });
    }
    return root;
  }

  // ----------------------------------------------------------------- shared materials
  const fillMat = std({ diffuseMap: tex.marbleSoft, diffuseMapTiling: new pc.Vec2(1, 1), diffuse: C('#EEF3FF'), gloss: 0.45 });
  fillMat.cull = pc.CULLFACE_NONE; fillMat.update();
  const polished = (tiles, tint = '#FFFFFF', gloss = 0.86) => std({ diffuseMap: tex.marbleTile, diffuseMapTiling: new pc.Vec2(tiles[0], tiles[1]), diffuse: C(tint), gloss, metalness: 0 });
  const lacquer = (color, gloss = 0.55, amb = 1) => std({ diffuse: C(color), gloss, metalness: 0, ambient: new pc.Color(amb, amb, amb) });

  // ----------------------------------------------------------------- corridor
  const CR = ROOMS.corridor;
  const CH = 7; // wall height before the vault springs
  const corrFloor = polished([2, 10.5]);
  boxMM(-4.6, -0.3, -80.6, 4.6, 0, -37.0, corrFloor, { name: 'corrFloor', cast: false });
  boxMM(-3.05, 0, -37.62, 3.05, 0.035, -36.98, mat.saffron, { name: 'hqThreshold' });
  // runner: two light-blue lines with branches to every office door in its colour
  const lineMat = glow(P.light, 2.4);
  for (const s of [-1, 1]) boxMM(s * 1.05 - 0.035, 0.002, -79.4, s * 1.05 + 0.035, 0.012, -37.7, lineMat, { cast: false, name: 'runner' });
  const officeDoors = DOORS.filter((d) => d.id !== 'hq' && office[d.id]); // HQ wing doors only
  for (const d of officeDoors) {
    const o = office[d.id];
    const m = glow(P[o.color], 2.8);
    if (d.id === 'founder') { boxMM(-1.05, 0.002, -79.9, 1.05, 0.012, -79.4, m, { cast: false }); continue; }
    const zc = (d.z0 + d.z1) / 2, s = Math.sign(d.x0);
    boxMM(Math.min(s * 1.05, s * 4.0), 0.002, zc - 0.05, Math.max(s * 1.05, s * 4.0), 0.012, zc + 0.05, m, { cast: false, name: 'branch' });
    // floor medallion in front of each door
    addMesh(sphereMesh, m, { pos: [s * 2.6, 0.0, zc], scale: [0.22, 0.02, 0.22], cast: false, name: 'medallion' });
  }
  // side walls with door openings
  const doorAt = (id) => DOORS.find((d) => d.id === id);
  for (const s of [-1, 1]) {
    const ids = s < 0 ? ['dynasty', 'terminal'] : ['radio', 'tokenlab'];
    const openings = ids.map((id) => { const d = doorAt(id); return { c: (d.z0 + d.z1) / 2, hw: (d.z1 - d.z0) / 2, h: d.h }; });
    if (s > 0) openings.push(BOOTH_WINDOW);
    const x0 = s < 0 ? -4.6 : 4, x1 = s < 0 ? -4 : 4.6;
    wallAlongZ(-80, -37.6, x0, x1, CH, openings, mat.wall);
    // wainscot on the corridor face
    const xf = s * 4;
    let cur = -80;
    for (const o of [...openings].sort((a, b) => a.c - b.c)) {
      boxMM(xf - s * 0.05, 0, cur, xf, 1.1, o.c - o.hw, mat.royal, { name: 'wainscot' });
      boxMM(xf - s * 0.07, 1.1, cur, xf, 1.17, o.c - o.hw, mat.saffron, { name: 'wainscotTrim' });
      cur = o.c + o.hw;
    }
    boxMM(xf - s * 0.05, 0, cur, xf, 1.1, -37.6, mat.royal, { name: 'wainscot' });
    boxMM(xf - s * 0.07, 1.1, cur, xf, 1.17, -37.6, mat.saffron, { name: 'wainscotTrim' });
    // cornice where the vault springs
    boxMM(xf - s * 0.22, CH - 0.25, -80, xf, CH, -37.6, mat.saffron, { name: 'cornice' });
    for (const id of ids) {
      const d = doorAt(id), zc = (d.z0 + d.z1) / 2, o = office[id];
      archDress([s * 4.3, 0, zc], 90, (d.z1 - d.z0) / 2, d.h, 0.6, fillMat, mat.saffron, P[o.color]);
      // keystone gem + label over the door, facing into the corridor
      addMesh(sphereMesh, glow(P[o.color], 5), { pos: [s * 3.92, d.h + 0.12, zc], scale: [0.14, 0.14, 0.14], cast: false, name: 'gem' });
      const lc = T.labelCanvas(o.short.toUpperCase(), P[o.color], HIGH ? 1024 : 512, HIGH ? 192 : 96);
      const lm = emissiveCanvasMat(lc, 3.0, { alpha: true });
      placed(quadMesh(4.4, 4.4 * lc.height / lc.width), lm, [s * 3.96, d.h + 0.95, zc], s < 0 ? 90 : -90, [0, 0, 0], [1, 1, 1], { cast: false });
      const dl = omni([s * 3.0, 3.6, zc], o.color === 'orange' ? '#FFC08A' : P[o.color], 0.45, 5);
      office[id].doorLight = dl;
      chimes.push({ id, pos: [s * 4.0, 2.4, zc], color: o.color });
    }
    // pilasters and sconces between doors
    for (const z of [-39.2, -43.2, -50.8, -56.5, -62.2, -69.8, -78.4]) {
      if (s > 0 && Math.abs(z - BOOTH_WINDOW.c) < BOOTH_WINDOW.hw + 0.5) continue;
      boxMM(xf - s * 0.28, 0, z - 0.3, xf, CH - 0.25, z + 0.3, mat.marble, { name: 'pilaster' });
      boxMM(xf - s * 0.34, 3.9, z - 0.18, xf - s * 0.28, 4.3, z + 0.18, mat.saffron, { name: 'sconce' });
      addMesh(sphereMesh, mat.glowSaffron, { pos: [xf - s * 0.42, 4.42, z], scale: [0.11, 0.11, 0.11], cast: false, name: 'sconceFlame' });
    }
  }
  // north end of the corridor = south wall of the Founder's Office, one slab across both
  {
    const d = doorAt('founder');
    wallAlongX(-10.5, 10.5, -80.6, -80, 11.6, [{ c: 0, hw: 2, h: d.h }], mat.wall);
    archDress([0, 0, -80.3], 0, 2, d.h, 0.6, fillMat, mat.saffron, P.saffron);
    addMesh(sphereMesh, glow(P.saffron, 5), { pos: [0, d.h + 0.14, -79.92], scale: [0.18, 0.18, 0.18], cast: false });
    const sc = H.signCanvas(HQ.name, HQ.wing.toUpperCase(), P.saffron, HIGH ? 1536 : 768, HIGH ? 384 : 192);
    const sm = emissiveCanvasMat(sc, 2.6, { alpha: true });
    addMesh(quadMesh(7.2, 1.8), sm, { pos: [0, 8.35, -79.94], cast: false, name: 'hqSign' });
    chimes.push({ id: 'founder', pos: [0, 2.6, -79.9], color: 'saffron' });
  }
  // vault, ribs, roof
  const cVault = addMesh(G.vault(device, 4, -37.6, -80, 32, 16, 6), vaultMat, { pos: [0, CH, 0], name: 'corrVault' });
  void cVault;
  const ribMesh = G.sweep(device, G.semicirclePath(3.9, 32), 0.3, 0.36);
  for (const z of [-38.0, -47, -56.5, -66, -79.6]) addMesh(ribMesh, mat.saffron, { pos: [0, CH, z], name: 'corrRib' });
  boxMM(-4.9, CH + 4.2, -80.6, 4.9, CH + 4.7, -37.0, mat.royalDeep, { name: 'corrRoof' });
  for (const s of [-1, 1]) boxMM(s * 4.0, CH, -80.6, s * 4.9, CH + 4.5, -37.0, mat.royalDeep, { name: 'corrRoofFill' });
  // corridor lights
  for (const z of [-40.5, -51.5, -61, -71, -77.5]) omni([0, 5.6, z], '#FFE9C8', 1.5, 12);
  omni([0, 9.5, -60], '#EAF4FF', 0.8, 16);

  // ----------------------------------------------------------------- office shell
  function shell(id, { floorMat, wallMat, ceilMat, corridorSide, windows = [], eastOpenings = null }) {
    const r = ROOMS[id], t = 0.5;
    boxMM(r.x0 - t, -0.3, r.z0 - t, r.x1 + t, 0, r.z1 + t, floorMat, { name: id + 'Floor', cast: false });
    boxMM(r.x0 - t, r.h, r.z0 - t, r.x1 + t, r.h + 0.3, r.z1 + t, ceilMat, { name: id + 'Ceil' });
    if (corridorSide !== 'west') boxMM(r.x0 - t, 0, r.z0 - t, r.x0, r.h, r.z1 + t, wallMat, { name: id + 'W' });
    if (corridorSide !== 'east') {
      if (eastOpenings) wallAlongZ(r.z0 - t, r.z1 + t, r.x1, r.x1 + t, r.h, eastOpenings, wallMat);
      else boxMM(r.x1, 0, r.z0 - t, r.x1 + t, r.h, r.z1 + t, wallMat, { name: id + 'E' });
    }
    boxMM(r.x0, 0, r.z0 - t, r.x1, r.h, r.z0, wallMat, { name: id + 'N' });
    if (corridorSide !== 'south') boxMM(r.x0, 0, r.z1, r.x1, r.h, r.z1 + t, wallMat, { name: id + 'S' });
    // inner facing of the shared corridor wall, in this room's finish
    if (corridorSide === 'east' || corridorSide === 'west') {
      const d = doorAt(id), zc = (d.z0 + d.z1) / 2, hw = (d.z1 - d.z0) / 2;
      const xf = corridorSide === 'east' ? r.x1 : r.x0, s = corridorSide === 'east' ? -1 : 1;
      const xa = Math.min(xf, xf + s * 0.04), xb = Math.max(xf, xf + s * 0.04);
      wallAlongZ(r.z0, r.z1, xa, xb, r.h, [{ c: zc, hw, h: d.h }, ...windows], wallMat);
    }
    return r;
  }
  function ceilingPanels(r, color, intensity, n = 2) {
    const m = glow(color, intensity);
    const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, w = (r.x1 - r.x0) * 0.6, d = (r.z1 - r.z0) * 0.6;
    for (let i = 0; i < n; i++) {
      const z = cz - d / 2 + (d / n) * (i + 0.5);
      boxMM(cx - w / 2, r.h - 0.03, z - d / n * 0.18, cx + w / 2, r.h, z + d / n * 0.18, m, { cast: false, name: 'ceilPanel' });
    }
  }
  function bookcase(x0, x1, z0, z1, yaw, h = 2.6) {
    const frame = mat.royalDeep;
    boxMM(x0, 0, z0, x1, h, z1, frame, { name: 'bookcase' });
    const w = Math.max(x1 - x0, z1 - z0);
    const bc = H.bookSpinesCanvas(HIGH ? 512 : 256, HIGH ? 512 : 256);
    const bm = std({ diffuseMap: canvasTex(bc), gloss: 0.35, emissiveMap: canvasTex(bc), emissive: new pc.Color(1, 1, 1), emissiveIntensity: 0.12 });
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const off = 0.5 * Math.min(x1 - x0, z1 - z0) + 0.01;
    const rad = yaw * Math.PI / 180;
    placed(quadMesh(w - 0.16, h - 0.2), bm, [cx + Math.sin(rad) * off, h / 2, cz + Math.cos(rad) * off], yaw, [0, 0, 0], [1, 1, 1], { cast: false });
  }

  // ================================================================= 1. Dynasty Blueprint Office
  {
    const id = 'dynasty';
    const r = shell(id, {
      floorMat: polished([3, 3.5], '#FFFFFF', 0.8),
      wallMat: lacquer('#13643B', 0.5, 0.55),
      ceilMat: lacquer('#F3F7FF', 0.3, 0.7),
      corridorSide: 'east'
    });
    ceilingPanels(r, '#FFF1D0', 1.6, 2);
    // money-green rug and the blueprint table
    boxMM(-13.9, 0, -50.2, -7.6, 0.02, -43.8, lacquer('#0E5A33', 0.1, 0.45), { cast: false, name: 'rug' });
    const tx0 = -12.0, tx1 = -9.2, tz0 = -49.0, tz1 = -45.0, ty = 0.92;
    for (const [x, z] of [[tx0 + 0.2, tz0 + 0.2], [tx1 - 0.2, tz0 + 0.2], [tx0 + 0.2, tz1 - 0.2], [tx1 - 0.2, tz1 - 0.2]]) box(x, 0.42, z, 0.16, 0.84, 0.16, mat.saffron, { name: 'leg' });
    boxMM(tx0, 0.82, tz0, tx1, ty, tz1, mat.royalDeep, { name: 'tableTop' });
    boxMM(tx0 - 0.04, 0.8, tz0 - 0.04, tx1 + 0.04, 0.84, tz1 + 0.04, mat.saffron, { name: 'tableEdge' });
    const bp = emissiveCanvasMat(H.blueprintCanvas(HIGH ? 1024 : 512, HIGH ? 704 : 352), 1.25);
    const bpRoot = new pc.Entity('bp'); bpRoot.setPosition((tx0 + tx1) / 2, ty + 0.004, (tz0 + tz1) / 2); bpRoot.setEulerAngles(0, 90, 0); app.root.addChild(bpRoot);
    addMesh(quadMesh(tz1 - tz0 - 0.1, (tz1 - tz0 - 0.1) * 704 / 1024), bp, { parent: bpRoot, rot: [-90, 0, 0], cast: false, name: 'blueprint' });
    // hologram: the eight-level hierarchy, slowly turning
    const holo = new pc.Entity('holo'); holo.setPosition(-10.6, 1.3, -47); app.root.addChild(holo);
    const hm = additive(P.green, 1.4, 0.22), hm2 = additive(P.saffron, 1.6, 0.3);
    for (let i = 0; i < 8; i++) {
      const s = 1.1 - i * 0.12;
      addMesh(boxMesh, i % 2 ? hm2 : hm, { parent: holo, pos: [0, i * 0.15, 0], scale: [s, 0.08, s], cast: false, receive: false, name: 'tier' });
    }
    addMesh(sphereMesh, mat.glowSaffron, { parent: holo, pos: [0, 1.3, 0], scale: [0.09, 0.09, 0.09], cast: false });
    omni([-10.6, 2.4, -47], '#BFF5D6', 0.5, 5);
    updaters.push((t) => { holo.setLocalEulerAngles(0, t * 12, 0); holo.setLocalPosition(-10.6, 1.3 + Math.sin(t * 0.9) * 0.04, -47); });
    // banker's lamps
    for (const [x, z] of [[tx0 + 0.35, tz0 + 0.3], [tx0 + 0.35, tz1 - 0.3]]) {
      box(x, ty + 0.2, z, 0.04, 0.4, 0.04, mat.saffron);
      addMesh(sphereMesh, glow('#1FA35B', 1.6), { pos: [x + 0.12, ty + 0.42, z], scale: [0.2, 0.07, 0.11], cast: false });
    }
    omni([tx0 + 0.6, ty + 0.9, (tz0 + tz1) / 2], '#FFE2A8', 1.2, 5);
    // the vault door on the north wall
    const vault = new pc.Entity('vaultDoor'); vault.setPosition(-11.6, 2.35, r.z0 + 0.16); app.root.addChild(vault);
    addMesh(cyl(1.75, 0.22, 48), mat.saffron, { parent: vault, rot: [90, 0, 0], name: 'vaultDisc' });
    addMesh(torus(1.45, 0.07), mat.orange, { parent: vault, rot: [90, 0, 0], pos: [0, 0, 0.13], name: 'vaultRing' });
    const wheel = new pc.Entity('wheel'); wheel.setLocalPosition(0, 0, 0.26); vault.addChild(wheel);
    for (let k = 0; k < 3; k++) addMesh(boxMesh, mat.saffron, { parent: wheel, rot: [0, 0, k * 60], scale: [1.5, 0.08, 0.08], name: 'spoke' });
    addMesh(torus(0.72, 0.05), mat.saffron, { parent: wheel, rot: [90, 0, 0], name: 'wheelRim' });
    addMesh(sphereMesh, mat.glowSaffron, { parent: wheel, scale: [0.14, 0.14, 0.08], cast: false });
    const bolts = [];
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; bolts.push({ c: [Math.cos(a) * 1.6, Math.sin(a) * 1.6, 0.13], s: [0.09, 0.09, 0.06] }); }
    addMesh(G.mergedBoxes(device, bolts), mat.orange, { parent: vault, name: 'bolts' });
    updaters.push((t) => wheel.setLocalEulerAngles(0, 0, Math.sin(t * 0.25) * 40));
    // the dynasty sign on the west wall, bookcases and a reading chair
    const sc = H.signCanvas('THE DIGITAL DYNASTY', 'INSPIRED BY CHICAGO CRYPTO BLOCKCHAIN BULLY', P.saffron, HIGH ? 1536 : 768, HIGH ? 384 : 192);
    placed(quadMesh(6.4, 1.6), emissiveCanvasMat(sc, 2.2, { alpha: true }), [r.x0 + 0.03, 4.6, -47], 90, [0, 0, 0], [1, 1, 1], { cast: false });
    boxMM(r.x0, 3.55, -50.6, r.x0 + 0.06, 3.6, -43.4, mat.saffron);
    bookcase(r.x0, r.x0 + 0.55, -52.8, -49.8, 90);
    bookcase(r.x0, r.x0 + 0.55, -44.2, -41.2, 90);
    bookcase(-15.6, -11.6, r.z1 - 0.55, r.z1, 180);
    block(r.x0, r.x0 + 0.55, -52.8, -49.8); block(r.x0, r.x0 + 0.55, -44.2, -41.2); block(-15.6, -11.6, r.z1 - 0.55, r.z1);
    // partner's chair at the head of the table
    boxMM(-13.3, 0.42, -47.4, -12.8, 0.52, -46.6, lacquer('#1F4FD8', 0.4, 0.8));
    boxMM(-13.45, 0.42, -47.4, -13.3, 1.3, -46.6, lacquer('#1F4FD8', 0.4, 0.8));
    box(-13.05, 0.21, -47, 0.08, 0.42, 0.08, mat.saffron);
    omni([-10.6, 5.6, -47], '#E9FFF2', 1.6, 14);
    omni([-6.4, 4, -42], '#FFE6B8', 0.7, 9);
    block(tx0, tx1, tz0, tz1, 0.5); block(-13.5, -12.8, -47.4, -46.6, 0.4);
    office[id].pick = aabbMM(tx0 - 0.2, 0, tz0 - 0.2, tx1 + 0.2, 3.2, tz1 + 0.2);
    office[id].view = { pos: [-6.7, EYE, -47], look: [-10.4, 0.9, -47] };
    office[id].khephra = [-9.0, 2.5, -45.4];
  }

  // ================================================================= 2. DIRTTT NAP RADIO studio (own module)
  const studio = buildDirtttNapStudio({
    app, device, mat, std, hex, addMesh, box, boxMM, omni, boxMesh, sphereMesh, HIGH, EYE, aabbMM,
    shell, ceilingPanels, placed, quadMesh, glow, emissiveCanvasMat, cyl, torus, lacquer, canvasTex, block,
    mergedBoxes: G.mergedBoxes, makeCanvas: T.makeCanvas, organDoor: true
  }, 'radio');
  office.radio.pick = studio.pick; office.radio.view = studio.view; office.radio.khephra = studio.khephra;
  office.radio.newsroomHref = studio.newsroomHref;
  updaters.push(studio.update);

  // ================================================================= 3. Agentic Command Terminal
  let termCanvas = null, termMat = null;
  {
    const id = 'terminal';
    const grid = canvasTex(H.gridCanvas(HIGH ? 256 : 128), { repeat: true });
    const floor = std({ diffuse: C('#0B2370'), gloss: 0.7, emissiveMap: grid, emissiveMapTiling: new pc.Vec2(12.4, 14), emissive: C(P.light), emissiveIntensity: 0.55, ambient: new pc.Color(0.4, 0.4, 0.45) });
    const r = shell(id, {
      floorMat: floor,
      wallMat: lacquer('#0F2E8C', 0.35, 0.35),
      ceilMat: lacquer('#0B2370', 0.3, 0.3),
      corridorSide: 'east'
    });
    ceilingPanels(r, P.light, 1.0, 3);
    // curved screen wall
    termCanvas = T.makeCanvas(HIGH ? 2048 : 1024, HIGH ? 640 : 320);
    H.drawTerminal(termCanvas, 24);
    termMat = emissiveCanvasMat(termCanvas, 1.7, { mips: false });
    const sroot = new pc.Entity('screenRoot'); sroot.setPosition(-9.4, 0, -66); app.root.addChild(sroot);
    addMesh(G.curvedPanel(device, 5.0, 1.62, 1.0, 4.4, 48), termMat, { parent: sroot, cast: false, name: 'screen' });
    addMesh(G.curvedPanel(device, 5.08, 1.7, 0.85, 4.55, 48), mat.royalDeep, { parent: sroot, name: 'screenBack' });
    addMesh(G.curvedPanel(device, 4.98, 1.66, 4.42, 4.5, 48), glow(P.saffron, 3), { parent: sroot, cast: false, name: 'trimTop' });
    addMesh(G.curvedPanel(device, 4.98, 1.66, 0.9, 0.98, 48), glow(P.light, 3), { parent: sroot, cast: false, name: 'trimBot' });
    // console desk and keyboard
    boxMM(-12.2, 0, -67.7, -11.2, 0.86, -64.3, mat.royalDeep, { name: 'console' });
    boxMM(-12.25, 0.86, -67.75, -11.15, 0.92, -64.25, mat.saffron);
    const keys = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 22; j++) keys.push({ c: [-11.95 + i * 0.12, 0.94, -66.7 + j * 0.09], s: [0.09, 0.02, 0.07] });
    addMesh(G.mergedBoxes(device, keys), glow(P.light, 1.6), { cast: false, name: 'keys' });
    boxMM(-11.5, 0.92, -65.2, -11.3, 1.25, -64.6, glow(P.saffron, 1.4), { cast: false });
    // operator chair
    boxMM(-10.4, 0.45, -66.4, -9.7, 0.55, -65.6, lacquer('#1F4FD8', 0.4, 0.7));
    boxMM(-9.75, 0.45, -66.4, -9.6, 1.3, -65.6, lacquer('#1F4FD8', 0.4, 0.7));
    box(-10.05, 0.22, -66, 0.08, 0.45, 0.08, mat.saffron);
    // server racks with blinking LEDs
    const ledTex = canvasTex(H.ledCanvas(128, 256), { repeat: true });
    const ledA = std({ diffuse: new pc.Color(0, 0, 0), emissiveMap: ledTex, emissive: new pc.Color(1, 1, 1), emissiveIntensity: 2.2, useLighting: false });
    const ledB = std({ diffuse: new pc.Color(0, 0, 0), emissiveMap: ledTex, emissive: new pc.Color(1, 1, 1), emissiveIntensity: 2.2, useLighting: false, emissiveMapOffset: new pc.Vec2(0.37, 0.21) });
    let k = 0;
    for (const zf of [r.z0, r.z1]) {
      const s = zf === r.z0 ? 1 : -1;
      for (const x of [-15.6, -14.5, -13.4]) {
        boxMM(x - 0.48, 0, Math.min(zf, zf + s * 1.0), x + 0.48, 2.4, Math.max(zf, zf + s * 1.0), mat.royalDeep, { name: 'rack' });
        placed(quadMesh(0.8, 2.1), (k++ % 2) ? ledA : ledB, [x, 1.25, zf + s * 1.005], s > 0 ? 0 : 180, [0, 0, 0], [1, 1, 1], { cast: false });
      }
      block(-16.1, -12.9, Math.min(zf, zf + s * 1.0), Math.max(zf, zf + s * 1.0), 0.45);
    }
    // five agent orbs orbiting above the console
    const orbs = new pc.Entity('orbs'); orbs.setPosition(-11.7, 2.6, -66); app.root.addChild(orbs);
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2;
      addMesh(sphereMesh, i === 2 ? mat.glowSaffron : mat.glowLight, { parent: orbs, pos: [Math.cos(a) * 0.75, Math.sin(a * 2) * 0.1, Math.sin(a) * 0.75], scale: [0.07, 0.07, 0.07], cast: false });
    }
    let acc = 0, blink = 0;
    const rate = HIGH ? 1 / 12 : 1 / 6;
    updaters.push((t, dt, room) => {
      const here = room === 'terminal' || room === 'corridor';
      orbs.setLocalEulerAngles(0, t * 20, 0);
      blink += dt;
      if (blink > 0.35) { blink = 0; ledA.emissiveMapOffset = new pc.Vec2(Math.floor(Math.random() * 8) / 8, Math.floor(Math.random() * 8) / 8); ledA.update(); }
      if (!here) return;
      acc += dt; if (acc < rate) return; acc = 0;
      H.drawTerminal(termCanvas, t + 24); termMat._tex.upload();
    });
    omni([-12.6, 2.6, -66], '#8FD3FF', 2.0, 9);
    omni([-8.0, 5.0, -66], '#5C86E8', 0.7, 15);
    omni([-11.0, 1.4, -66], '#FFD889', 0.45, 3.5);
    block(-12.25, -11.15, -67.75, -64.25, 0.5); block(-10.4, -9.6, -66.4, -65.6, 0.4);
    block(-14.6, -12.3, -69.8, -62.2, 0.2);
    office[id].pick = aabbMM(-14.6, 0, -69.8, -11.0, 4.5, -62.2);
    office[id].view = { pos: [-7.2, EYE, -66], look: [-13.6, 2.5, -66] };
    office[id].khephra = [-9.6, 3.1, -68.2];
  }

  // ================================================================= 4. Agent Token Lab (Base)
  {
    const id = 'tokenlab';
    const r = shell(id, {
      floorMat: polished([3, 3.5], '#F7FBFF', 0.88),
      wallMat: lacquer('#E6EEFC', 0.45, 0.55),
      ceilMat: lacquer('#FFFFFF', 0.3, 0.8),
      corridorSide: 'west'
    });
    ceilingPanels(r, '#F4FBFF', 1.1, 3);
    boxMM(r.x0, 1.05, r.z0, r.x1, 1.12, r.z0 + 0.05, glow(P.light, 1.4), { cast: false });
    boxMM(r.x0, 1.05, r.z1 - 0.05, r.x1, 1.12, r.z1, glow(P.light, 1.4), { cast: false });
    // roadmap wall
    const rmC = H.roadmapCanvas(HIGH ? 1536 : 768, HIGH ? 768 : 384);
    const rmT = canvasTex(rmC);
    const rm = std({ diffuseMap: rmT, emissiveMap: rmT, emissive: new pc.Color(1, 1, 1), emissiveIntensity: 0.28, gloss: 0.5 });
    placed(quadMesh(8.0, 4.0), rm, [r.x1 - 0.04, 2.75, -66], -90, [0, 0, 0], [1, 1, 1], { cast: false });
    boxMM(r.x1 - 0.1, 0.68, -70.1, r.x1, 0.75, -61.9, mat.saffron); boxMM(r.x1 - 0.1, 4.75, -70.1, r.x1, 4.82, -61.9, mat.saffron);
    // stepping stones of light leading to the roadmap
    for (let i = 0; i < 6; i++) {
      const x = 6.4 + i * 1.6;
      addMesh(cyl(0.34, 0.02, 32), glow(i === 0 ? P.saffron : P.light, 2.2), { pos: [x, 0.012, -64.2], cast: false, name: 'stone' });
    }
    // hologram agent core on a pedestal
    const ped = G.lathe(device, [[0.7, 0], [0.7, 0.12], [0.5, 0.22], [0.42, 0.9], [0.55, 1.0], [0.62, 1.08]], 40);
    addMesh(ped, mat.marble, { pos: [11.4, 0, -68.0], name: 'pedestal' });
    addMesh(torus(0.6, 0.04), mat.saffron, { pos: [11.4, 1.07, -68.0], name: 'pedRing' });
    const core = new pc.Entity('core'); core.setPosition(11.4, 2.0, -68.0); app.root.addChild(core);
    const rA = new pc.Entity('rA'); core.addChild(rA); const rB = new pc.Entity('rB'); rA.addChild(rB);
    addMesh(torus(0.62, 0.03), mat.saffron, { parent: rA, rot: [90, 0, 0], cast: false });
    addMesh(torus(0.48, 0.025), mat.glowLight, { parent: rB, cast: false });
    addMesh(sphereMesh, glow('#EAF7FF', 4), { parent: core, scale: [0.2, 0.2, 0.2], cast: false });
    addMesh(sphereMesh, additive(P.light, 1.4, 0.25), { parent: core, scale: [0.38, 0.38, 0.38], cast: false, receive: false });
    const beam = additive(P.light, 1.0, 0.18);
    addMesh(cyl(0.45, 0.9, 24), beam, { pos: [11.4, 1.5, -68.0], cast: false, receive: false });
    omni([11.4, 2.2, -68.0], '#BFE3FF', 1.0, 6);
    updaters.push((t) => { rA.setLocalEulerAngles(t * 25, t * 30, 0); rB.setLocalEulerAngles(0, 0, t * -40); core.setLocalPosition(11.4, 2.0 + Math.sin(t * 1.3) * 0.06, -68.0); });
    // lab benches with glowing beakers
    for (const zb of [r.z0 + 0.45, r.z1 - 0.45]) {
      boxMM(7.0, 0, zb - 0.4, 11.0, 0.9, zb + 0.4, lacquer('#F7F9FF', 0.6, 0.9), { name: 'bench' });
      boxMM(6.95, 0.9, zb - 0.43, 11.05, 0.95, zb + 0.43, mat.royal);
      for (let i = 0; i < 5; i++) {
        const c = [P.light, P.saffron, P.green, P.light, P.orange][i];
        addMesh(cyl(0.08, 0.26, 16), std({ diffuse: C('#FFFFFF'), opacity: 0.35, blendType: pc.BLEND_NORMAL, depthWrite: false, gloss: 0.9, emissive: C(c), emissiveIntensity: 0.9 }), { pos: [7.5 + i * 0.75, 1.08, zb], cast: false });
      }
      block(7.0, 11.0, zb - 0.4, zb + 0.4, 0.45);
    }
    // lectern facing the roadmap
    boxMM(14.6, 0, -62.9, 15.2, 1.05, -62.1, mat.royal, { name: 'lectern' });
    placed(quadMesh(0.7, 0.5), glow(P.light, 1.2), [14.9, 1.12, -62.5], -90, [-60, 0, 0], [1, 1, 1], { cast: false });
    omni([10.8, 5.6, -63], '#F4F9FF', 1.0, 12);
    omni([10.8, 5.6, -69], '#F4F9FF', 0.9, 12);
    omni([15.6, 3.2, -66], '#FFF1D0', 0.8, 7);
    block(10.6, 12.2, -68.8, -67.2, 0.4); block(14.6, 15.2, -62.9, -62.1, 0.4);
    office[id].pick = aabbMM(10.4, 0, -70.2, 17, 4.8, -61.8);
    office[id].view = { pos: [7.6, EYE, -65.2], look: [16.6, 2.5, -66] };
    office[id].khephra = [13.2, 3.0, -63.6];
  }

  // ================================================================= 5. Founder's Office
  let founderMotto = null;
  {
    const id = 'founder';
    const r = ROOMS.founder, t = 0.5;
    const floor = polished([4, 3], '#FFFFFF', 0.86);
    const wallMat = std({ diffuseMap: tex.marbleSoft, diffuseMapTiling: new pc.Vec2(3, 2), diffuse: C('#F2F5FF'), gloss: 0.45 });
    boxMM(r.x0 - t, -0.3, r.z0 - t, r.x1 + t, 0, r.z1, floor, { cast: false, name: 'fFloor' });
    boxMM(r.x0 - t, r.h, r.z0 - t, r.x1 + t, r.h + 0.35, r.z1, lacquer('#F7F9FF', 0.3, 0.8), { name: 'fCeil' });
    ceilingPanels(r, '#FFF4DC', 1.3, 2);
    // west wall solid (the motto wall)
    boxMM(r.x0 - t, 0, r.z0 - t, r.x0, r.h, r.z1, wallMat, { name: 'fW' });
    // north wall with a wide window (y 0.9..6.4, x -8..8)
    const wy0 = 0.9, wy1 = 6.4;
    boxMM(r.x0, 0, r.z0 - t, r.x1 + t, wy0, r.z0, wallMat); boxMM(r.x0, wy1, r.z0 - t, r.x1 + t, r.h, r.z0, wallMat);
    boxMM(r.x0, wy0, r.z0 - t, -8, wy1, r.z0, wallMat); boxMM(8, wy0, r.z0 - t, r.x1 + t, wy1, r.z0, wallMat);
    // the centre of the north window is now the founder's portrait wall (x -4.2..4.2); the skyline shows either side
    boxMM(-4.2, wy0, r.z0 - t, 4.2, wy1, r.z0, wallMat, { name: 'portraitWall' });
    // east wall with a window (z -94.5..-82.5): the corner
    boxMM(r.x1, 0, r.z0, r.x1 + t, wy0, r.z1, wallMat); boxMM(r.x1, wy1, r.z0, r.x1 + t, r.h, r.z1, wallMat);
    boxMM(r.x1, wy0, r.z0, r.x1 + t, wy1, -94.5, wallMat); boxMM(r.x1, wy0, -82.5, r.x1 + t, wy1, r.z1, wallMat);
    // mullions and transoms in saffron
    const mull = [];
    for (const x of [-8, -6.1, -4.2, 4.2, 6.1, 8]) mull.push({ c: [x, (wy0 + wy1) / 2, r.z0 - t / 2], s: [0.12, wy1 - wy0, 0.16] });
    for (const s of [-1, 1]) mull.push({ c: [s * 6.1, 4.9, r.z0 - t / 2], s: [3.8, 0.1, 0.16] });
    mull.push({ c: [0, wy0 + 0.05, r.z0 - 0.1], s: [16.2, 0.1, 0.4] });
    for (let z = -94.5; z <= -82.49; z += 2) mull.push({ c: [r.x1 + t / 2, (wy0 + wy1) / 2, z], s: [0.16, wy1 - wy0, 0.12] });
    mull.push({ c: [r.x1 + t / 2, 4.9, -88.5], s: [0.16, 0.1, 12] }, { c: [r.x1 + 0.1, wy0 + 0.05, -88.5], s: [0.4, 0.1, 12.2] });
    addMesh(G.mergedBoxes(device, mull), mat.saffron, { name: 'mullions' });
    // the view: a painted skyline at golden hour, outside both windows
    const sky = emissiveCanvasMat(H.skylineCanvas(HIGH ? 2048 : 1024, HIGH ? 768 : 384), 1.35);
    addMesh(quadMesh(44, 16.5), sky, { pos: [0, 4.2, -104], cast: false, name: 'viewN' });
    placed(quadMesh(36, 13.5), sky, [18, 4.0, -90], -90, [0, 0, 0], [1, 1, 1], { cast: false });
    // the motto on the west wall
    boxMM(r.x0, 2.0, -92.6, r.x0 + 0.06, 5.8, -84.0, lacquer('#1F4FD8', 0.5, 0.8), { name: 'mottoPanel' });
    boxMM(r.x0, 5.8, -92.7, r.x0 + 0.1, 5.9, -83.9, mat.saffron); boxMM(r.x0, 1.9, -92.7, r.x0 + 0.1, 2.0, -83.9, mat.saffron);
    const mc = T.makeCanvas(HIGH ? 1536 : 768, HIGH ? 680 : 340);
    T.drawMotto(mc, 0, 0, MOTTO_STACK);
    const mm = emissiveCanvasMat(mc, 1.4, { additiveBlend: true, mips: false });
    placed(quadMesh(8.2, 8.2 * mc.height / mc.width), mm, [r.x0 + 0.08, 3.9, -88.3], 90, [0, 0, 0], [1, 1, 1], { cast: false });
    const mLight = omni([r.x0 + 2.5, 4, -88.3], P.saffron, 0, 9);
    founderMotto = { canvas: mc, mat: mm, light: mLight, t: -1 };
    // rug, desk, chair, desk things
    const rug = std({ diffuseMap: canvasTex(H.rugCanvas(512, 320)), gloss: 0.2 });
    placed(quadMesh(7.6, 4.75), rug, [0, 0.012, -89.4], 0, [-90, 0, 0], [1, 1, 1], { cast: false });
    boxMM(-2.1, 0, -91.0, 2.1, 0.76, -89.6, lacquer('#0F2E8C', 0.55, 0.8), { name: 'execDesk' });
    boxMM(-2.25, 0.76, -91.15, 2.25, 0.84, -89.45, polished([1, 0.5], '#FFFFFF', 0.9), { name: 'execTop' });
    boxMM(-2.27, 0.73, -91.17, 2.27, 0.77, -89.43, mat.saffron);
    boxMM(-2.0, 0.6, -89.58, 2.0, 0.64, -89.55, glow(P.saffron, 2.0), { cast: false });
    const plaqueTex = canvasTex(T.plaqueCanvas(HIGH ? 1024 : 512, HIGH ? 720 : 360, PLAQUE));
    const pl = new pc.Entity('miniPlaque'); pl.setPosition(0.9, 0.98, -89.85); app.root.addChild(pl);
    addMesh(boxMesh, mat.saffron, { parent: pl, rot: [-20, 0, 0], scale: [0.62, 0.44, 0.04] });
    addMesh(quadMesh(0.58, 0.4), std({ diffuseMap: plaqueTex, emissiveMap: plaqueTex, emissive: new pc.Color(1, 1, 1), emissiveIntensity: 0.25, gloss: 0.7 }), { parent: pl, pos: [0, 0.007, 0.022], rot: [-20, 0, 0], cast: false });
    const mini = new pc.Entity('miniEmblem'); mini.setPosition(-1.3, 1.25, -90.4); app.root.addChild(mini);
    const ma = new pc.Entity('ma'); mini.addChild(ma); const mb = new pc.Entity('mb'); ma.addChild(mb);
    addMesh(torus(0.22, 0.015), mat.saffron, { parent: ma, rot: [90, 0, 0] });
    addMesh(torus(0.17, 0.012), mat.orange, { parent: mb, rot: [0, 0, 90] });
    addMesh(sphereMesh, mat.glowWhite, { parent: mini, scale: [0.05, 0.05, 0.05], cast: false });
    box(-1.3, 0.92, -90.4, 0.24, 0.12, 0.24, mat.saffron);
    updaters.push((tt) => { ma.setLocalEulerAngles(tt * 20, tt * 30, 0); mb.setLocalEulerAngles(0, tt * -45, tt * 20); });
    box(1.75, 1.05, -90.6, 0.04, 0.42, 0.04, mat.saffron);
    addMesh(cone(0.18, 0.08, 0.2), glow('#FFE2A8', 1.4), { pos: [1.75, 1.32, -90.6], cast: false });
    omni([1.6, 1.8, -90.2], '#FFE2A8', 0.9, 4.5);
    // chair
    boxMM(-0.45, 0.48, -92.2, 0.45, 0.6, -91.4, lacquer('#1F4FD8', 0.5, 0.85));
    boxMM(-0.5, 0.48, -92.45, 0.5, 1.6, -92.25, lacquer('#1F4FD8', 0.5, 0.85));
    boxMM(-0.52, 1.6, -92.47, 0.52, 1.66, -92.23, mat.saffron);
    box(0, 0.24, -91.8, 0.1, 0.48, 0.1, mat.saffron);
    // bookcases flanking the door, armchairs and a globe by the window, a plant
    bookcase(-9.2, -3.2, r.z1 - 0.55, r.z1, 180, 3.0);
    bookcase(3.2, 9.2, r.z1 - 0.55, r.z1, 180, 3.0);
    for (const z of [-86.4, -84.0]) {
      boxMM(7.6, 0.4, z - 0.45, 8.5, 0.55, z + 0.45, lacquer('#FFFFFF', 0.4, 0.9));
      boxMM(8.35, 0.4, z - 0.45, 8.55, 1.15, z + 0.45, lacquer('#FFFFFF', 0.4, 0.9));
      box(8.05, 0.2, z, 0.5, 0.4, 0.6, mat.royal);
    }
    addMesh(cyl(0.38, 0.05, 32), mat.saffron, { pos: [7.4, 0.6, -85.2] });
    box(7.4, 0.3, -85.2, 0.06, 0.6, 0.06, mat.saffron);
    const globe = new pc.Entity('globe'); globe.setPosition(8.4, 1.35, -93.4); app.root.addChild(globe);
    addMesh(sphereMesh, lacquer('#1F4FD8', 0.7, 0.9), { parent: globe, scale: [0.36, 0.36, 0.36] });
    addMesh(torus(0.4, 0.015), mat.saffron, { parent: globe, rot: [0, 0, 23] });
    box(8.4, 0.5, -93.4, 0.06, 1.0, 0.06, mat.saffron);
    updaters.push((tt) => globe.setLocalEulerAngles(0, tt * 8, 0));
    const pot = G.lathe(device, [[0.28, 0], [0.34, 0.5], [0.36, 0.55], [0.3, 0.6]], 24);
    addMesh(pot, mat.saffron, { pos: [-8.8, 0, -94.6] });
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2;
      addMesh(sphereMesh, lacquer('#1FA35B', 0.5, 0.9), { pos: [-8.8 + Math.cos(a) * 0.22, 0.95 + (i % 3) * 0.22, -94.6 + Math.sin(a) * 0.22], scale: [0.12, 0.34, 0.12], rot: [Math.cos(a) * 25, 0, Math.sin(a) * 25] });
    }
    omni([0, 5.8, -88.5], '#FFF3DC', 1.5, 16);
    omni([6, 3.4, -93], '#FFD9A0', 1.3, 12);
    omni([-6, 3.4, -84], '#F4F9FF', 0.7, 10);
    block(-2.27, 2.27, -91.17, -89.43, 0.5); block(-0.55, 0.55, -92.5, -91.4, 0.35);
    block(-9.2, -3.2, r.z1 - 0.55, r.z1); block(3.2, 9.2, r.z1 - 0.55, r.z1);
    block(7.0, 8.6, -86.9, -83.5, 0.3); block(8.0, 8.8, -93.8, -93.0, 0.3); block(-9.2, -8.4, -95, -94.2, 0.3);
    office[id].pick = aabbMM(-2.4, 0, -91.3, 2.4, 1.7, -89.3);
    office[id].view = { pos: [0.2, EYE, -86.2], look: [0, 0.9, -90.3] };
    office[id].khephra = [-1.9, 2.3, -88.0];
  }

  // ================================================================= framed art: Founder's Office + corridor posters
  // Textures load only once the visitor is in the wing, so the hall's first load stays as it was.
  const gallery = createGallery({ app, device, mat, std, addMesh, quadMesh, glow, omni, aabbMM, mergedBoxes: G.mergedBoxes, HIGH });
  {
    const fr = ROOMS.founder;
    const near = ['founder', 'corridor'];
    // the poster on the west wall, in the corner between the motto and the north window
    gallery.hang(FOUNDER_ART.poster, { pos: [fr.x0 + 0.005, 3.85, -94.35], yaw: 90, w: 1.75, style: 'gilded', rooms: near, glowAmt: 0.3 });
    // the two golden vinyl vaults above the bookcases flanking the door
    gallery.hang(FOUNDER_ART.vaultA, { pos: [-6.2, 4.85, fr.z1 - 0.005], yaw: 180, w: 3.0, style: 'gilded', rooms: near, glowAmt: 0.34 });
    gallery.hang(FOUNDER_ART.vaultB, { pos: [6.2, 4.85, fr.z1 - 0.005], yaw: 180, w: 3.0, style: 'gilded', rooms: near, glowAmt: 0.34 });
    // corridor: Bayou District / Neo-Rapture City posters between the pilasters
    const wing = ['corridor', 'dynasty', 'radio', 'terminal', 'tokenlab', 'founder'];
    const [p1, p2, p3] = CORRIDOR_ART;
    gallery.hang(p1, { pos: [-4 + 0.005, 2.8, -59.35], yaw: 90, w: 3.5, style: 'gilded', rooms: wing, glowAmt: 0.28 });
    gallery.hang(p2, { pos: [4 - 0.005, 2.8, -59.35], yaw: -90, w: 3.5, style: 'gilded', rooms: wing, glowAmt: 0.28 });
    gallery.hang(p3, { pos: [-4 + 0.005, 2.8, -74.1], yaw: 90, w: 3.5, style: 'gilded', rooms: wing, glowAmt: 0.28 });
  }
  // ================================================================= the founder's portrait wall (north wall, behind the desk)
  let smokeLoop = null;
  {
    const fr = ROOMS.founder, zf = fr.z0 + 0.045; // just proud of the dark backing panel
    const near = ['founder', 'corridor'];
    const P4 = FOUNDER_PORTRAITS;
    // dark backing panel with a saffron edge, so the portraits read against the white marble
    boxMM(-3.75, 1.0, fr.z0, 3.75, 6.3, fr.z0 + 0.04, std({ diffuse: C('#0B1230'), gloss: 0.55 }), { name: 'portraitBacking', cast: false });
    addMesh(G.mergedBoxes(device, [
      { c: [0, 6.3, fr.z0 + 0.03], s: [7.6, 0.06, 0.06] }, { c: [0, 1.0, fr.z0 + 0.03], s: [7.6, 0.06, 0.06] },
      { c: [-3.77, 3.65, fr.z0 + 0.03], s: [0.06, 5.36, 0.06] }, { c: [3.77, 3.65, fr.z0 + 0.03], s: [0.06, 5.36, 0.06] }
    ]), mat.saffron, { name: 'portraitBackingTrim', cast: false });
    // centre: the hero; left column the gold-mirror tux over the moving smoke loop; right column the marble column over the grid
    gallery.hang(P4.hero, { pos: [0, 3.65, zf], yaw: 0, w: 1.75, style: 'gilded', rooms: near, glowAmt: 0.34 });
    gallery.hang(P4.mirror, { pos: [-2.85, 4.07, zf], yaw: 0, w: 0.95, style: 'gilded', rooms: near, glowAmt: 0.32, pool: false });
    const smokeRoot = gallery.hang(P4.smoke, { pos: [-2.85, 1.9, zf], yaw: 0, w: 0.85, style: 'gilded', rooms: near, glowAmt: 0.36, pool: false });
    gallery.hang(P4.marble, { pos: [2.85, 4.07, zf], yaw: 0, w: 0.95, style: 'gilded', rooms: near, glowAmt: 0.32, pool: false });
    gallery.hang(P4.grid, { pos: [2.85, 1.9, zf], yaw: 0, w: 0.85, style: 'gilded', rooms: near, glowAmt: 0.32, pool: false });
    // one soft wash per side column instead of a lamp per frame
    omni([-2.85, 3.2, fr.z0 + 1.0], '#FFE6BE', HIGH ? 0.55 : 0.45, 3.4);
    omni([2.85, 3.2, fr.z0 + 1.0], '#FFE6BE', HIGH ? 0.55 : 0.45, 3.4);
    // gilded nameplate above the hero
    const npc = T.makeCanvas(HIGH ? 1600 : 800, HIGH ? 240 : 120);
    {
      const g = npc.getContext('2d'), W = npc.width, Hh = npc.height, s = W / 1600;
      const bg = g.createLinearGradient(0, 0, 0, Hh); bg.addColorStop(0, '#101A44'); bg.addColorStop(1, '#070C24');
      g.fillStyle = bg; g.fillRect(0, 0, W, Hh);
      g.strokeStyle = '#F2B632'; g.lineWidth = 6 * s; g.strokeRect(10 * s, 10 * s, W - 20 * s, Hh - 20 * s);
      g.lineWidth = 2 * s; g.strokeRect(24 * s, 24 * s, W - 48 * s, Hh - 48 * s);
      const gold = g.createLinearGradient(0, 40 * s, 0, 200 * s); gold.addColorStop(0, '#FFE7A3'); gold.addColorStop(0.5, '#F2B632'); gold.addColorStop(1, '#C8861B');
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = gold;
      g.font = `700 ${84 * s}px Georgia, 'Times New Roman', serif`;
      g.fillText(FOUNDER_NAMEPLATE.name.toUpperCase(), W / 2, 98 * s);
      g.font = `400 ${40 * s}px Georgia, 'Times New Roman', serif`;
      g.fillText(FOUNDER_NAMEPLATE.line, W / 2, 175 * s);
    }
    const npW = 3.0, npH = npW * npc.height / npc.width;
    boxMM(-npW / 2 - 0.06, 5.98 - npH / 2 - 0.06, fr.z0 + 0.04, npW / 2 + 0.06, 5.98 + npH / 2 + 0.06, fr.z0 + 0.09, mat.saffron, { name: 'nameplateFrame', cast: false });
    addMesh(quadMesh(npW, npH), emissiveCanvasMat(npc, 1.1), { pos: [0, 5.98, fr.z0 + 0.095], cast: false, name: 'nameplate' });
    // the smoke portrait moves: a muted looping video texture, desktop high quality only (phones keep the still poster)
    const canVideo = HIGH && !(matchMedia('(pointer: coarse)').matches || /iPhone|iPad|Android/i.test(navigator.userAgent));
    smokeLoop = { live: false, canVideo, video: null, tex: null, last: 0 };
    if (canVideo) gallery.whenNear(['founder'], () => {
      const v = document.createElement('video');
      v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true; v.crossOrigin = 'anonymous'; v.preload = 'auto';
      v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
      const ok = (t) => v.canPlayType(t);
      v.src = ok('video/webm; codecs="vp9"') || ok('video/webm') ? P4.smoke.wallLoop[0] : P4.smoke.wallLoop[1];
      smokeLoop.video = v;
      v.addEventListener('error', () => { console.warn('smoke loop stays a still'); smokeLoop.video = null; });
      const p = v.play(); if (p && p.catch) p.catch(() => {}); // a refused autoplay just leaves the still poster
    });
    updaters.push((t, dt, room) => {
      const L = smokeLoop, v = L.video;
      if (!v) return;
      if (room !== 'founder' && room !== 'corridor') { if (!v.paused) v.pause(); return; }
      if (v.paused) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
      if (v.readyState < 2 || !v.videoWidth) return;
      const now = performance.now(); if (now - L.last < 33) return; L.last = now;
      if (!L.tex) {
        L.tex = new pc.Texture(device, { name: 'smokeLoop', width: v.videoWidth, height: v.videoHeight, format: pc.PIXELFORMAT_SRGBA8, mipmaps: false,
          minFilter: pc.FILTER_LINEAR, magFilter: pc.FILTER_LINEAR, addressU: pc.ADDRESS_CLAMP_TO_EDGE, addressV: pc.ADDRESS_CLAMP_TO_EDGE });
        L.tex.setSource(v);
      }
      L.tex.upload();
      if (!L.live) {
        L.live = true;
        const m = smokeRoot.picture; m._live = true;
        m.diffuse = new pc.Color(1, 1, 1); m.diffuseMap = L.tex; m.emissive = new pc.Color(1, 1, 1); m.emissiveMap = L.tex; m.emissiveIntensity = 0.36; m.update();
      }
    });
  }
  // the Fuller Crown on the Agentic Command Terminal ceiling, facing down over the room
  {
    const tr = ROOMS.terminal, cx = -10.8, cz = (tr.z0 + tr.z1) / 2;
    gallery.hang(TERMINAL_ART, { pos: [cx, tr.h - 0.005, cz], yaw: 0, pitch: 90, w: 2.6, style: 'gilded', rooms: ['terminal', 'corridor'], glowAmt: 0.75, light: false,
      pickBox: aabbMM(cx - 1.6, tr.h - 0.45, cz - 2.6, cx + 1.6, tr.h, cz + 2.6) });
    omni([cx, tr.h - 1.0, cz], '#9FD7FF', 0.5, 5);
  }
  updaters.push((t, dt, room) => gallery.update(t, dt, room));
  for (const pk of [...gallery.picks, ...studio.artPicks]) pick.push(pk);
  const art = {
    pending: () => gallery.pending() + studio.gallery.pending(),
    failed: () => gallery.failed() + studio.gallery.failed(),
    loaded: () => gallery.loadedCount() + studio.gallery.loadedCount(),
    smokeLive: () => smokeLoop.live, smokeCanVideo: () => smokeLoop.canVideo
  };

  // pick volumes for each desk/console
  for (const o of Object.values(office)) if (o.pick) pick.push({ kind: 'office', obj: o, aabb: o.pick });
  for (const a of studio.pickExtra) pick.push({ kind: 'office', obj: office.radio, aabb: a });
  pick.push({ kind: 'newsroom', obj: office.radio, aabb: studio.newsroomPick });

  function update(t, dt, room) {
    for (const u of updaters) u(t, dt, room);
    for (const o of Object.values(office)) if (o.doorLight) o.doorLight.light.intensity = 0.4 + 0.1 * Math.sin(t * 1.7 + o.id.length);
    // founder motto ignition, once per visit
    const m = founderMotto;
    if (m.t >= 0 && m.t < 4.5) {
      m.t += dt;
      const DUR = 2.6, prog = Math.min(1, m.t / DUR), flash = Math.max(0, 1 - Math.abs(m.t - DUR) / 0.6);
      T.drawMotto(m.canvas, prog, flash, MOTTO_STACK);
      m.mat._tex.upload();
      m.mat.emissiveIntensity = 1.4 + prog * 1.3 + flash * 1.2; m.mat.update();
      m.light.light.intensity = prog * 1.6 + flash * 1.5;
    } else if (m.t >= 4.5) {
      const b = 0.5 + 0.5 * Math.sin(t * 1.2);
      m.mat.emissiveIntensity = 2.6 + b * 0.3; m.mat.update();
      m.light.light.intensity = 1.4 + b * 0.2;
    }
  }
  function igniteFounder() { if (founderMotto.t < 0) { founderMotto.t = 0; return true; } return false; }

  return { office, obstacles, pick, chimes, update, igniteFounder, art };
}
