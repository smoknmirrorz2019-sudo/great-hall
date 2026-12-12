// The Organ Loft: a tall cathedral-style gallery through the DIRTTT NAP RADIO studio's east door.
// A starred barrel vault, a brass pipe facade that breathes light, a three-manual console, pews, and fifteen framed
// animated loops of Marshall's pipe-organ scenes. Still posters load when the studio is near; the animated WebPs load
// only once the visitor is inside, and play by decoding frames into each frame's texture (WebCodecs ImageDecoder).
import * as pc from 'playcanvas';
import * as G from '../geo.js';
import { ROOMS } from '../nav.js';
import { createGallery } from '../rooms/dirttt-nap-radio/frames.js';
import { ORGAN_ROOM, ORGAN_SCENES } from './content.js';

export { ORGAN_ROOM };

export function buildOrgan(ctx) {
  const { app, device, mat, std, hex, addMesh, box, boxMM, omni, sphereMesh, HIGH, EYE, aabbMM, vaultMat, tex, toTexture, roseCanvas } = ctx;
  const C = (h) => hex(h);
  const R = ROOMS.organ, T = 0.5, WALL_H = 13, VR = (R.x1 - R.x0) / 2, CX = (R.x0 + R.x1) / 2;
  const obstacles = [], pick = [], updaters = [];
  const office = { organ: { ...ORGAN_ROOM } };
  const block = (x0, x1, z0, z1, pad = 0.5) => obstacles.push({ x0: x0 - pad, x1: x1 + pad, z0: z0 - pad, z1: z1 + pad });
  const glow = (color, intensity = 3, extra = {}) => std({ diffuse: new pc.Color(0, 0, 0), emissive: C(color), emissiveIntensity: intensity, useLighting: false, ...extra });
  const quad = (w, h) => G.quad(device, w, h);
  const cyl = (r, h, segs = 20) => pc.Mesh.fromGeometry(device, new pc.CylinderGeometry({ radius: r, height: h, heightSegments: 1, capSegments: segs }));

  // ----------------------------------------------------------------- shell
  const floor = std({ diffuseMap: tex.marbleTile, diffuseMapTiling: new pc.Vec2(3.5, 5.5), diffuse: C('#5A5478'), gloss: 0.82 });
  const wall = std({ diffuse: C('#1C1A46'), gloss: 0.35, ambient: new pc.Color(0.6, 0.6, 0.7) });
  const stone = std({ diffuseMap: tex.marbleSoft, diffuseMapTiling: new pc.Vec2(1, 3), diffuse: C('#C9C4E8'), gloss: 0.5 });
  boxMM(R.x0 - T, -0.3, R.z0 - T, R.x1 + T, 0, R.z1 + T, floor, { name: 'organFloor', cast: false });
  // west wall (shared with the studio's east wall) has the door; the studio side is built by the studio itself
  const door = { c: -52, hw: 1.4, h: 3.6 };
  boxMM(R.x0, 0, R.z0 - T, R.x0 + 0.05, WALL_H, door.c - door.hw, wall, { cast: false });
  boxMM(R.x0, 0, door.c + door.hw, R.x0 + 0.05, WALL_H, R.z1 + T, wall, { cast: false });
  boxMM(R.x0, door.h, door.c - door.hw, R.x0 + 0.05, WALL_H, door.c + door.hw, wall, { cast: false });
  boxMM(R.x0 - 0.5, 6.6, R.z0 - T, R.x0, WALL_H, R.z1 + T, wall); // above the studio's ceiling
  boxMM(R.x0 - 0.5, 0, R.z0 - T, R.x0, 6.6, -54.5, wall); boxMM(R.x0 - 0.5, 0, -39.5, R.x0, 6.6, R.z1 + T, wall);
  boxMM(R.x1, 0, R.z0 - T, R.x1 + T, WALL_H, R.z1 + T, wall, { name: 'organE' });
  // end walls rise into the vault lunettes
  boxMM(R.x0 - T, 0, R.z0 - T, R.x1 + T, R.h + 0.4, R.z0, wall, { name: 'organN' });
  boxMM(R.x0 - T, 0, R.z1, R.x1 + T, R.h + 0.4, R.z1 + T, wall, { name: 'organS' });
  // starred barrel vault with gold ribs, roof above
  addMesh(G.vault(device, VR, R.z1, R.z0, 40, 20, 6), vaultMat, { pos: [CX, WALL_H, 0], name: 'organVault' });
  const rib = G.sweep(device, G.semicirclePath(VR - 0.12, 40), 0.32, 0.4);
  const BAYS = [-59, -54, -49, -44, -39];
  for (const z of BAYS) addMesh(rib, mat.saffron, { pos: [CX, WALL_H, z], name: 'organRib' });
  boxMM(R.x0 - T, R.h + 0.4, R.z0 - T, R.x1 + T, R.h + 0.9, R.z1 + T, mat.royalDeep, { name: 'organRoof' });
  for (const s of [-1, 1]) boxMM(s < 0 ? R.x0 - T : R.x1, WALL_H, R.z0 - T, s < 0 ? R.x0 : R.x1 + T, R.h + 0.5, R.z1 + T, mat.royalDeep);
  // clustered pilasters at every bay, a string course between the two tiers, a cornice at the spring
  for (const x of [R.x0, R.x1]) {
    const s = x === R.x0 ? 1 : -1;
    for (const z of BAYS) {
      boxMM(Math.min(x, x + s * 0.4), 0, z - 0.3, Math.max(x, x + s * 0.4), WALL_H, z + 0.3, stone, { name: 'pilaster' });
      boxMM(Math.min(x, x + s * 0.5), WALL_H - 0.5, z - 0.38, Math.max(x, x + s * 0.5), WALL_H - 0.2, z + 0.38, mat.saffron, { name: 'capital' });
    }
    boxMM(Math.min(x, x + s * 0.22), 6.25, R.z0, Math.max(x, x + s * 0.22), 6.4, R.z1, mat.saffron, { name: 'stringCourse' });
    boxMM(Math.min(x, x + s * 0.3), WALL_H - 0.2, R.z0, Math.max(x, x + s * 0.3), WALL_H, R.z1, stone, { name: 'cornice' });
  }

  // ----------------------------------------------------------------- the pipe facade on the north wall
  const pipeGlowMats = [];
  {
    boxMM(R.x0 + 0.7, 0, R.z0, R.x1 - 0.7, 4.0, R.z0 + 1.4, mat.royalDeep, { name: 'organCase' });
    boxMM(R.x0 + 0.65, 4.0, R.z0, R.x1 - 0.65, 4.18, R.z0 + 1.5, mat.saffron);
    boxMM(R.x0 + 0.7, 1.9, R.z0 + 1.4, R.x1 - 0.7, 1.98, R.z0 + 1.43, glow('#8FD3FF', 2.2), { cast: false });
    const N = HIGH ? 27 : 19, span = (R.x1 - R.x0) - 2.4;
    const gA = glow('#8FD3FF', 2.4), gB = glow('#C9A6FF', 2.4);
    pipeGlowMats.push(gA, gB);
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), x = R.x0 + 1.2 + u * span;
      // towers at the centre and both ends, flats between
      const prof = 0.55 + 0.45 * Math.max(Math.pow(1 - Math.abs(u - 0.5) * 2, 3), Math.pow(Math.abs(u - 0.5) * 2, 6));
      const h = 4 + 11.5 * prof, r = 0.13 + 0.14 * prof;
      const z = R.z0 + 0.55 + (i % 2) * 0.35;
      addMesh(cyl(r, h, 16), mat.saffron, { pos: [x, 4.18 + h / 2, z], name: 'pipe' });
      addMesh(cyl(r * 0.6, 0.4, 12), mat.saffron, { pos: [x, 4.18 - 0.0, z], name: 'pipeFoot' });
      addMesh(G.mergedBoxes(device, [{ c: [0, 0, 0], s: [r * 1.4, 0.14, 0.04] }]), i % 3 === 1 ? gB : gA, { pos: [x, 5.0, z + r + 0.01], cast: false, name: 'pipeMouth' });
    }
    // rose window high above the pipes
    const rt = toTexture(device, roseCanvas(HIGH ? 512 : 256), { name: 'organRose' });
    const rm = std({ diffuse: new pc.Color(0, 0, 0), emissiveMap: rt, emissive: new pc.Color(1, 1, 1), emissiveIntensity: 2.2, useLighting: false });
    addMesh(quad(4.2, 4.2), rm, { pos: [CX, 17.2, R.z0 + 0.03], cast: false, name: 'organRoseWindow' });
    addMesh(pc.Mesh.fromGeometry(device, new pc.TorusGeometry({ ringRadius: 2.15, tubeRadius: 0.12, segments: 64, sides: 10 })), mat.saffron, { pos: [CX, 17.2, R.z0 + 0.08], rot: [90, 0, 0] });
    omni([CX, 9, R.z0 + 3.5], '#9FB8FF', 1.6, 16);
    omni([CX, 3.2, R.z0 + 3.0], '#FFE2B8', 0.9, 8);
    block(R.x0 + 0.7, R.x1 - 0.7, R.z0, R.z0 + 1.5, 0.4);
  }
  updaters.push((t) => {
    const b = 0.5 + 0.5 * Math.sin(t * 1.1);
    pipeGlowMats[0].emissiveIntensity = 1.6 + b * 1.6; pipeGlowMats[0].update();
    pipeGlowMats[1].emissiveIntensity = 1.6 + (1 - b) * 1.6; pipeGlowMats[1].update();
  });

  // ----------------------------------------------------------------- console, bench and pews
  const cz = R.z0 + 3.4;
  {
    boxMM(CX - 1.6, 0, cz - 0.5, CX + 1.6, 0.9, cz + 0.5, mat.royalDeep, { name: 'console' });
    boxMM(CX - 1.65, 0.9, cz - 0.55, CX + 1.65, 0.96, cz + 0.55, mat.saffron);
    for (let k = 0; k < 3; k++) {
      boxMM(CX - 1.3, 0.98 + k * 0.12, cz - 0.05 + k * 0.16 - 0.32, CX + 1.3, 1.02 + k * 0.12, cz + 0.08 + k * 0.16 - 0.32, std({ diffuse: C('#F7F9FF'), gloss: 0.8 }), { name: 'manual', cast: false });
    }
    const stops = [];
    for (let k = 0; k < 18; k++) { const sx = k < 9 ? -1 : 1, j = k % 9; stops.push({ c: [CX + sx * (1.38 + (j % 3) * 0.08), 1.1 + Math.floor(j / 3) * 0.12, cz + 0.2], s: [0.05, 0.05, 0.05] }); }
    addMesh(G.mergedBoxes(device, stops), glow('#F4C430', 2.6), { cast: false, name: 'stops' });
    boxMM(CX - 1.2, 0.95, cz + 0.42, CX + 1.2, 1.7, cz + 0.5, glow('#8FD3FF', 0.9), { cast: false, name: 'musicDesk' });
    boxMM(CX - 1.0, 0.45, cz + 0.9, CX + 1.0, 0.55, cz + 1.3, std({ diffuse: C('#6B3E1E'), gloss: 0.5 }), { name: 'organBench' });
    block(CX - 1.65, CX + 1.65, cz - 0.55, cz + 1.3, 0.45);
    omni([CX, 2.2, cz + 0.8], '#FFE2A8', 0.6, 4);
    office.organ.pick = aabbMM(CX - 1.8, 0, cz - 0.6, CX + 1.8, 1.9, cz + 0.6);
  }
  const pewMat = std({ diffuse: C('#5A3418'), gloss: 0.55 });
  for (const px of [CX - 3.2, CX + 3.2]) {
    for (let k = 0; k < 4; k++) {
      const z = -49.5 + k * 2.4;
      boxMM(px - 2.0, 0.42, z - 0.3, px + 2.0, 0.5, z + 0.3, pewMat, { name: 'pew' });
      boxMM(px - 2.0, 0.5, z + 0.24, px + 2.0, 1.1, z + 0.32, pewMat);
      for (const ex of [-2.0, 2.0]) boxMM(px + ex - 0.06, 0, z - 0.32, px + ex + 0.06, 0.9, z + 0.34, mat.saffron);
    }
    block(px - 2.06, px + 2.06, -49.85, -41.95, 0.4);
  }
  // nave light: a hanging ring of lamps and warm fills
  {
    const ring = new pc.Entity('organCorona'); ring.setPosition(CX, 10.5, -46); app.root.addChild(ring);
    addMesh(pc.Mesh.fromGeometry(device, new pc.TorusGeometry({ ringRadius: 2.2, tubeRadius: 0.06, segments: 64, sides: 8 })), mat.saffron, { parent: ring });
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; addMesh(sphereMesh, glow('#FFD58A', 4), { parent: ring, pos: [Math.cos(a) * 2.2, 0.12, Math.sin(a) * 2.2], scale: [0.09, 0.14, 0.09], cast: false }); }
    box(CX, 15.6, -46, 0.03, 10.2, 0.03, mat.saffron, { cast: false });
    updaters.push((t) => ring.setLocalEulerAngles(0, t * 4, 0));
    omni([CX, 9.8, -46], '#FFD9A0', 1.4, 16);
    omni([CX, 5, -40.5], '#FFE6C0', 0.8, 11);
    // one soft wash per long wall instead of a lamp per picture (cheaper on phones)
    for (const x of [R.x0 + 2.2, R.x1 - 2.2]) omni([x, 5.5, -49], '#E6DCFF', 1.1, 13);
  }
  // a tall lancet of coloured light on the south wall, with the loft's name above it
  {
    const lc = document.createElement('canvas'); lc.width = 64; lc.height = 256;
    const g = lc.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#C9A6FF'); gr.addColorStop(0.5, '#5E8BFF'); gr.addColorStop(1, '#8FD3FF');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
    g.strokeStyle = 'rgba(15,20,60,.8)'; g.lineWidth = 3;
    for (let y = 0; y < 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(64, y + 16); g.stroke(); g.beginPath(); g.moveTo(64, y); g.lineTo(0, y + 16); g.stroke(); }
    const lt = toTexture(device, lc, { name: 'lancet' });
    const lm = std({ diffuse: new pc.Color(0, 0, 0), emissiveMap: lt, emissive: new pc.Color(1, 1, 1), emissiveIntensity: 1.8, useLighting: false });
    for (const dx of [-1.3, 1.3]) {
      const root = new pc.Entity('lancet'); root.setPosition(CX + dx, 0, R.z1 - 0.03); root.setEulerAngles(0, 180, 0); app.root.addChild(root);
      addMesh(G.archPanel(device, 0.9, 9.0), lm, { parent: root, pos: [0, 3.0, 0], cast: false });
      addMesh(G.sweep(device, G.archPath(0.92, 9.0, 24), 0.14, 0.12), mat.saffron, { parent: root, pos: [0, 3.0, -0.04] });
    }
    const sc = document.createElement('canvas'); sc.width = HIGH ? 1024 : 512; sc.height = HIGH ? 192 : 96;
    const sg = sc.getContext('2d'); sg.textAlign = 'center'; sg.textBaseline = 'middle'; sg.fillStyle = '#F4C430'; sg.shadowColor = '#F4C430'; sg.shadowBlur = sc.height * 0.15;
    sg.font = `600 ${Math.round(sc.height * 0.52)}px Georgia, serif`; sg.fillText('THE ORGAN LOFT', sc.width / 2, sc.height / 2);
    const st = toTexture(device, sc, { name: 'organSign' });
    const sm = new pc.StandardMaterial(); sm.diffuse = new pc.Color(0, 0, 0); sm.useLighting = false; sm.emissiveMap = st; sm.emissive = new pc.Color(1, 1, 1); sm.emissiveIntensity = 2.6;
    sm.opacityMap = st; sm.opacityMapChannel = 'a'; sm.blendType = pc.BLEND_ADDITIVEALPHA; sm.depthWrite = false; sm.update();
    const root = new pc.Entity('organSign'); root.setPosition(CX, 15.0, R.z1 - 0.06); root.setEulerAngles(0, 180, 0); app.root.addChild(root);
    addMesh(quad(7.2, 1.35), sm, { parent: root, cast: false });
  }

  // ----------------------------------------------------------------- the fifteen framed loops
  const gallery = createGallery({ app, device, mat, std, addMesh, quadMesh: quad, glow, omni, aabbMM, mergedBoxes: G.mergedBoxes, HIGH });
  const near = ['organ', 'radio'];
  const MID = [-56.5, -51.5, -46.5, -41.5];
  const slots = [];
  for (const z of MID) slots.push({ x: R.x1 - 0.005, yaw: -90, z, y: 3.5, w: 3.3, light: true });       // east, lower
  for (const z of MID) if (Math.abs(z - door.c) > door.hw + 1.4) slots.push({ x: R.x0 + 0.06, yaw: 90, z, y: 3.5, w: 3.3, light: true }); // west, lower (door bay skipped)
  for (const z of MID) slots.push({ x: R.x1 - 0.005, yaw: -90, z, y: 9.3, w: 3.9, light: false });     // east, upper
  for (const z of MID) slots.push({ x: R.x0 + 0.06, yaw: 90, z, y: 9.3, w: 3.9, light: false });       // west, upper
  const frames = ORGAN_SCENES.map((a, i) => {
    const s = slots[i];
    const root = gallery.hang(a, { pos: [s.x, s.y, s.z], yaw: s.yaw, w: s.w, style: 'gilded', rooms: near, glowAmt: s.light ? 0.45 : 0.55, light: s.light, pool: false });
    return { item: a, m: root.picture };
  });
  for (const pk of gallery.picks) pick.push(pk);
  updaters.push((t, dt, room) => gallery.update(t, dt, room));

  // ----------------------------------------------------------------- animated loops, loaded only once inside the loft
  // Desktop decodes each animated WebP frame by frame (ImageDecoder) into a canvas texture. Phones and ?q=low keep the
  // still posters; a click still shows the moving loop in the reading panel.
  const loops = [];
  let loopPending = 0, loopFailed = 0, started = false;
  const canAnimate = HIGH && typeof window.ImageDecoder === 'function';
  function startLoop(f) {
    loopPending++;
    fetch(f.item.loop).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }).then(async (buf) => {
      const dec = new window.ImageDecoder({ data: buf, type: 'image/webp' });
      await dec.tracks.ready;
      const n = dec.tracks.selectedTrack.frameCount;
      const cv = document.createElement('canvas'); cv.width = f.item.w; cv.height = f.item.h;
      const t2 = new pc.Texture(device, { name: 'organLoop', width: cv.width, height: cv.height, format: pc.PIXELFORMAT_SRGBA8, mipmaps: false, minFilter: pc.FILTER_LINEAR, magFilter: pc.FILTER_LINEAR, addressU: pc.ADDRESS_CLAMP_TO_EDGE, addressV: pc.ADDRESS_CLAMP_TO_EDGE });
      t2.setSource(cv);
      loops.push({ f, dec, n, i: 0, next: 0, cv, g: cv.getContext('2d'), tex: t2, busy: false, live: false });
      loopPending--;
    }).catch((e) => { loopPending--; loopFailed++; console.warn('organ loop stays a still', f.item.id, e && e.message); });
  }
  updaters.push((t, dt, room) => {
    if (room !== 'organ') return;
    if (!started && canAnimate) { started = true; frames.forEach(startLoop); }
    const now = performance.now();
    for (const L of loops) {
      if (L.busy || now < L.next) continue;
      L.busy = true;
      L.dec.decode({ frameIndex: L.i }).then(({ image }) => {
        L.g.drawImage(image, 0, 0, L.cv.width, L.cv.height);
        const dur = (image.duration || 83333) / 1000;
        image.close();
        L.tex.upload();
        if (!L.live) {
          L.live = true;
          const m = L.f.m; m._live = true;
          m.diffuse = new pc.Color(1, 1, 1); m.diffuseMap = L.tex; m.emissive = new pc.Color(1, 1, 1); m.emissiveMap = L.tex; m.update();
        }
        L.i = (L.i + 1) % L.n;
        L.next = performance.now() + Math.max(40, dur);
        L.busy = false;
      }).catch((e) => { L.next = Infinity; console.warn('organ loop stopped', L.f.item.id, e && e.message); });
    }
  });

  office.organ.view = { pos: [CX, EYE, -40.6], look: [CX, 7.5, -59] };
  office.organ.khephra = [CX + 1.6, 3.2, -44.5];
  pick.push({ kind: 'office', obj: office.organ, aabb: office.organ.pick });

  return {
    office, obstacles, pick,
    chime: { id: 'organ', pos: [17.25, 2.4, -52], color: 'light' },
    update: (t, dt, room) => { for (const u of updaters) u(t, dt, room); },
    art: {
      pending: () => gallery.pending() + loopPending, failed: () => gallery.failed() + loopFailed, loaded: () => gallery.loadedCount(),
      live: () => loops.filter((L) => L.live).length, canAnimate
    }
  };
}
