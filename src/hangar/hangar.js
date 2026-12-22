// The Tech Complex wing, through the Great Hall's west door (the window bay at z 5.5 became a doorway):
// a short white-and-royal-blue lobby, then the Hangar, a great arched hall with a polished concrete floor, high-bay
// lights and the house fleet of 57 vehicles (GLB, meshopt + WebP). The shell is built in code at load time and costs
// nothing to download; the fleet (about 14 MB) loads only once the visitor is inside the Hangar, flyers first.
import * as pc from 'playcanvas';
import * as G from '../geo.js';
import { ROOMS } from '../nav.js';
import { TECH, TECH_ROOMS } from './content.js';
import { FLEET } from './fleet.js';

export { TECH_ROOMS, FLEET };

const P = { royal: '#1F4FD8', royalDeep: '#0F2E8C', light: '#8FD3FF', orange: '#FF7A1A', white: '#F7F9FF', green: '#1FA35B', saffron: '#F4C430' };
const STAND_Y = 2.2; // top of a flyer stand
const HOVER_Y = 0.32; // hovercraft ride height

export function buildHangar(ctx) {
  const { app, device, mat, std, hex, addMesh, boxMM, omni, sphereMesh, HIGH, EYE, aabbMM, toTexture } = ctx;
  const C = (h) => hex(h);
  const T = ROOMS.tech, H = ROOMS.hangar;
  const CZ = (H.z0 + H.z1) / 2, R = (H.z1 - H.z0) / 2, SPRING = 2, LEN = H.x1 - H.x0, CX = (H.x0 + H.x1) / 2;
  const obstacles = [], pick = [], updaters = [], chimes = [];
  const WH = SPRING + R + 0.6;
  const door = { z0: 2.5, z1: 8.5, h: 5.4 };
  const c0 = app.root.children.length;
  const office = {};
  for (const o of TECH_ROOMS) office[o.id] = { ...o };
  const block = (x0, x1, z0, z1, pad = 0.4) => obstacles.push({ x0: x0 - pad, x1: x1 + pad, z0: z0 - pad, z1: z1 + pad });
  const glow = (color, intensity = 3, extra = {}) => std({ diffuse: new pc.Color(0, 0, 0), emissive: C(color), emissiveIntensity: intensity, useLighting: false, ...extra });
  const cyl = (r, h, segs = 24) => pc.Mesh.fromGeometry(device, new pc.CylinderGeometry({ radius: r, height: h, heightSegments: 1, capSegments: segs }));
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function signMat(c, intensity = 2.8, additive = true) {
    const t = toTexture(device, c, { name: 'hangarSign' });
    const m = new pc.StandardMaterial();
    m.diffuse = new pc.Color(0, 0, 0); m.useLighting = false; m.emissiveMap = t; m.emissive = new pc.Color(1, 1, 1); m.emissiveIntensity = intensity;
    m.opacityMap = t; m.opacityMapChannel = 'a'; m.blendType = additive ? pc.BLEND_ADDITIVEALPHA : pc.BLEND_NORMAL; m.depthWrite = false; m.update();
    return m;
  }
  function textCanvas(text, { w = 1024, h = 192, color = P.saffron, font = 'Georgia, serif', weight = 700, size = 0.6, spacing = 0, board = null, edge = null } = {}) {
    const c = canvas(w, h), g = c.getContext('2d');
    if (board) {
      const r = h * 0.18;
      g.fillStyle = board; g.beginPath(); g.roundRect(h * 0.06, h * 0.06, w - h * 0.12, h - h * 0.12, r); g.fill();
      if (edge) { g.strokeStyle = edge; g.lineWidth = h * 0.05; g.stroke(); }
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = Math.round(h * size);
    const setFont = () => { g.font = `${weight} ${fs}px ${font}`; if ('letterSpacing' in g) g.letterSpacing = `${Math.round(fs * spacing)}px`; };
    setFont();
    const maxW = w * (board ? 0.86 : 0.94);
    const tw = g.measureText(text).width; if (tw > maxW) { fs = Math.floor(fs * maxW / tw); setFont(); }
    g.shadowColor = color; g.shadowBlur = h * 0.14; g.fillStyle = color; g.fillText(text, w / 2, h * 0.53);
    g.shadowBlur = 0; g.fillStyle = '#FFFFFF'; g.globalAlpha = 0.55; g.fillText(text, w / 2, h * 0.53); g.globalAlpha = 1;
    return c;
  }
  const placeQuad = (w, h, m, pos, yaw, name) => {
    const root = new pc.Entity(name); root.setPosition(...pos); root.setEulerAngles(0, yaw, 0); app.root.addChild(root);
    addMesh(G.quad(device, w, h), m, { parent: root, cast: false, name });
    return root;
  };

  // ----------------------------------------------------------------- materials
  const white = std({ diffuse: C('#EEF3FA'), gloss: 0.55, metalness: 0.05 });
  const steel = std({ diffuse: C(P.white), gloss: 0.7, metalness: 0.55 });
  const royal = std({ diffuse: C(P.royal), gloss: 0.5 });
  const royalDeep = std({ diffuse: C(P.royalDeep), gloss: 0.45 });
  const orange = std({ diffuse: C(P.orange), gloss: 0.6, metalness: 0.3 });
  const lightGlow = glow(P.light, 3.2), whiteGlow = glow('#FFF6E4', 5), orangeGlow = glow(P.orange, 3), saffronGlow = glow(P.saffron, 3.4), greenGlow = glow(P.green, 2.6);

  // ================================================================= the Tech Complex lobby
  {
    const W0 = T.z0, W1 = T.z1, X0 = T.x0, X1 = T.x1, TH = T.h;
    const floorM = std({ diffuse: C('#E8EDF5'), gloss: 0.86, metalness: 0 });
    boxMM(X0 - 0.6, -0.3, W0 - 0.5, X1, 0, W1 + 0.5, floorM, { name: 'techFloor', cast: false });
    // threshold through the hall wall
    boxMM(-12.66, -0.1, 3.6, -11.94, 0.02, 7.4, mat.saffron, { name: 'techThreshold', cast: false });
    boxMM(X0, 0, W0 - 0.5, X1, TH, W0, white, { name: 'techWallN' });
    boxMM(X0, 0, W1, X1, TH, W1 + 0.5, white, { name: 'techWallS' });
    boxMM(X0 - 0.6, TH, W0 - 0.5, X1, TH + 0.4, W1 + 0.5, royalDeep, { name: 'techCeiling' });
    for (const [z, s] of [[W0, 1], [W1, -1]]) {
      boxMM(X0, 0, Math.min(z, z + s * 0.06), X1, 1.2, Math.max(z, z + s * 0.06), royal, { name: 'techDado' });
      boxMM(X0, 1.2, Math.min(z, z + s * 0.08), X1, 1.28, Math.max(z, z + s * 0.08), orange, { name: 'techRail' });
      boxMM(X0, 2.9, Math.min(z, z + s * 0.07), X1, 2.96, Math.max(z, z + s * 0.07), lightGlow, { name: 'techGlowLine', cast: false });
      // tall light-blue panels between white ribs
      for (let x = X1 - 2.2; x > X0 + 1; x -= 3.2) {
        boxMM(x - 0.12, 0, Math.min(z, z + s * 0.16), x + 0.12, TH, Math.max(z, z + s * 0.16), steel, { name: 'techRib' });
        boxMM(x - 1.3, 3.3, Math.min(z, z + s * 0.03), x - 0.3, 6.1, Math.max(z, z + s * 0.03), glow(P.light, 0.9), { name: 'techPanel', cast: false });
      }
    }
    // ceiling light bars and the orange guide stripe to the Hangar
    for (let x = X1 - 1.6; x > X0 + 0.8; x -= 2.4) boxMM(x - 0.9, TH - 0.06, (W0 + W1) / 2 - 1.6, x + 0.9, TH - 0.02, (W0 + W1) / 2 + 1.6, whiteGlow, { name: 'techCeilLight', cast: false });
    boxMM(X0 + 0.2, 0.005, 5.3, X1 - 0.3, 0.02, 5.7, orangeGlow, { name: 'techStripe', cast: false });
    for (const z of [4.3, 6.7]) boxMM(X0 + 0.2, 0.005, z - 0.04, X1 - 0.3, 0.018, z + 0.04, glow(P.light, 2), { name: 'techLine', cast: false });
    omni([(X0 + X1) / 2 + 4, 5.2, 5.5], '#F2F8FF', 1.6, 14);
    omni([(X0 + X1) / 2 - 4, 5.2, 5.5], '#F2F8FF', 1.6, 14);
    // signs: TECH COMPLEX over the hall door (hall side) and inside the lobby; HANGAR over the hangar door
    const tc = signMat(textCanvas(TECH.door, { color: P.light, w: HIGH ? 1024 : 512, h: HIGH ? 160 : 80 }), 3);
    placeQuad(5.2, 0.81, tc, [-11.93, 7.35, 5.5], 90, 'techDoorLabel');
    const tc2 = signMat(textCanvas(TECH.sign, { color: P.light, board: P.royalDeep, edge: P.orange, w: HIGH ? 1024 : 512, h: HIGH ? 192 : 96, font: 'system-ui, sans-serif', spacing: 0.12 }), 1.6, false);
    placeQuad(4.4, 0.82, tc2, [-19.6, 4.7, W0 + 0.22], 0, 'techLobbySign');
    placeQuad(4.4, 0.82, tc2, [-19.6, 4.7, W1 - 0.22], 180, 'techLobbySign');
    const hs = signMat(textCanvas(TECH.hangarSign, { color: P.saffron, board: P.royalDeep, edge: P.orange, w: HIGH ? 1024 : 512, h: HIGH ? 192 : 96, font: 'system-ui, sans-serif', spacing: 0.3 }), 1.8, false);
    placeQuad(4.2, 0.79, hs, [-29.96, 6.15, 5.5], 90, 'techHangarSign');
  }

  // the Hangar's east wall is the lobby's far wall, so it belongs to the lobby group (seen from the hall)
  {
    const xa = H.x1, xb = T.x0;
    const eastM = std({ diffuse: C('#EAF0F8'), gloss: 0.45 });
    boxMM(xa, 0, H.z0 - 0.6, xb, WH, door.z0, eastM, { name: 'hangarEast' });
    boxMM(xa, 0, door.z1, xb, WH, H.z1 + 0.6, eastM, { name: 'hangarEast' });
    boxMM(xa, door.h, door.z0, xb, WH, door.z1, eastM, { name: 'hangarEast' });
    // royal-blue dado and an orange portal frame on the hangar side
    boxMM(xa - 0.06, 0, H.z0, xa, 3.2, door.z0 - 0.6, royal, { cast: false }); boxMM(xa - 0.06, 0, door.z1 + 0.6, xa, 3.2, H.z1, royal, { cast: false });
    boxMM(xa - 0.3, 0, door.z0 - 0.6, xa, door.h + 0.6, door.z0, orange); boxMM(xa - 0.3, 0, door.z1, xa, door.h + 0.6, door.z1 + 0.6, orange);
    boxMM(xa - 0.3, door.h, door.z0 - 0.6, xa, door.h + 0.6, door.z1 + 0.6, orange);
    boxMM(xa - 0.32, door.h + 0.62, door.z0 - 0.6, xa - 0.26, door.h + 0.7, door.z1 + 0.6, lightGlow, { cast: false });
    // the tech lobby side of the door
    boxMM(xb, 0, door.z0 - 0.3, xb + 0.2, door.h + 0.3, door.z0, orange); boxMM(xb, 0, door.z1, xb + 0.2, door.h + 0.3, door.z1 + 0.3, orange);
    boxMM(xb, door.h, door.z0 - 0.3, xb + 0.2, door.h + 0.3, door.z1 + 0.3, orange);
  }
  const c1 = app.root.children.length;

  // ================================================================= the Hangar shell
  // floor: polished concrete with painted markings, drawn into one canvas (built the first time the wing is near)
  const floorMat = std({ diffuse: C('#D6D3CE'), gloss: 0.66, metalness: 0 });
  {
    const positions = [H.x0, 0, H.z0, H.x1, 0, H.z0, H.x1, 0, H.z1, H.x0, 0, H.z1];
    // canvas: x across = z (z1 on the left), y down = x (x0 at the top) so the paint reads upright walking west
    const uv = (x, z) => [(H.z1 - z) / (H.z1 - H.z0), (x - H.x0) / (H.x1 - H.x0)];
    const uvs = [...uv(H.x0, H.z0), ...uv(H.x1, H.z0), ...uv(H.x1, H.z1), ...uv(H.x0, H.z1)];
    addMesh(G.meshFrom(device, { positions, uvs, indices: [0, 2, 1, 0, 3, 2], normals: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0] }), floorMat, { name: 'hangarFloor', cast: false });
    boxMM(H.x0 - 0.6, -0.4, H.z0 - 0.6, H.x1, -0.001, H.z1 + 0.6, std({ diffuse: C('#9AA3B0') }), { name: 'hangarFloorBase', cast: false });
  }
  let floorBuilt = false;
  function buildFloor() {
    floorBuilt = true;
    const ppm = HIGH ? 16 : 9; // pixels per metre
    const Wc = Math.round((H.z1 - H.z0) * ppm), Hc = Math.round(LEN * ppm);
    const c = canvas(Wc, Hc), g = c.getContext('2d');
    const px = (z) => (H.z1 - z) * ppm, py = (x) => (x - H.x0) * ppm;
    // concrete: soft mottling then fine speckle
    g.fillStyle = '#D6D3CE'; g.fillRect(0, 0, Wc, Hc);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 900; i++) {
      const x = rnd() * Wc, y = rnd() * Hc, r = (2 + rnd() * 9) * ppm, l = rnd() < 0.5 ? 255 : 120;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(${l},${l},${l + 6},${0.05 + rnd() * 0.05})`); gr.addColorStop(1, `rgba(${l},${l},${l},0)`);
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    const img = g.getImageData(0, 0, Wc, Hc), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * 14; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    g.putImageData(img, 0, 0);
    // saw-cut joints every 8 m
    g.strokeStyle = 'rgba(80,88,100,0.45)'; g.lineWidth = Math.max(1, ppm * 0.05);
    for (let z = H.z0 + 8; z < H.z1; z += 8) { g.beginPath(); g.moveTo(px(z), 0); g.lineTo(px(z), Hc); g.stroke(); }
    for (let x = H.x1 - 8; x > H.x0; x -= 8) { g.beginPath(); g.moveTo(0, py(x)); g.lineTo(Wc, py(x)); g.stroke(); }
    // centre aisle: saffron edge lines, white dashes
    g.fillStyle = P.saffron;
    for (const z of [2.0, 9.0]) g.fillRect(px(z) - ppm * 0.09, 0, ppm * 0.18, Hc);
    g.fillStyle = 'rgba(247,249,255,0.9)';
    for (let x = H.x1 - 2; x > H.x0 + 2; x -= 4) g.fillRect(px(CZ) - ppm * 0.07, py(x), ppm * 0.14, ppm * 2);
    // parking bays and pads, in zone colours
    const bayColor = { heavy: P.white, car: P.green };
    for (const v of FLEET) {
      g.save(); g.translate(px(v.z), py(v.x));
      if (v.kind === 'flyer' || v.kind === 'hover') {
        const r = (v.kind === 'flyer' ? 2.3 : Math.max(v.L, v.L * 0.8) * 0.58) * ppm;
        g.strokeStyle = v.kind === 'flyer' ? P.light : P.orange; g.lineWidth = ppm * 0.22;
        g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
        g.lineWidth = ppm * 0.08; g.beginPath(); g.arc(0, 0, r - ppm * 0.5, 0, Math.PI * 2); g.stroke();
        if (v.kind === 'hover') { g.fillStyle = 'rgba(255,122,26,0.14)'; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill(); }
      } else {
        // the bay is the vehicle's own long axis turned by its yaw; in canvas space z runs left and x runs down
        const L = v.L + 1.0, Wd = Math.max(2.4, v.w + 0.9);
        g.rotate((90 - v.yaw) * Math.PI / 180);
        g.strokeStyle = bayColor[v.kind]; g.lineWidth = ppm * 0.12;
        g.strokeRect(-Wd / 2 * ppm, -L / 2 * ppm, Wd * ppm, L * ppm);
      }
      g.restore();
    }
    // zone names in the aisle, reading toward the far end
    const zoneAt = (kind) => { const xs = FLEET.filter((v) => v.kind === kind).map((v) => v.x); return Math.max(...xs) + 6.5; };
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [label, kind, col] of [['FLIGHT LINE', 'flyer', P.light], ['HOVERCRAFT', 'hover', P.orange], ['DEPOT', 'heavy', P.white], ['MOTOR POOL', 'car', P.green]]) {
      g.font = `800 ${Math.round(ppm * 1.25)}px system-ui, sans-serif`;
      g.fillStyle = col; g.globalAlpha = 0.92; g.fillText(label, px(CZ), py(Math.min(H.x1 - 3, zoneAt(kind))));
      g.globalAlpha = 1;
    }
    const t = toTexture(device, c, { name: 'hangarFloor', aniso: 16 });
    floorMat.diffuse = new pc.Color(1, 1, 1); floorMat.diffuseMap = t; floorMat.update();
  }

  // low side walls where the arch springs, the barrel vault along X, white steel ribs, purlins and a skylight strip
  for (const [z, s] of [[H.z0, -1], [H.z1, 1]]) {
    boxMM(H.x0, 0, Math.min(z, z + s * 0.5), H.x1, SPRING + 0.4, Math.max(z, z + s * 0.5), royal, { name: 'hangarSideWall' });
    boxMM(H.x0, 1.1, Math.min(z, z - s * 0.06), H.x1, 1.3, Math.max(z, z - s * 0.06), orange, { name: 'hangarSideStripe', cast: false });
  }
  const panelTex = (() => {
    const c = canvas(512, 256), g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 512, 0);
    gr.addColorStop(0, '#DDE7F4'); gr.addColorStop(0.5, '#F4F7FC'); gr.addColorStop(1, '#DDE7F4');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
    g.strokeStyle = 'rgba(31,79,216,0.18)'; g.lineWidth = 2;
    for (let i = 0; i <= 32; i++) { const x = i * 16; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
    g.strokeStyle = 'rgba(15,46,140,0.25)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 128); g.lineTo(512, 128); g.stroke();
    return toTexture(device, c, { repeat: true, name: 'hangarPanels' });
  })();
  const vaultM = std({ diffuseMap: panelTex, gloss: 0.4, metalness: 0.1 });
  vaultM.cull = pc.CULLFACE_NONE; vaultM.update();
  addMesh(G.vault(device, R, LEN / 2, -LEN / 2, HIGH ? 72 : 48, 28, 14), vaultM, { pos: [CX, SPRING, CZ], rot: [0, 90, 0], name: 'hangarVault' });
  const ribMesh = G.sweep(device, G.semicirclePath(R - 0.35, HIGH ? 72 : 48), 0.7, 0.6);
  const ribXs = [];
  for (let x = H.x1 - 4; x > H.x0 + 1; x -= 8) ribXs.push(x);
  for (const x of ribXs) addMesh(ribMesh, steel, { pos: [x, SPRING, CZ], rot: [0, 90, 0], name: 'hangarRib' });
  for (const deg of [22, 44, 66, 114, 136, 158]) {
    const a = deg * Math.PI / 180, y = SPRING + Math.sin(a) * (R - 0.75), z = CZ + Math.cos(a) * (R - 0.75);
    boxMM(H.x0, y - 0.16, z - 0.16, H.x1, y + 0.16, z + 0.16, steel, { name: 'hangarPurlin', cast: false });
  }
  // skylight strip along the crown
  boxMM(H.x0 + 1, SPRING + R - 0.55, CZ - 2.2, H.x1 - 1, SPRING + R - 0.45, CZ + 2.2, glow(P.light, 2.0), { name: 'hangarSkylight', cast: false });
  for (const dz of [-2.4, 2.4]) boxMM(H.x0 + 1, SPRING + R - 0.75, CZ + dz - 0.12, H.x1 - 1, SPRING + R - 0.5, CZ + dz + 0.12, steel, { cast: false });

  // west wall with the great hangar doors and the HANGAR sign
  {
    const xw = H.x0;
    const leafM = std({ diffuse: C(P.royal), gloss: 0.5, metalness: 0.35 });
    boxMM(xw - 0.6, 0, H.z0 - 0.6, xw, WH, H.z1 + 0.6, std({ diffuse: C('#EAF0F8'), gloss: 0.45 }), { name: 'hangarWest' });
    // six door leaves on a track, light seams between them
    const dz0 = H.z0 + 5, dz1 = H.z1 - 5, n = 6, lw = (dz1 - dz0) / n, dh = 17;
    for (let i = 0; i < n; i++) {
      const z0 = dz0 + i * lw;
      boxMM(xw, 0, z0 + 0.06, xw + 0.35, dh, z0 + lw - 0.06, leafM, { name: 'hangarDoorLeaf' });
      for (const y of [4.25, 8.5, 12.75]) boxMM(xw + 0.35, y - 0.06, z0 + 0.3, xw + 0.4, y + 0.06, z0 + lw - 0.3, steel, { cast: false });
      boxMM(xw + 0.35, 0, z0 + lw - 0.08, xw + 0.4, dh, z0 + lw + 0.08, glow(P.light, 1.6), { cast: false });
    }
    boxMM(xw, dh, dz0 - 0.4, xw + 0.7, dh + 0.7, dz1 + 0.4, orange, { name: 'hangarDoorTrack' });
    block(xw, xw + 0.4, dz0, dz1, 0.5);
    // HANGAR, large, above the doors
    const big = signMat(textCanvas(TECH.hangarSign, { color: P.orange, board: P.royalDeep, edge: P.saffron, w: HIGH ? 2048 : 1024, h: HIGH ? 400 : 200, font: 'system-ui, sans-serif', weight: 800, spacing: 0.34, size: 0.6 }), 1.7, false);
    placeQuad(30, 5.86, big, [xw + 0.45, dh + 5.0, CZ], 90, 'hangarSignWest');
    omni([xw + 6, 12, CZ], '#FFE0C0', 1.4, 26);
  }
  // a hanging HANGAR board near the entrance, facing the visitor walking in
  {
    const hb = signMat(textCanvas(TECH.hangarSign, { color: P.saffron, board: P.royalDeep, edge: P.orange, w: HIGH ? 1536 : 768, h: HIGH ? 360 : 180, font: 'system-ui, sans-serif', weight: 800, spacing: 0.32, size: 0.56 }), 1.9, false);
    const x = H.x1 - 26, y = 11.8;
    const root = placeQuad(14, 3.28, hb, [x + 0.02, y, CZ], 90, 'hangarSignBoard');
    // the back of the board, and two cables to the vault
    boxMM(x - 0.12, y - 1.68, CZ - 7.1, x, y + 1.68, CZ + 7.1, royalDeep, { cast: false });
    for (const dz of [-6, 6]) boxMM(x - 0.06, y + 1.6, CZ + dz - 0.03, x, SPRING + Math.sqrt(R * R - dz * dz) - 0.2, CZ + dz + 0.03, steel, { cast: false });
    void root;
  }

  // high-bay lights: three rows of pendant lamps, a handful of real lights between them
  {
    const housing = cyl(0.75, 0.55, 24), lens = cyl(0.62, 0.04, 24);
    const cableTo = (z) => SPRING + Math.sqrt(Math.max(0, R * R - (z - CZ) * (z - CZ))) - 0.3;
    const rows = [CZ - 13, CZ, CZ + 13];
    const lampY = 15.5;
    for (const z of rows) for (const x of ribXs) {
      const lx = x - 4;
      if (lx < H.x0 + 3) continue;
      addMesh(housing, steel, { pos: [lx, lampY + 0.3, z], cast: false, name: 'lampHousing' });
      addMesh(lens, whiteGlow, { pos: [lx, lampY, z], cast: false, name: 'lampLens' });
      boxMM(lx - 0.025, lampY + 0.55, z - 0.025, lx + 0.025, cableTo(z), z + 0.025, steel, { cast: false, name: 'lampCable' });
    }
    const n = HIGH ? 7 : 5;
    for (let i = 0; i < n; i++) {
      const x = H.x1 - 10 - i * (LEN - 20) / (n - 1);
      omni([x, 13, CZ - 10], '#FFF3E2', 2.4, 34);
      omni([x, 13, CZ + 10], '#EEF6FF', 2.4, 34);
    }
    omni([H.x1 - 4, 5, CZ], '#FFF3E2', 1.2, 14);
    // key lights on the flight line so the flyers are not silhouettes against the bright vault
    for (const z of [CZ - 11, CZ + 11]) omni([H.x1 - 6, 6.5, z], '#FFF6EA', 2.2, 18);
  }

  // flyer stands
  const standTop = glow(P.light, 2.4);
  const standRingMats = [];
  for (const v of FLEET.filter((f) => f.kind === 'flyer')) {
    addMesh(cyl(1.15, 0.3, 32), steel, { pos: [v.x, 0.15, v.z], name: 'standBase' });
    addMesh(cyl(0.42, STAND_Y - 0.3, 24), white, { pos: [v.x, 0.3 + (STAND_Y - 0.3) / 2, v.z], name: 'standPost' });
    addMesh(cyl(0.95, 0.12, 32), orange, { pos: [v.x, STAND_Y - 0.06, v.z], name: 'standTop' });
    addMesh(cyl(0.8, 0.02, 32), standTop, { pos: [v.x, STAND_Y + 0.01, v.z], cast: false, name: 'standGlow' });
    const ring = glow(P.saffron, 2.2); standRingMats.push(ring);
    addMesh(pc.Mesh.fromGeometry(device, new pc.TorusGeometry({ ringRadius: 1.2, tubeRadius: 0.05, segments: 48, sides: 8 })), ring, { pos: [v.x, 0.32, v.z], cast: false, name: 'standRing' });
  }
  updaters.push((t) => {
    const b = 0.5 + 0.5 * Math.sin(t * 1.4);
    standTop.emissiveIntensity = 1.8 + b * 1.4; standTop.update();
  });

  // ----------------------------------------------------------------- the fleet: slots, picks and walls known up front
  const slots = FLEET.map((v, i) => {
    const baseY = v.kind === 'flyer' ? STAND_Y + 0.55 : v.kind === 'hover' ? HOVER_Y : 0;
    const root = new pc.Entity('vehicle-' + v.id);
    root.setPosition(v.x, baseY, v.z); root.setEulerAngles(0, v.yaw, 0);
    app.root.addChild(root);
    const slot = { v, i, root, baseY, loaded: false, failed: false, phase: i * 0.77 };
    const top = baseY + v.h;
    slot.top = top;
    slot.aabb = aabbMM(v.x - v.fx / 2, v.kind === 'flyer' ? baseY - 0.4 : 0, v.z - v.fz / 2, v.x + v.fx / 2, top, v.z + v.fz / 2);
    pick.push({ kind: 'vehicle', obj: slot, aabb: slot.aabb });
    if (v.kind === 'flyer') block(v.x - 1.2, v.x + 1.2, v.z - 1.2, v.z + 1.2, 0.3);
    else block(v.x - v.fx / 2, v.x + v.fx / 2, v.z - v.fz / 2, v.z + v.fz / 2, 0.25);
    return slot;
  });
  // flyers bob on their stands, hovercraft breathe on their cushions
  updaters.push((t) => {
    for (const s of slots) {
      if (!s.loaded) continue;
      if (s.v.kind === 'flyer') s.root.setLocalPosition(s.v.x, s.baseY + 0.18 * Math.sin(t * 0.9 + s.phase), s.v.z);
      else if (s.v.kind === 'hover') s.root.setLocalPosition(s.v.x, s.baseY + 0.05 * Math.sin(t * 2.1 + s.phase), s.v.z);
    }
  });

  let loading = false, decoderReady = false, pending = 0, done = 0, failed = 0, bytes = 0;
  const urlOf = (file) => new URL(`./glb/${file}`, import.meta.url).href;
  // The fleet streams in by proximity on phones and ?q=low: the flight line, the hovercraft and the depot row behind
  // them (14 or 15 vehicles, about 5.2 MB, the whole entrance vista) load while the visitor is near the entrance, then
  // the rest of the depot and the motor pool load as they walk down the aisle.
  // Desktops (high) still pull all 57 at once. Every vehicle ends up in the same place at full fidelity; a click on a
  // vehicle that has not arrived yet asks for it straight away.
  const MAX = HIGH ? 6 : 4;
  const NEAR = HIGH ? Infinity : 50;
  const KIND_ORDER = { flyer: 0, hover: 1, heavy: 2, car: 3 };
  const queue = [], asked = new Set();
  function enqueue(s) { if (s.loaded || s.failed || asked.has(s)) return; asked.add(s); queue.push(s); }
  function next() {
    while (pending < MAX && queue.length) {
      const s = queue.shift();
      pending++;
      const asset = new pc.Asset('veh-' + s.v.id, 'container', { url: urlOf(s.v.file) });
      asset.once('load', (a) => {
        try {
          const e = a.resource.instantiateRenderEntity({ castShadows: false, receiveShadows: true });
          const align = new pc.Entity('align');
          align.setLocalEulerAngles(0, s.v.longX ? 90 : 0, 0);
          align.setLocalScale(s.v.s, s.v.s, s.v.s);
          // the GLB's own root node carries its dequantisation offset, so centre it with a holder instead
          const hold = new pc.Entity('centre');
          hold.setLocalPosition(-s.v.cx, -s.v.minY, -s.v.cz);
          hold.addChild(e); align.addChild(hold); s.root.addChild(align);
          // TRELLIS materials come with glTF's default metalness 1, which reads as dark chrome; make them painted
          for (const r of e.findComponents('render')) for (const mi of r.meshInstances) {
            const m = mi.material;
            if (m && m.useMetalness !== undefined && !m.metalnessMap) { m.metalness = 0.08; m.gloss = 0.55; m.update(); }
          }
          s.loaded = true; done++;
          if (a.resource && a.file && a.file.size) bytes += a.file.size;
        } catch (err) { s.failed = true; failed++; console.warn('vehicle failed to place', s.v.id, err && err.message); }
        pending--; next();
      });
      asset.once('error', (err) => { s.failed = true; failed++; pending--; console.warn('vehicle failed to load', s.v.id, err); next(); });
      app.assets.add(asset); app.assets.load(asset);
    }
  }
  function requestNear(cam) {
    if (!decoderReady || !cam) return;
    if (HIGH) { for (const s of slots) enqueue(s); next(); return; }
    const want = [];
    for (const s of slots) {
      if (asked.has(s) || s.loaded || s.failed) continue;
      const d = Math.hypot(s.v.x - cam.x, s.v.z - cam.z);
      if (d <= NEAR) want.push([d, s]);
    }
    if (!want.length) return;
    want.sort((p, q) => (KIND_ORDER[p[1].v.kind] - KIND_ORDER[q[1].v.kind]) || (p[0] - q[0]));
    for (const [, s] of want) enqueue(s);
    next();
  }
  async function loadFleet() {
    loading = true;
    try {
      const { MeshoptDecoder } = await import('meshoptimizer/decoder');
      pc.meshoptInitialize({ decoder: MeshoptDecoder });
    } catch (e) {
      console.warn('meshopt decoder unavailable; the fleet stays parked', e && e.message);
      failed = slots.length; return;
    }
    decoderReady = true;
  }

  // ----------------------------------------------------------------- click a vehicle: its name floats above it
  const label = { root: new pc.Entity('vehicleLabel'), slot: null, t: 0 };
  const LW = HIGH ? 1024 : 512, LH = HIGH ? 200 : 100;
  const labelCanvas = canvas(LW, LH);
  const labelTex = toTexture(device, labelCanvas, { mips: false, name: 'vehicleLabel' });
  const labelMat = new pc.StandardMaterial();
  labelMat.diffuse = new pc.Color(0, 0, 0); labelMat.useLighting = false; labelMat.emissiveMap = labelTex; labelMat.emissive = new pc.Color(1, 1, 1); labelMat.emissiveIntensity = 1.6;
  labelMat.opacityMap = labelTex; labelMat.opacityMapChannel = 'a'; labelMat.blendType = pc.BLEND_NORMAL; labelMat.depthWrite = false; labelMat.depthTest = false; labelMat.update();
  const labelQuad = addMesh(G.quad(device, 1, LH / LW), labelMat, { parent: label.root, cast: false, receive: false, name: 'vehicleLabelQuad' });
  label.root.enabled = false;
  app.root.addChild(label.root);
  function drawLabel(name, sub) {
    const g = labelCanvas.getContext('2d');
    g.clearRect(0, 0, LW, LH);
    g.fillStyle = 'rgba(15,46,140,0.92)'; g.beginPath(); g.roundRect(LH * 0.05, LH * 0.05, LW - LH * 0.1, LH * 0.9, LH * 0.45); g.fill();
    g.strokeStyle = P.orange; g.lineWidth = LH * 0.05; g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = Math.round(LH * 0.4); g.font = `700 ${fs}px system-ui, sans-serif`;
    const tw = g.measureText(name).width; if (tw > LW * 0.86) { fs = Math.floor(fs * LW * 0.86 / tw); g.font = `700 ${fs}px system-ui, sans-serif`; }
    g.fillStyle = '#FFFFFF'; g.fillText(name, LW / 2, LH * 0.42);
    g.font = `600 ${Math.round(LH * 0.17)}px system-ui, sans-serif`; g.fillStyle = P.saffron; g.fillText(sub, LW / 2, LH * 0.74);
    labelTex.upload();
  }
  const KIND = { flyer: 'Flyer', hover: 'Hovercraft', heavy: 'Depot', car: 'Motor pool' };
  function select(slot) {
    const v = slot.v;
    if (!slot.loaded && !slot.failed) { enqueue(slot); if (decoderReady) next(); }
    drawLabel(v.name, `${KIND[v.kind]} \u00b7 ${v.id.toUpperCase()}`);
    const w = Math.min(7, Math.max(3.6, v.L * 0.55));
    labelQuad.setLocalScale(w, w, w);
    label.slot = slot; label.t = 0; label.root.enabled = true;
    return v.name;
  }
  updaters.push((t, dt, room, cam) => {
    if (!label.root.enabled) return;
    const s = label.slot; label.t += dt;
    const p = s.root.getPosition();
    label.root.setPosition(p.x, s.top + (s.v.kind === 'flyer' ? 0.9 : 1.1) + Math.sin(t * 1.5) * 0.05, p.z);
    if (cam) label.root.setEulerAngles(0, Math.atan2(cam.x - p.x, cam.z - p.z) * pc.math.RAD_TO_DEG, 0);
    if (room !== 'hangar' || label.t > 12) label.root.enabled = false;
  });

  // two groups: the lobby (always there, it is seen through the hall's west door) and the Hangar itself, which is
  // switched off with its lights everywhere but the lobby and the Hangar so the rest of the house pays nothing for it
  const c2 = app.root.children.length;
  const kids = app.root.children.slice(c0, c2);
  const lobbyG = new pc.Entity('techComplexWing'), hangarG = new pc.Entity('hangarWing');
  kids.forEach((e, k) => { app.root.removeChild(e); (k < c1 - c0 ? lobbyG : hangarG).addChild(e); });
  app.root.addChild(lobbyG); app.root.addChild(hangarG);
  hangarG.enabled = false;
  updaters.unshift((t, dt, room) => { const on = room === 'tech' || room === 'hangar'; if (hangarG.enabled !== on) hangarG.enabled = on; });
  updaters.push((t, dt, room, cam) => {
    if (!floorBuilt && (room === 'tech' || room === 'hangar')) buildFloor();
    if (room !== 'hangar') return;
    if (!loading) loadFleet();
    requestNear(cam);
  });

  office.tech.view = { pos: [-14.4, EYE, 5.5], look: [-30, 3.2, 5.5] };
  office.tech.khephra = [-17.5, 2.9, 7.2];
  office.hangar.view = { pos: [-34.2, EYE, 5.5], look: [-80, 7.5, 5.5] };
  office.hangar.khephra = [-37.5, 3.2, 7.6];
  chimes.push({ id: 'tech', pos: [-12.3, 3, 5.5] }, { id: 'hangar', pos: [-30.3, 3, 5.5] });

  return {
    office, obstacles, pick, chimes, select, slots,
    update: (t, dt, room, cam) => { for (const u of updaters) u(t, dt, room, cam); },
    fleet: {
      total: slots.length, started: () => loading, pending: () => pending, loaded: () => done, failed: () => failed, bytes: () => bytes,
      near: () => NEAR, requested: () => asked.size,
      label: () => (label.root.enabled && label.slot ? label.slot.v.name : null)
    }
  };
}
