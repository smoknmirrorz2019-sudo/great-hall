import * as pc from 'playcanvas';
import { PlanarRenderer } from 'playcanvas/scripts/esm/planar-renderer.mjs';
import { PALETTE, PORTALS, PLAQUE, HINTS, BRAND, MOTTO_STACK, JEWELRY, STUDIO_ALLEY, MENFINITY } from './content.js';
import { createStudioOverlay } from './studio-overlay.js';
import { OFFICES, KHEPHRA, HQ } from './hq-content.js';
import * as NAV from './nav.js';
import { buildHQ } from './hq.js';
import { buildCasbah, CASBAH_ROOMS } from './casbah/casbah.js';
import { CASBAH } from './casbah/content.js';
import { createIntro, introWanted } from './intro.js';
import { buildOrgan, ORGAN_ROOM } from './organ/organ.js';
import { buildHangar, TECH_ROOMS } from './hangar/hangar.js';
import { buildKhephra } from './khephra.js';
import { createAudio } from './audio.js';
import * as T from './textures.js';
import * as G from './geo.js';
import { createUI } from './ui.js';
import './style.css';

// No WebGL 2: the boot guard in index.html has already sent this page to ./fallback/. Stop here.
if (window.__noWebGL2) throw new Error('WebGL 2 is not available; opening the plain page.');

// ---------------------------------------------------------------- quality tier
const params = new URLSearchParams(location.search);
const isTouch = matchMedia('(pointer: coarse)').matches || /iPhone|iPad|Android/i.test(navigator.userAgent);
let tier = params.get('q') || (isTouch ? 'low' : 'high');
const HIGH = tier === 'high';
const autoplayShots = params.has('shot'); // used only by the local screenshot test
const DBG = params.get('dbg') || '';

const HALL = { halfW: 12, zMax: 20, zMin: -37, sealZ: -8.5, colX: 8, springY: 15, vaultR: 8 };
const COL_Z = [16, 9, 2, -5, -12, -19, -26, -33];
const BAYS = [12.5, 5.5, -1.5, -8.5, -15.5, -22.5, -29.5];
const PORTAL_BAYS = new Set([-8.5, -22.5]);
// the east window bay at z 5.5 is the Real to Reels Studio Alley door; the west bay at z -15.5 is the Menfinity Suits door
const ALLEY_Z = 5.5;
const MENF_Z = -15.5;
const isPortalBay = (side, bz) => PORTAL_BAYS.has(bz) || (side > 0 && bz === ALLEY_Z) || (side < 0 && bz === MENF_Z);
const EYE = 1.75;
const EMB_Y = 2.85;

const hex = (h) => new pc.Color().fromString(h);
const colorOf = (k) => PALETTE[k] || PALETTE.white;

const ui = createUI({ isTouch, hints: HINTS, brand: BRAND, plaque: PLAQUE });
const audio = createAudio();

// ---------------------------------------------------------------- the launch film on the front door
// First visit shows the poster with Play the Film / Enter the Hall (see film.js); the arrival flight waits behind it.
// A replay from "The Film" in the top bar rests the hall (no drawing, no sound) until the film closes.
// public/film/film.js runs before this bundle and leaves window.__ghFilm; without it the hall simply has no film.
const film = window.__ghFilm || { firstShown: false, isOpen: () => false, open() {}, close() {}, setHooks() {}, video: null };
const filmFirst = !!film.firstShown;

// ---------------------------------------------------------------- the Jewelry Studio overlay
// Walking into the door, clicking it (or a framed piece), the Rooms menu, the tour or ?room=jewelry opens the studio
// full screen inside the hall. While it is open the hall stops drawing and its sound rests.
const studio = createStudioOverlay({
  title: JEWELRY.title, back: JEWELRY.back,
  onOpen: () => { app.autoRender = false; keys.clear(); state.glide = null; pointers.clear(); audio.pause(true); },
  onClose: () => { app.autoRender = true; app.renderNextFrame = true; audio.pause(false); jewelTrig.armed = false; alleyTrig.armed = false; menfTrig.armed = false; }
});
const jewelTrig = { armed: true };
const alleyTrig = { armed: true };
const menfTrig = { armed: true };

// ---------------------------------------------------------------- app
const canvas = document.getElementById('app');
let device;
try {
  device = await pc.createGraphicsDevice(canvas, { deviceTypes: [pc.DEVICETYPE_WEBGL2], antialias: false, alpha: false, powerPreference: 'high-performance' });
} catch (e) {
  // WebGL 2 looked available but the device would not start: send the visitor to the plain pages instead of a spinner.
  if (typeof window.__hallFail === 'function') window.__hallFail('webgl');
  window.location.replace('./fallback/');
  throw e;
}
// A lost graphics context stops the 3D view: say so with Reload and the plain pages, rather than leaving a dead canvas.
canvas.addEventListener('webglcontextlost', () => {
  if (typeof window.__hallFail === 'function') window.__hallFail('context');
});
device.maxPixelRatio = Math.min(window.devicePixelRatio || 1, HIGH ? 1.75 : 2);

// input is handled with plain pointer and key events below, so no engine input devices are attached
const app = new pc.Application(canvas, { graphicsDevice: device });
app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
app.setCanvasResolution(pc.RESOLUTION_AUTO);
window.addEventListener('resize', () => app.resizeCanvas());

const scene = app.scene;
scene.exposure = 0.9;

// environment for ambient light and metal reflections (painted, no files)
const envCube = T.envCubemap(device, HIGH ? 128 : 64);
const lightingSource = pc.EnvLighting.generateLightingSource(envCube);
scene.envAtlas = pc.EnvLighting.generateAtlas(lightingSource);
scene.skyboxIntensity = 1;
scene.skyboxMip = 2;

if (!HIGH) {
  scene.fog.type = pc.FOG_EXP;
  scene.fog.color = hex('#BFE3FF');
  scene.fog.density = 0.0022;
}

// ---------------------------------------------------------------- layers
const worldLayer = scene.layers.getLayerById(pc.LAYERID_WORLD);
const floorLayer = new pc.Layer({ name: 'Floor' });
scene.layers.insert(floorLayer, scene.layers.getOpaqueIndex(worldLayer) + 1);

// ---------------------------------------------------------------- materials
const texSize = HIGH ? 1024 : 512;
const marbleTile = T.toTexture(device, T.marbleCanvas(texSize, { tiles: 2 }), { repeat: true, name: 'marbleTile' });
const marblePlain = T.toTexture(device, T.marbleCanvas(texSize, { seam: false, tint: [244, 247, 255], warm: 0.15 }), { repeat: true, name: 'marblePlain' });
const marbleSoft = T.toTexture(device, T.marbleCanvas(texSize, { seam: false, tint: [246, 248, 255], vein: [196, 214, 240], warm: 0.1 }), { repeat: true, name: 'marbleSoft' });

function std(opts) {
  const m = new pc.StandardMaterial();
  m.useMetalness = true;
  m.metalness = 0;
  m.gloss = 0.5;
  Object.assign(m, opts);
  m.update();
  return m;
}
const mat = {
  marble: std({ diffuseMap: marblePlain, diffuseMapTiling: new pc.Vec2(2, 4), gloss: 0.62, metalness: 0 }),
  wall: std({ diffuseMap: marbleSoft, diffuseMapTiling: new pc.Vec2(4, 4), diffuse: hex('#EEF3FF'), gloss: 0.45 }),
  saffron: std({ diffuse: hex(PALETTE.saffron), metalness: 0.78, gloss: 0.76 }),
  orange: std({ diffuse: hex(PALETTE.orange), metalness: 0.8, gloss: 0.72 }),
  royal: std({ diffuse: hex(PALETTE.royal), metalness: 0, gloss: 0.55 }),
  royalDeep: std({ diffuse: hex(PALETTE.royalDeep), metalness: 0, gloss: 0.4 }),
  glowLight: std({ diffuse: new pc.Color(0, 0, 0), emissive: hex(PALETTE.light), emissiveIntensity: 3.5, useLighting: false }),
  glowSaffron: std({ diffuse: new pc.Color(0, 0, 0), emissive: hex(PALETTE.saffron), emissiveIntensity: 4, useLighting: false }),
  glowWhite: std({ diffuse: new pc.Color(0, 0, 0), emissive: hex('#FFF4D6'), emissiveIntensity: 6, useLighting: false })
};

// ---------------------------------------------------------------- helpers
function addMesh(mesh, material, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], parent = app.root, layer = null, cast = true, receive = true, name = 'mesh' } = {}) {
  const e = new pc.Entity(name);
  e.addComponent('render', {
    meshInstances: [new pc.MeshInstance(mesh, material)],
    castShadows: cast,
    receiveShadows: receive,
    layers: layer ? [layer.id] : [pc.LAYERID_WORLD]
  });
  e.setLocalPosition(...pos);
  e.setLocalEulerAngles(...rot);
  e.setLocalScale(...scale);
  parent.addChild(e);
  return e;
}
const boxMesh = pc.Mesh.fromGeometry(device, new pc.BoxGeometry({ halfExtents: new pc.Vec3(0.5, 0.5, 0.5) }));
const sphereMesh = pc.Mesh.fromGeometry(device, new pc.SphereGeometry({ radius: 1, latitudeBands: 24, longitudeBands: 32 }));
function box(cx, cy, cz, sx, sy, sz, material, opts = {}) {
  return addMesh(boxMesh, material, { pos: [cx, cy, cz], scale: [sx, sy, sz], ...opts });
}
// box from min/max corners
function boxMM(x0, y0, z0, x1, y1, z1, material, opts = {}) {
  return box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), material, opts);
}
function omni(pos, color, intensity, range, opts = {}) {
  const e = new pc.Entity('omni');
  e.addComponent('light', { type: 'omni', color: hex(color), intensity, range, castShadows: false, falloffMode: pc.LIGHTFALLOFF_INVERSESQUARED, layers: [pc.LAYERID_WORLD, floorLayer.id], ...opts });
  e.setPosition(...pos);
  app.root.addChild(e);
  return e;
}

// ---------------------------------------------------------------- floor (reflective)
const hallLen = HALL.zMax - HALL.zMin;
const inlayCanvas = T.floorInlayCanvas(HIGH ? 768 : 512, HIGH ? 1824 : 1216, HALL, PORTALS, colorOf);
const inlayTex = T.toTexture(device, inlayCanvas, { name: 'inlay' });
const floorMat = new pc.StandardMaterial();
floorMat.useMetalness = false;
floorMat.diffuseMap = marbleTile;
floorMat.diffuseMapTiling = new pc.Vec2((HALL.halfW * 2) / 4, hallLen / 4);
floorMat.specular = new pc.Color(0.24, 0.26, 0.28);
floorMat.gloss = 0.93;
floorMat.emissiveMap = inlayTex;
floorMat.emissive = new pc.Color(1, 1, 1);
floorMat.emissiveIntensity = 2.2;
if (DBG.includes('mirror')) { floorMat.diffuse = new pc.Color(0, 0, 0); floorMat.diffuseMap = null; floorMat.specular = new pc.Color(1, 1, 1); floorMat.gloss = 1; }
if (DBG.includes('noref')) { floorMat.specular = new pc.Color(0, 0, 0); }
floorMat.update();
addMesh(G.floorQuad(device, HALL.halfW, HALL.zMax, HALL.zMin), floorMat, { layer: floorLayer, cast: false, name: 'floor' });

// central seal decal (floor layer so the mirror camera does not double it)
const sealTex = T.toTexture(device, T.sealCanvas(HIGH ? 1024 : 512), { name: 'seal' });
const sealMat = new pc.StandardMaterial();
sealMat.diffuse = new pc.Color(0, 0, 0);
sealMat.useLighting = false;
sealMat.emissiveMap = sealTex;
sealMat.emissive = new pc.Color(1, 1, 1);
sealMat.emissiveIntensity = 1.8;
sealMat.opacityMap = sealTex;
sealMat.opacityMapChannel = 'a';
sealMat.blendType = pc.BLEND_ADDITIVEALPHA;
sealMat.depthWrite = false;
sealMat.update();
addMesh(G.quad(device, 9.6, 9.6), sealMat, { pos: [0, 0.015, HALL.sealZ], rot: [-90, 0, 0], layer: floorLayer, cast: false, name: 'seal' });

// ---------------------------------------------------------------- columns
const colProfile = [
  [0.86, 0.5], [0.86, 0.6], [0.8, 0.68], [0.74, 0.74], [0.74, 0.82], [0.68, 0.9], [0.64, 1.0]
];
for (let y = 1.0; y <= 12.6; y += 0.4) {
  const t = (y - 1) / 11.6;
  colProfile.push([0.64 - 0.07 * t * t + 0.02 * Math.sin(t * Math.PI), y]);
}
colProfile.push([0.6, 12.75], [0.6, 12.9], [0.6, 13.0], [0.7, 13.2], [0.84, 13.4], [0.93, 13.55], [0.94, 13.62]);
const colMesh = G.lathe(device, colProfile, HIGH ? 64 : 40, { count: 20, depth: 0.07, y0: 1.1, y1: 12.5 });
const ringMesh = G.lathe(device, [[0.7, 0], [0.76, 0.05], [0.77, 0.12], [0.76, 0.19], [0.7, 0.24]], 48);
const bandMesh = G.lathe(device, [[0.66, 0], [0.665, 0.04], [0.665, 0.12], [0.66, 0.16]], 48);
const columns = [];
for (const side of [-1, 1]) {
  for (const z of COL_Z) {
    const x = side * HALL.colX;
    box(x, 0.25, z, 1.9, 0.5, 1.9, mat.marble, { name: 'plinth' });
    box(x, 0.53, z, 1.75, 0.06, 1.75, mat.saffron, { name: 'plinthTrim' });
    addMesh(colMesh, mat.marble, { pos: [x, 0, z], name: 'column' });
    addMesh(ringMesh, mat.saffron, { pos: [x, 0.62, z], name: 'baseRing' });
    addMesh(ringMesh, mat.saffron, { pos: [x, 12.62, z], scale: [0.86, 1, 0.86], name: 'neckRing' });
    addMesh(bandMesh, mat.glowLight, { pos: [x, 1.25, z], cast: false, name: 'glowBand' });
    box(x, 13.82, z, 2.1, 0.4, 2.1, mat.marble, { name: 'abacus' });
    box(x, 14.05, z, 2.15, 0.06, 2.15, mat.saffron, { name: 'abacusTrim' });
    columns.push({ x, z });
  }
}
// entablature along each colonnade
for (const side of [-1, 1]) {
  const x = side * HALL.colX;
  boxMM(x - 0.8, 14.0, HALL.zMax, x + 0.8, 15.0, HALL.zMin, mat.marble, { name: 'entablature' });
  boxMM(x - 0.82, 14.32, HALL.zMax, x + 0.82, 14.42, HALL.zMin, mat.saffron, { name: 'frieze' });
  // glowing frieze line facing the nave
  boxMM(x - side * 0.83 - 0.01, 14.6, HALL.zMax, x - side * 0.83 + 0.01, 14.66, HALL.zMin, mat.glowSaffron, { cast: false, name: 'friezeGlow' });
}

// ---------------------------------------------------------------- vault
const vaultTex = T.toTexture(device, T.vaultCanvas(1024, 256), { repeat: true, name: 'vault' });
const vaultEm = T.toTexture(device, T.vaultStarsCanvas(1024, 256), { repeat: true, name: 'vaultStars' });
const vaultMat = std({ diffuseMap: vaultTex, emissiveMap: vaultEm, emissive: new pc.Color(1, 1, 1), emissiveIntensity: 1.6, gloss: 0.35 });
vaultMat.cull = pc.CULLFACE_NONE; vaultMat.update();
const vaultEntity = addMesh(G.vault(device, HALL.vaultR, HALL.zMax, HALL.zMin, 48, 24, 8), vaultMat, { pos: [0, HALL.springY, 0], name: 'vault' });
// ribs
const ribMesh = G.sweep(device, G.semicirclePath(HALL.vaultR - 0.15, 48), 0.55, 0.6);
for (const z of COL_Z) addMesh(ribMesh, mat.saffron, { pos: [0, HALL.springY, z], name: 'rib' });
// oculus at the crown above the seal
const oculusTex = T.toTexture(device, T.roseCanvas(512), { name: 'oculus' });
const oculusMat = std({ diffuse: new pc.Color(0, 0, 0), emissiveMap: oculusTex, emissive: new pc.Color(1, 1, 1), emissiveIntensity: 3, useLighting: false });
addMesh(G.quad(device, 3.4, 3.4), oculusMat, { pos: [0, HALL.springY + HALL.vaultR - 0.08, HALL.sealZ], rot: [90, 0, 0], cast: false, name: 'oculus' });
// aisle ceilings and roof shell
for (const side of [-1, 1]) {
  boxMM(side * 8.8, 15.0, HALL.zMax, side * 12.6, 15.6, HALL.zMin, mat.royal, { name: 'aisleCeiling' });
}
boxMM(-12.6, HALL.springY + HALL.vaultR + 0.2, HALL.zMax + 0.6, 12.6, HALL.springY + HALL.vaultR + 0.8, HALL.zMin - 0.6, mat.royalDeep, { name: 'roof' });
for (const side of [-1, 1]) boxMM(side * 8.6, 15.0, HALL.zMax + 0.6, side * 12.6, HALL.springY + HALL.vaultR + 0.5, HALL.zMin - 0.6, mat.royalDeep, { name: 'roofFill' });

// ---------------------------------------------------------------- outer walls with windows
const traceryTex = T.toTexture(device, T.traceryCanvas(256, 640), { srgb: false, name: 'tracery' });
const traceryMat = std({ diffuse: hex('#F2F5FF'), opacityMap: traceryTex, opacityMapChannel: 'a', alphaTest: 0.5, gloss: 0.4 });
traceryMat.cull = pc.CULLFACE_NONE; traceryMat.update();
const skyTex = T.toTexture(device, T.skyPaneCanvas(64, 256), { name: 'sky' });
const skyMat = std({ diffuse: new pc.Color(0, 0, 0), emissiveMap: skyTex, emissive: new pc.Color(1, 1, 1), emissiveIntensity: 2.6, useLighting: false });
const WIN = { y0: 3, y1: 13, hw: 1.6 };
// the west window bay at z 5.5 is the round-arched doorway into the Tech Complex
const TECHD = { z: 5.5, hw: 1.9, jamb: 4.6 };
const windows = [];
const wallTop = 15.6;
for (const side of [-1, 1]) {
  const xi = side * HALL.halfW, xo = side * (HALL.halfW + 0.6);
  // wainscot trim (broken by the Tech Complex door on the west wall)
  const wSpans = side < 0 ? [[HALL.zMax, TECHD.z + TECHD.hw], [TECHD.z - TECHD.hw, HALL.zMin]] : [[HALL.zMax, HALL.zMin]];
  for (const [za, zb] of wSpans) {
    boxMM(xi - side * 0.05, 0, za, xi, 1.1, zb, mat.royal, { name: 'wainscot' });
    boxMM(xi - side * 0.07, 1.1, za, xi, 1.18, zb, mat.saffron, { name: 'wainscotTrim' });
  }
  let zCursor = HALL.zMax;
  for (const bz of BAYS) {
    const isPortal = isPortalBay(side, bz);
    if (isPortal) continue;
    if (side < 0 && bz === TECHD.z) {
      boxMM(xi, 0, zCursor, xo, wallTop, bz + TECHD.hw, mat.wall, { name: 'wall' });
      boxMM(xi, TECHD.jamb + TECHD.hw, bz + TECHD.hw, xo, wallTop, bz - TECHD.hw, mat.wall, { name: 'techLintel' });
      zCursor = bz - TECHD.hw;
      continue;
    }
    // solid wall from cursor down to window start
    boxMM(xi, 0, zCursor, xo, wallTop, bz + WIN.hw, mat.wall, { name: 'wall' });
    boxMM(xi, 0, bz + WIN.hw, xo, WIN.y0, bz - WIN.hw, mat.wall, { name: 'sill' });
    boxMM(xi, WIN.y1, bz + WIN.hw, xo, wallTop, bz - WIN.hw, mat.wall, { name: 'lintel' });
    boxMM(xi - side * 0.12, WIN.y0 - 0.12, bz + WIN.hw + 0.1, xi, WIN.y0, bz - WIN.hw - 0.1, mat.saffron, { name: 'sillTrim' });
    // tracery screen in the opening, sky behind it
    addMesh(G.quad(device, WIN.hw * 2, WIN.y1 - WIN.y0), traceryMat, { pos: [side * (HALL.halfW + 0.3), (WIN.y0 + WIN.y1) / 2, bz], rot: [0, side < 0 ? 90 : -90, 0], name: 'tracery' });
    addMesh(G.quad(device, WIN.hw * 2 + 0.4, WIN.y1 - WIN.y0 + 0.4), skyMat, { pos: [side * (HALL.halfW + 1.4), (WIN.y0 + WIN.y1) / 2, bz], rot: [0, side < 0 ? 90 : -90, 0], cast: false, name: 'sky' });
    windows.push({ side, z: bz });
    zCursor = bz - WIN.hw;
  }
  boxMM(xi, 0, zCursor, xo, wallTop, HALL.zMin, mat.wall, { name: 'wall' });
}
// portal bays were skipped above; make sure their wall is solid
for (const side of [-1, 1]) for (const bz of [...PORTAL_BAYS, ALLEY_Z, MENF_Z]) {
  if (!isPortalBay(side, bz)) continue;
  boxMM(side * HALL.halfW, 0, bz + WIN.hw, side * (HALL.halfW + 0.6), wallTop, bz - WIN.hw, mat.wall, { name: 'portalWall' });
}
// the Tech Complex doorway: arch fill both faces, saffron frame and a light-blue glow line
{
  const fill = std({ diffuseMap: marbleSoft, diffuse: hex('#EEF3FF'), gloss: 0.45 }); fill.cull = pc.CULLFACE_NONE; fill.update();
  const sp = G.spandrel(device, TECHD.hw, TECHD.jamb);
  addMesh(sp, fill, { pos: [-HALL.halfW + 0.002, 0, TECHD.z], rot: [0, 90, 0], name: 'techSpandrel' });
  addMesh(sp, fill, { pos: [-HALL.halfW - 0.602, 0, TECHD.z], rot: [0, -90, 0], name: 'techSpandrel' });
  addMesh(G.sweep(device, G.archPath(TECHD.hw - 0.05, TECHD.jamb, 40), 0.42, 0.72), mat.saffron, { pos: [-HALL.halfW - 0.3, 0, TECHD.z], rot: [0, 90, 0], name: 'techFrame' });
  addMesh(G.sweep(device, G.archPath(TECHD.hw - 0.3, TECHD.jamb, 40), 0.05, 0.74), mat.glowLight, { pos: [-HALL.halfW - 0.3, 0, TECHD.z], rot: [0, 90, 0], cast: false, name: 'techGlow' });
  addMesh(sphereMesh, mat.glowSaffron, { pos: [-HALL.halfW + 0.12, TECHD.jamb + TECHD.hw + 0.22, TECHD.z], scale: [0.2, 0.2, 0.2], cast: false, name: 'techGem' });
}
// pilasters on the wall behind each column
for (const side of [-1, 1]) for (const z of COL_Z) {
  boxMM(side * (HALL.halfW - 0.35), 0, z + 0.55, side * HALL.halfW, 15.0, z - 0.55, mat.marble, { name: 'pilaster' });
}

// ---------------------------------------------------------------- end walls
// north wall, now with the grand doorway into the Headquarters Offices
const HQD = { hw: 3, h: 7.8 };
{
  const top = HALL.springY + HALL.vaultR + 0.6, z0 = HALL.zMin - 0.6, z1 = HALL.zMin;
  boxMM(-12.6, 0, z1, -HQD.hw, top, z0, mat.wall, { name: 'northWall' });
  boxMM(HQD.hw, 0, z1, 12.6, top, z0, mat.wall, { name: 'northWall' });
  boxMM(-HQD.hw, HQD.h, z1, HQD.hw, top, z0, mat.wall, { name: 'northWall' });
  const fill = std({ diffuseMap: marbleSoft, diffuse: hex('#EEF3FF'), gloss: 0.45 }); fill.cull = pc.CULLFACE_NONE; fill.update();
  const sp = G.spandrel(device, HQD.hw, HQD.h - HQD.hw);
  for (const zz of [z1 + 0.002, z0 - 0.002]) addMesh(sp, fill, { pos: [0, 0, zz], name: 'hqSpandrel' });
  addMesh(G.sweep(device, G.archPath(HQD.hw - 0.05, HQD.h - HQD.hw, 40), 0.5, 0.8), mat.saffron, { pos: [0, 0, HALL.zMin - 0.3], name: 'hqFrame' });
  addMesh(G.sweep(device, G.archPath(HQD.hw - 0.32, HQD.h - HQD.hw, 40), 0.05, 0.82), mat.glowLight, { pos: [0, 0, HALL.zMin - 0.3], cast: false, name: 'hqGlow' });
  addMesh(sphereMesh, mat.glowSaffron, { pos: [0, HQD.h + 0.25, HALL.zMin + 0.12], scale: [0.24, 0.24, 0.24], cast: false, name: 'hqGem' });
}
// south wall, now with the grand arch into the Casbah Plaza Mall (opening x -3.2..3.2, arch top 9.7)
const CSD = { hw: 3.2, jamb: 6.5 };
{
  const top = HALL.springY + HALL.vaultR + 0.6, z0 = HALL.zMax, z1 = HALL.zMax + 0.6, h = CSD.jamb + CSD.hw;
  boxMM(-12.6, 0, z1, -CSD.hw, top, z0, mat.wall, { name: 'southWall' });
  boxMM(CSD.hw, 0, z1, 12.6, top, z0, mat.wall, { name: 'southWall' });
  boxMM(-CSD.hw, h, z1, CSD.hw, top, z0, mat.wall, { name: 'southWall' });
  const fill = std({ diffuseMap: marbleSoft, diffuse: hex('#EEF3FF'), gloss: 0.45 }); fill.cull = pc.CULLFACE_NONE; fill.update();
  addMesh(G.spandrel(device, CSD.hw, CSD.jamb), fill, { pos: [0, 0, z0 - 0.002], name: 'casbahSpandrelHall' });
}
// rose window above the banner
const roseTex = T.toTexture(device, T.roseCanvas(HIGH ? 1024 : 512), { name: 'rose' });
const roseMat = std({ diffuse: new pc.Color(0, 0, 0), emissiveMap: roseTex, emissive: new pc.Color(1, 1, 1), emissiveIntensity: 2.6, useLighting: false });
addMesh(G.quad(device, 7, 7), roseMat, { pos: [0, 19.3, HALL.zMin + 0.02], cast: false, name: 'rose' });
const roseRing = G.lathe(device, [[3.45, 0], [3.75, 0], [3.8, 0.2], [3.75, 0.35], [3.45, 0.35]], 64);
addMesh(roseRing, mat.saffron, { pos: [0, 19.3, HALL.zMin + 0.02], rot: [90, 0, 0], name: 'roseRing' });

// south grand doors (decor)
const doorArch = G.sweep(device, G.archPath(3.2, 6.5, 40), 0.6, 0.6);
addMesh(doorArch, mat.saffron, { pos: [0, 0, HALL.zMax - 0.3], name: 'doorFrame' });
addMesh(G.sweep(device, G.archPath(2.95, 6.5, 40), 0.05, 0.62), mat.glowSaffron, { pos: [0, 0, HALL.zMax - 0.3], cast: false, name: 'casbahGlow' });
addMesh(sphereMesh, mat.glowSaffron, { pos: [0, 9.95, HALL.zMax - 0.62], scale: [0.24, 0.24, 0.24], cast: false, name: 'casbahGem' });
{
  const lc = T.labelCanvas(CASBAH.door, PALETTE.orange, HIGH ? 1024 : 512, HIGH ? 160 : 80);
  const lt = T.toTexture(device, lc, { name: 'casbahLabel' });
  const lm = new pc.StandardMaterial();
  lm.diffuse = new pc.Color(0, 0, 0); lm.useLighting = false; lm.emissiveMap = lt; lm.emissive = new pc.Color(1, 1, 1); lm.emissiveIntensity = 3;
  lm.opacityMap = lt; lm.opacityMapChannel = 'a'; lm.blendType = pc.BLEND_ADDITIVEALPHA; lm.depthWrite = false; lm.update();
  addMesh(G.quad(device, 6.4, 1.0), lm, { pos: [0, 10.95, HALL.zMax - 0.66], rot: [0, 180, 0], cast: false, name: 'casbahLabel' });
}

// ---------------------------------------------------------------- motto banner
const bannerW = 16, bannerH = 5.4, bannerY = 12.6, bannerZ = HALL.zMin + 0.35;
const clothTex = T.toTexture(device, T.bannerClothCanvas(512, 160), { name: 'cloth' });
const clothMat = std({ diffuseMap: clothTex, gloss: 0.3, metalness: 0 });
clothMat.cull = pc.CULLFACE_NONE; clothMat.update();
addMesh(G.quad(device, bannerW, bannerH), clothMat, { pos: [0, bannerY, bannerZ], name: 'banner' });
box(0, bannerY + bannerH / 2 + 0.12, bannerZ + 0.05, bannerW + 1.2, 0.18, 0.18, mat.saffron, { name: 'bannerRod' });
for (const s of [-1, 1]) addMesh(sphereMesh, mat.saffron, { pos: [s * (bannerW / 2 + 0.75), bannerY + bannerH / 2 + 0.12, bannerZ + 0.05], scale: [0.22, 0.22, 0.22], name: 'finial' });
const mottoCanvas = T.makeCanvas(HIGH ? 2048 : 1024, HIGH ? 666 : 333);
T.drawMotto(mottoCanvas, 0, 0, MOTTO_STACK);
const mottoTex = T.toTexture(device, mottoCanvas, { mips: false, name: 'motto' });
const mottoMat = new pc.StandardMaterial();
mottoMat.diffuse = new pc.Color(0, 0, 0);
mottoMat.useLighting = false;
mottoMat.emissiveMap = mottoTex;
mottoMat.emissive = new pc.Color(1, 1, 1);
mottoMat.emissiveIntensity = 1.4;
mottoMat.blendType = pc.BLEND_ADDITIVE;
mottoMat.depthWrite = false;
mottoMat.update();
addMesh(G.quad(device, bannerW - 0.6, (bannerW - 0.6) * (mottoCanvas.height / mottoCanvas.width)), mottoMat, { pos: [0, bannerY - 0.05, bannerZ + 0.03], cast: false, name: 'motto' });
const bannerLight = omni([0, bannerY, bannerZ + 4], PALETTE.saffron, 0, 14);
// sign over the grand doorway
{
  const lc = T.labelCanvas(HQ.doorLabel, PALETTE.light, HIGH ? 1024 : 512, HIGH ? 160 : 80);
  const lt = T.toTexture(device, lc, { name: 'hqLabel' });
  const lm = new pc.StandardMaterial();
  lm.diffuse = new pc.Color(0, 0, 0); lm.useLighting = false; lm.emissiveMap = lt; lm.emissive = new pc.Color(1, 1, 1); lm.emissiveIntensity = 3;
  lm.opacityMap = lt; lm.opacityMapChannel = 'a'; lm.blendType = pc.BLEND_ADDITIVEALPHA; lm.depthWrite = false; lm.update();
  addMesh(G.quad(device, 6.4, 1.0), lm, { pos: [0, 8.95, HALL.zMin + 0.06], cast: false, name: 'hqLabel' });
}

// ---------------------------------------------------------------- central emblem
const emblem = new pc.Entity('emblem');
emblem.setPosition(0, EMB_Y, HALL.sealZ);
app.root.addChild(emblem);
const ringA = new pc.Entity('ringA'); emblem.addChild(ringA);
const ringB = new pc.Entity('ringB'); ringA.addChild(ringB);
const ringC = new pc.Entity('ringC'); ringB.addChild(ringC);
const torus = (ringRadius, tubeRadius) => pc.Mesh.fromGeometry(device, new pc.TorusGeometry({ ringRadius, tubeRadius, segments: 96, sides: 20 }));
addMesh(torus(2.3, 0.12), mat.saffron, { parent: ringA, rot: [90, 0, 0], name: 'r1' });
addMesh(torus(1.8, 0.1), mat.orange, { parent: ringB, rot: [0, 0, 90], name: 'r2' });
addMesh(torus(1.32, 0.06), mat.glowLight, { parent: ringC, cast: false, name: 'r3' });
addMesh(sphereMesh, mat.glowWhite, { parent: emblem, scale: [0.5, 0.5, 0.5], cast: false, name: 'core' });
const coreHalo = addMesh(sphereMesh, std({ diffuse: new pc.Color(0, 0, 0), emissive: hex(PALETTE.saffron), emissiveIntensity: 1.2, useLighting: false, opacity: 0.25, blendType: pc.BLEND_ADDITIVE, depthWrite: false }), { parent: emblem, scale: [0.85, 0.85, 0.85], cast: false, name: 'halo' });
const houseStars = new pc.Entity('houseStars'); emblem.addChild(houseStars);
for (let i = 0; i < 13; i++) {
  const a = (i / 13) * Math.PI * 2;
  addMesh(sphereMesh, i % 4 === 0 ? mat.glowSaffron : mat.glowLight, { parent: houseStars, pos: [Math.cos(a) * 2.9, Math.sin(a * 2) * 0.25, Math.sin(a) * 2.9], scale: [0.07, 0.07, 0.07], cast: false, name: 'house' });
}
const emblemLight = omni([0, EMB_Y + 1.2, HALL.sealZ], PALETTE.saffron, 1.1, 12);

// light column from the oculus down to the seal (stylized, both tiers)
const beamShader = {
  uniqueName: 'gh-beam',
  vertexGLSL: `
    attribute vec3 aPosition; attribute vec2 aUv0;
    uniform mat4 matrix_model; uniform mat4 matrix_viewProjection;
    varying vec2 vUv; varying vec3 vW;
    void main(){ vUv = aUv0; vec4 w = matrix_model * vec4(aPosition,1.0); vW = w.xyz; gl_Position = matrix_viewProjection * w; }`,
  fragmentGLSL: `
    varying vec2 vUv; varying vec3 vW;
    uniform vec3 uColor; uniform float uLevel; uniform float uTime;
    void main(){
      float along = vUv.y;
      float fade = smoothstep(0.0, 0.25, along) * smoothstep(1.0, 0.6, along);
      float rim = pow(sin(vUv.x * 3.14159265), 2.0);
      float flick = 0.85 + 0.15 * sin(vUv.x * 40.0 + uTime * 0.7 + along * 6.0);
      gl_FragColor = vec4(uColor * fade * flick * uLevel * (0.35 + 0.65 * rim), 1.0);
    }`,
  attributes: { aPosition: pc.SEMANTIC_POSITION, aUv0: pc.SEMANTIC_TEXCOORD0 }
};
function additiveShaderMat(desc, uniforms) {
  const m = new pc.ShaderMaterial(desc);
  m.blendType = pc.BLEND_ADDITIVE;
  m.depthWrite = false;
  m.cull = pc.CULLFACE_NONE;
  for (const [k, v] of Object.entries(uniforms)) m.setParameter(k, v);
  m.update();
  return m;
}
const beamMat = additiveShaderMat(beamShader, { uColor: [0.55, 0.8, 1.0], uLevel: HIGH ? 0.12 : 0.1, uTime: 0 });
const beamMesh = pc.Mesh.fromGeometry(device, new pc.CylinderGeometry({ radius: 1.6, height: 22, heightSegments: 1, capSegments: 32 }));
addMesh(beamMesh, beamMat, { pos: [0, 11.5, HALL.sealZ], scale: [1, 1, 1], cast: false, receive: false, name: 'beam' });

// ---------------------------------------------------------------- portals
const portalShader = {
  uniqueName: 'gh-portal',
  vertexGLSL: beamShader.vertexGLSL,
  fragmentGLSL: `
    varying vec2 vUv; varying vec3 vW;
    uniform vec3 uColor; uniform float uTime; uniform float uHover; uniform float uLevel;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
      return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    void main(){
      vec2 p = vec2(vUv.x * 2.0 - 1.0, (1.0 - vUv.y) * 2.0 - 1.0);
      vec2 d = (p - vec2(0.0, 0.05)) * vec2(1.0, 0.62);
      float r = length(d);
      float a = atan(d.y, d.x);
      float sw = n(vec2(a * 2.5 + r * 6.0 - uTime * 0.9, r * 5.0 - uTime * 0.6));
      float sw2 = n(vec2(a * 5.0 - uTime * 0.5, r * 12.0 + uTime));
      float rings = pow(0.5 + 0.5 * sin(r * 22.0 - uTime * 3.0), 6.0);
      float core = exp(-r * 4.0);
      float spiral = pow(0.5 + 0.5 * sin(a * 3.0 + r * 14.0 - uTime * 2.2), 3.0);
      float spark = step(0.985, h(floor(vec2(a * 18.0, r * 30.0 - uTime * 4.0))));
      vec3 base = uColor * (0.12 + 1.9 * sw * sw2) * (0.6 + 0.8 * spiral);
      vec3 col = base + uColor * rings * 1.4 + vec3(1.0, 0.97, 0.9) * (core * 2.6 + spark * 2.0);
      float edge = smoothstep(0.5, 1.0, r);
      col += uColor * edge * 2.0;
      gl_FragColor = vec4(col * uLevel * (1.0 + uHover * 0.9), 1.0);
    }`,
  attributes: { aPosition: pc.SEMANTIC_POSITION, aUv0: pc.SEMANTIC_TEXCOORD0 }
};
const portalFrame = G.sweep(device, G.archPath(2.15, 5.0, 40), 0.42, 0.5);
const portalRecess = G.archPanel(device, 2.4, 5.0);
const portalSurface = G.archPanel(device, 1.94, 5.0);
const pickables = [];
const portalObjs = [];
const srgbToLinear = (c) => [c.r, c.g, c.b].map((v) => Math.pow(v, 2.2));
for (const p of PORTALS) {
  const color = hex(colorOf(p.color));
  const root = new pc.Entity('portal-' + p.id);
  root.setPosition(p.side * (HALL.halfW - 0.05), 0, p.z);
  root.setEulerAngles(0, p.side < 0 ? 90 : -90, 0);
  app.root.addChild(root);
  addMesh(portalRecess, mat.royalDeep, { parent: root, pos: [0, 0, 0.02], name: 'recess' });
  const sm = new pc.ShaderMaterial(portalShader);
  sm.setParameter('uColor', srgbToLinear(color));
  sm.setParameter('uTime', 0); sm.setParameter('uHover', 0); sm.setParameter('uLevel', 1.0);
  sm.update();
  addMesh(portalSurface, sm, { parent: root, pos: [0, 0, 0.12], cast: false, name: 'surface' });
  addMesh(portalFrame, mat.saffron, { parent: root, pos: [0, 0, 0.3], name: 'frame' });
  // keystone gem
  const isJewel = p.id === 'jewelry', isAlley = p.id === 'studio-alley', isMenf = p.id === 'menfinity';
  const gemMat = std({ diffuse: new pc.Color(0, 0, 0), emissive: isJewel || isAlley ? hex(PALETTE.saffron) : color, emissiveIntensity: 5, useLighting: false });
  addMesh(sphereMesh, gemMat, { parent: root, pos: [0, 7.15 + 0.05, 0.55], scale: [0.2, 0.2, 0.2], cast: false, name: 'gem' });
  // label above
  // the Jewelry Studio door carries a solid royal-blue sign (white letters, saffron glow); the others a glowing label
  const lc = isMenf ? T.menfinitySignCanvas(MENFINITY.signTop, MENFINITY.sign, HIGH ? 1024 : 768, HIGH ? 288 : 216) : isAlley ? T.marqueeSignCanvas(STUDIO_ALLEY.signTop, STUDIO_ALLEY.sign, HIGH ? 1024 : 768, HIGH ? 288 : 216) : isJewel ? T.studioSignCanvas(JEWELRY.sign, HIGH ? 1024 : 768, HIGH ? 192 : 144) : T.labelCanvas(p.name.toUpperCase(), colorOf(p.color), HIGH ? 1024 : 512, HIGH ? 192 : 96);
  const lt = T.toTexture(device, lc, { name: 'label' });
  const lm = new pc.StandardMaterial();
  lm.diffuse = new pc.Color(0, 0, 0); lm.useLighting = false;
  lm.emissiveMap = lt; lm.emissive = new pc.Color(1, 1, 1); lm.emissiveIntensity = isJewel || isAlley || isMenf ? 1.25 : 3.2;
  lm.opacityMap = lt; lm.opacityMapChannel = 'a';
  if (isJewel || isAlley || isMenf) { lm.blendType = pc.BLEND_NORMAL; lm.alphaTest = 0.02; } else { lm.blendType = pc.BLEND_ADDITIVEALPHA; lm.depthWrite = false; }
  lm.update();
  const signW = isJewel ? 5.4 : 6.2;
  addMesh(G.quad(device, signW, signW * (lc.height / lc.width)), lm, { parent: root, pos: [0, 8.4, 0.35], cast: false, name: isAlley ? 'alleySign' : isMenf ? 'menfinitySign' : isJewel ? 'studioSign' : 'label' });
  // threshold step
  addMesh(boxMesh, mat.saffron, { parent: root, pos: [0, 0.06, 0.9], scale: [4.9, 0.12, 1.3], name: 'step' });
  const lc2 = hex(colorOf(p.color)); lc2.lerp(lc2, new pc.Color(1, 1, 1), 0.35);
  const light = omni([p.side * (HALL.halfW - 1.6), 2.6, p.z], '#ffffff', 1.0, 7); light.light.color = lc2;
  const obj = { ...p, root, mat: sm, light, hover: 0, base: 1.0 };
  portalObjs.push(obj);
  // pick volume in world space
  const xMin = p.side < 0 ? -HALL.halfW : HALL.halfW - 1.2, xMax = p.side < 0 ? -HALL.halfW + 1.2 : HALL.halfW;
  pickables.push({ kind: 'portal', obj, aabb: aabbMM(xMin, 0, p.z - 2.3, xMax, 7.4, p.z + 2.3) });
}
function aabbMM(x0, y0, z0, x1, y1, z1) {
  const c = new pc.Vec3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const h = new pc.Vec3(Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, Math.abs(z1 - z0) / 2);
  return new pc.BoundingBox(c, h);
}
pickables.push({ kind: 'motto', aabb: aabbMM(-bannerW / 2, bannerY - bannerH / 2, bannerZ - 0.3, bannerW / 2, bannerY + bannerH / 2, bannerZ + 0.5) });

// ---------------------------------------------------------------- Jewelry Studio door: three Forge pieces framed beside it
// Two freestanding gallery stands flank the door, turned toward the approach; the third piece crowns the wall above the sign.
// Pictures are the studio's own showcase WebPs (same-origin, relative paths) and load only when the visitor nears the door.
const JDOOR = PORTALS.find((p) => p.id === 'jewelry');
const JX = HALL.halfW, JZ = JDOOR.z;
const JEWEL = { stands: [], crest: null, pieces: [], loaded: false, pending: 0, failed: 0, near: false };
{
  const [brooch, pendant, bracelet] = JEWELRY.pieces;
  const backMat = std({ diffuse: hex(PALETTE.royal), gloss: 0.55 });
  const whiteMat = std({ diffuse: hex(PALETTE.white), gloss: 0.6 });
  function pictureMat() {
    const m = new pc.StandardMaterial();
    m.useMetalness = true; m.metalness = 0; m.gloss = 0.25;
    m.diffuse = new pc.Color(0.06, 0.1, 0.3); m.emissive = new pc.Color(0, 0, 0); m.emissiveIntensity = 0;
    m.update(); return m;
  }
  function plateMat(title) {
    const c = T.piecePlateCanvas(title, HIGH ? 512 : 384, HIGH ? 96 : 72);
    const t = T.toTexture(device, c, { name: 'plate' });
    const m = std({ diffuse: new pc.Color(0, 0, 0), emissiveMap: t, emissive: new pc.Color(1, 1, 1), emissiveIntensity: 0.95, useLighting: false });
    return { m, aspect: c.height / c.width };
  }
  // a framed piece in root-local space, facing +z: royal-blue mat, saffron frame, white title plate below
  function framed(root, item, w, plate = true) {
    const h = w * item.h / item.w, bw = 0.08, matW = 0.1;
    addMesh(boxMesh, backMat, { parent: root, pos: [0, 0, 0.02], scale: [w + matW * 2 + bw * 2, h + matW * 2 + bw * 2, 0.04], name: 'pieceMat' });
    addMesh(G.mergedBoxes(device, [
      { c: [0, h / 2 + matW + bw / 2, 0.06], s: [w + matW * 2 + bw * 2, bw, 0.07] }, { c: [0, -h / 2 - matW - bw / 2, 0.06], s: [w + matW * 2 + bw * 2, bw, 0.07] },
      { c: [-w / 2 - matW - bw / 2, 0, 0.06], s: [bw, h + matW * 2, 0.07] }, { c: [w / 2 + matW + bw / 2, 0, 0.06], s: [bw, h + matW * 2, 0.07] }
    ]), mat.saffron, { parent: root, name: 'pieceFrame' });
    const pm = pictureMat();
    addMesh(G.quad(device, w, h), pm, { parent: root, pos: [0, 0, 0.045], cast: false, name: 'piece' });
    if (plate) {
      const { m, aspect } = plateMat(item.title);
      const pw = Math.min(w + 0.25, 1.5);
      addMesh(G.quad(device, pw, pw * aspect), m, { parent: root, pos: [0, -h / 2 - matW - bw - 0.04 - pw * aspect / 2, 0.05], cast: false, name: 'piecePlate' });
    }
    JEWEL.pieces.push({ item, m: pm, fade: -1 });
    return { w: w + matW * 2 + bw * 2, h: h + matW * 2 + bw * 2 };
  }
  // freestanding stands: white marble base, saffron post, the framed piece at eye level
  const standAt = [
    { item: brooch, x: JX - 1.45, z: JZ - 3.15 },
    { item: bracelet, x: JX - 1.45, z: JZ + 3.15 }
  ];
  for (const sd of standAt) {
    const root = new pc.Entity('jewel-stand-' + sd.item.id);
    root.setPosition(sd.x, 0, sd.z);
    // face the approach to the door, a little inside the nave
    const yaw = Math.atan2(JX - 7.5 - sd.x, (JZ + (sd.z - JZ) * 0.35) - sd.z) * pc.math.RAD_TO_DEG;
    root.setEulerAngles(0, yaw, 0);
    app.root.addChild(root);
    addMesh(boxMesh, mat.marble, { parent: root, pos: [0, 0.09, 0], scale: [1.0, 0.18, 0.6], name: 'standBase' });
    addMesh(boxMesh, mat.saffron, { parent: root, pos: [0, 0.2, 0], scale: [1.04, 0.04, 0.64], name: 'standBaseTrim' });
    addMesh(boxMesh, mat.saffron, { parent: root, pos: [0, 0.75, -0.06], scale: [0.09, 1.2, 0.09], name: 'standPost' });
    const fr = new pc.Entity('jewel-frame'); fr.setLocalPosition(0, 2.2, 0); fr.setLocalEulerAngles(-4, 0, 0); root.addChild(fr);
    const size = framed(fr, sd.item, 1.25);
    omni([sd.x + Math.sin(yaw * pc.math.DEG_TO_RAD) * 1.1, 2.6, sd.z + Math.cos(yaw * pc.math.DEG_TO_RAD) * 1.1], '#FFF2D8', HIGH ? 0.5 : 0.42, 3.0);
    JEWEL.stands.push({ id: sd.item.id, x: sd.x, z: sd.z, yaw, root });
    const hw = 0.75;
    pickables.push({ kind: 'jewelpiece', obj: sd.item, aabb: aabbMM(sd.x - hw, 0.9, sd.z - hw, sd.x + hw, 2.2 + size.h / 2 + 0.1, sd.z + hw) });
  }
  // the crest: the tassel pendant above the sign, on the wall
  {
    const root = new pc.Entity('jewel-crest');
    root.setPosition(JX - 0.04, 11.0, JZ);
    root.setEulerAngles(0, -90, 0);
    app.root.addChild(root);
    const size = framed(root, pendant, 1.55, false);
    omni([JX - 1.6, 11.0, JZ], '#FFF2D8', HIGH ? 0.7 : 0.55, 4.0);
    JEWEL.crest = { root, y: 11.0, size };
    pickables.push({ kind: 'jewelpiece', obj: pendant, aabb: aabbMM(JX - 0.4, 11.0 - size.h / 2, JZ - size.w / 2, JX, 11.0 + size.h / 2, JZ + size.w / 2) });
  }
}
function loadJewelPieces() {
  if (JEWEL.loaded) return;
  JEWEL.loaded = true;
  for (const pz of JEWEL.pieces) {
    JEWEL.pending++;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      JEWEL.pending--;
      const tex = new pc.Texture(device, { name: 'jewel', width: img.naturalWidth, height: img.naturalHeight, format: pc.PIXELFORMAT_SRGBA8,
        mipmaps: true, minFilter: pc.FILTER_LINEAR_MIPMAP_LINEAR, magFilter: pc.FILTER_LINEAR,
        addressU: pc.ADDRESS_CLAMP_TO_EDGE, addressV: pc.ADDRESS_CLAMP_TO_EDGE, anisotropy: HIGH ? 8 : 4 });
      tex.setSource(img);
      pz.m.diffuseMap = tex; pz.m.emissiveMap = tex; pz.m.emissive = new pc.Color(1, 1, 1); pz.m.update();
      pz.fade = 0;
    };
    img.onerror = () => { JEWEL.pending--; JEWEL.failed++; console.warn('jewelry piece did not load', pz.item.src); };
    img.src = pz.item.src;
  }
}

// ---------------------------------------------------------------- founder plaque
const PLAQ = { x: 3.4, z: 10.2 };
const plaque = new pc.Entity('plaque');
plaque.setPosition(PLAQ.x, 0, PLAQ.z);
plaque.setEulerAngles(0, 28, 0);
app.root.addChild(plaque);
const pedestal = G.lathe(device, [[0.62, 0], [0.62, 0.12], [0.5, 0.2], [0.42, 0.3], [0.38, 0.9], [0.46, 1.0], [0.56, 1.08], [0.56, 1.12]], 40);
addMesh(pedestal, mat.marble, { parent: plaque, name: 'pedestal' });
addMesh(ringMesh, mat.saffron, { parent: plaque, pos: [0, 0.86, 0], scale: [0.62, 0.8, 0.62], name: 'pedRing' });
const slab = new pc.Entity('slab'); slab.setLocalPosition(0, 1.22, 0); slab.setLocalEulerAngles(-58, 0, 0); plaque.addChild(slab);
addMesh(boxMesh, mat.saffron, { parent: slab, scale: [1.6, 1.12, 0.08], name: 'slabBack' });
const plaqueTex = T.toTexture(device, T.plaqueCanvas(HIGH ? 1024 : 512, HIGH ? 720 : 360, PLAQUE), { name: 'plaque' });
const plaqueMat = std({ diffuseMap: plaqueTex, gloss: 0.7, emissiveMap: plaqueTex, emissive: new pc.Color(1, 1, 1), emissiveIntensity: 0.18 });
addMesh(G.quad(device, 1.48, 1.04), plaqueMat, { parent: slab, pos: [0, 0, 0.045], cast: false, name: 'plaqueFace' });
omni([PLAQ.x - 0.6, 3.0, PLAQ.z + 1.2], '#FFF1D0', 0.9, 6);
pickables.push({ kind: 'plaque', aabb: aabbMM(PLAQ.x - 1.0, 0, PLAQ.z - 1.0, PLAQ.x + 1.0, 1.9, PLAQ.z + 1.0) });

// ---------------------------------------------------------------- Headquarters Offices wing
const hq = buildHQ({
  app, device, mat, std, hex, addMesh, box, boxMM, omni, boxMesh, sphereMesh, PALETTE, HIGH, EYE, aabbMM, vaultMat,
  tex: { marbleTile, marblePlain, marbleSoft }
});
for (const pk of hq.pick) pickables.push(pk);
// ---------------------------------------------------------------- Casbah Plaza Mall wing (through the south arch)
const casbah = buildCasbah({ app, device, mat, std, hex, addMesh, box, boxMM, omni, boxMesh, sphereMesh, HIGH, EYE, aabbMM, toTexture: T.toTexture });
for (const pk of casbah.pick) pickables.push(pk);
Object.assign(hq.office, casbah.office);
// ---------------------------------------------------------------- the Organ Loft (through the radio studio's east door)
const organ = buildOrgan({ app, device, mat, std, hex, addMesh, box, boxMM, omni, sphereMesh, HIGH, EYE, aabbMM, vaultMat, tex: { marbleTile, marbleSoft }, toTexture: T.toTexture, roseCanvas: T.roseCanvas });
for (const pk of organ.pick) pickables.push(pk);
Object.assign(hq.office, organ.office);
for (const b of organ.obstacles) hq.obstacles.push(b);
// ---------------------------------------------------------------- the Tech Complex wing and its Hangar (through the west door)
const hangar = buildHangar({ app, device, mat, std, hex, addMesh, boxMM, omni, sphereMesh, HIGH, EYE, aabbMM, toTexture: T.toTexture });
for (const pk of hangar.pick) pickables.push(pk);
Object.assign(hq.office, hangar.office);
pickables.push({ kind: 'officedoor', id: 'casbah', aabb: aabbMM(-CSD.hw, 0, HALL.zMax - 0.4, CSD.hw, CSD.jamb + CSD.hw, HALL.zMax + 0.7) });
pickables.push({ kind: 'hqdoor', aabb: aabbMM(-HQD.hw, 0, HALL.zMin - 0.7, HQD.hw, HQD.h, HALL.zMin + 0.4) });
for (const d of NAV.DOORS) {
  if (d.id === 'hq' || d.id === 'casbah') continue;
  if (d.id === 'hangar') { pickables.push({ kind: 'officedoor', id: 'hangar', aabb: aabbMM(d.x0 - 0.15, 0, d.z0 - 0.15, d.x1 + 0.15, d.h, d.z1 + 0.15) }); continue; }
  const pad = 0.15;
  pickables.push({ kind: 'officedoor', id: d.id, aabb: aabbMM(d.x0 - pad, 0, d.z0 - pad, d.x1 + pad, d.h, d.z1 + pad) });
}
const OFFICE_BY_ID = hq.office;

// ---------------------------------------------------------------- Khephra
const khephra = buildKhephra({ app, device, std, hex, addMesh, sphereMesh, boxMesh, omni, PALETTE });
khephra.place([1.6, 2.2, 10.5]);
const khephraPick = { kind: 'khephra', aabb: khephra.aabb };
pickables.push(khephraPick);

// ---------------------------------------------------------------- sound: chimes at every door
{
  const notes = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66, 1318.51, 1479.98, 1760.0, 1975.53];
  let i = 0;
  audio.addChime('hq', [0, 3.2, HALL.zMin], notes[i++ % notes.length]);
  for (const c of hq.chimes) audio.addChime(c.id, c.pos, notes[i++ % notes.length]);
  for (const c of casbah.chimes) audio.addChime(c.id, c.pos, notes[i++ % notes.length]);
  audio.addChime(organ.chime.id, organ.chime.pos, notes[i++ % notes.length]);
  for (const c of hangar.chimes) audio.addChime(c.id, c.pos, notes[i++ % notes.length]);
  for (const p of PORTALS) audio.addChime(p.id, [p.side * HALL.halfW, 3, p.z], notes[i++ % notes.length]);
}
let soundFirstOnButton = false;
const startAudio = (e) => {
  if (audio.isStarted()) return;
  if (e && e.target && e.target.closest && e.target.closest('#sound')) soundFirstOnButton = true;
  audio.start();
};
window.addEventListener('pointerdown', startAudio, { capture: true });
window.addEventListener('keydown', startAudio, { capture: true });
ui.onSound(() => {
  if (soundFirstOnButton) { soundFirstOnButton = false; audio.start(); return; }
  audio.toggle();
});
audio.onChange((st) => ui.setSound(st));

// ---------------------------------------------------------------- lights
const sunDir = new pc.Vec3(-0.74, -0.5, -0.34).normalize();
const sun = new pc.Entity('sun');
sun.addComponent('light', {
  type: 'directional',
  layers: [pc.LAYERID_WORLD, floorLayer.id],
  color: hex('#FFF0D2'),
  intensity: 3.2,
  castShadows: true,
  shadowResolution: HIGH ? 2048 : 1024,
  numCascades: HIGH ? 3 : 1,
  cascadeDistribution: 0.55,
  shadowDistance: HIGH ? 75 : 45,
  shadowType: HIGH ? pc.SHADOW_PCF5_32F : pc.SHADOW_PCF3_32F,
  shadowBias: 0.25,
  normalOffsetBias: 0.06
});
if (DBG.includes('noshadow')) sun.light.castShadows = false;
if (DBG.includes('pcf3')) sun.light.shadowType = pc.SHADOW_PCF3_32F;
if (DBG.includes('vsm')) sun.light.shadowType = pc.SHADOW_VSM_16F;
if (DBG.includes('bias')) { sun.light.shadowBias = 0.05; sun.light.normalOffsetBias = 0.02; }
if (DBG.includes('casc1')) sun.light.numCascades = 1;
if (DBG.includes('notrace')) traceryMat.opacity = 1;
sun.setPosition(0, 0, 0);
sun.lookAt(sunDir);
sun.rotateLocal(90, 0, 0);
app.root.addChild(sun);

// soft fills so the hall never falls into gloom
omni([0, 12, 8], '#F4F9FF', 2.0, 28);
omni([0, 12, -24], '#F4F9FF', 2.0, 28);
omni([0, 9, -33], '#FFE9C8', 1.4, 16);
omni([0, 4, 15], '#FFE6C0', 1.0, 14);
for (const side of [-1, 1]) omni([side * 10, 13, -8], '#EEF6FF', 0.8, 18);

// sun shafts: soft additive volumes from each sunlit window down to the floor patch it lights.
// (PlayCanvas volumetric fog can be switched on with ?fog=1; it is off by default, see README)
{
  const shaftShader = {
    uniqueName: 'gh-shaft',
    vertexGLSL: beamShader.vertexGLSL,
    fragmentGLSL: `
      varying vec2 vUv; varying vec3 vW; uniform vec3 uColor; uniform float uLevel; uniform float uTime;
      void main(){
        float along = vUv.y;
        float across = pow(sin(clamp(vUv.x, 0.0, 1.0) * 3.14159265), 0.9);
        float f = smoothstep(0.0, 0.12, along) * mix(1.0, 0.35, along) * smoothstep(1.0, 0.85, along);
        float motes = 0.9 + 0.1 * sin(vW.y * 3.0 + vW.z * 2.0 + uTime * 0.4);
        gl_FragColor = vec4(uColor * f * across * motes * uLevel, 1.0);
      }`,
    attributes: beamShader.attributes
  };
  var shaftMat = additiveShaderMat(shaftShader, { uColor: [1.0, 0.9, 0.7], uLevel: HIGH ? 0.1 : 0.11, uTime: 0 });
  const positions = [], uvs = [], indices = [];
  for (const w of windows.filter((w) => w.side > 0)) {
    const inset = 0.25;
    const c = [
      [HALL.halfW + 0.3, WIN.y0 + inset, w.z - WIN.hw + inset],
      [HALL.halfW + 0.3, WIN.y1 - 1.2, w.z - WIN.hw + inset],
      [HALL.halfW + 0.3, WIN.y1 - 1.2, w.z + WIN.hw - inset],
      [HALL.halfW + 0.3, WIN.y0 + inset, w.z + WIN.hw - inset]
    ];
    const far = c.map((p) => { const t = p[1] / -sunDir.y; return [p[0] + sunDir.x * t, 0.02, p[2] + sunDir.z * t]; });
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, b = positions.length / 3;
      positions.push(...c[i], ...c[j], ...far[j], ...far[i]);
      uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
      indices.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  }
  addMesh(G.meshFrom(device, { positions, uvs, indices }), shaftMat, { cast: false, receive: false, name: 'shafts' });
}
// ---------------------------------------------------------------- particles
const dotTex = T.toTexture(device, T.dotCanvas(64), { name: 'dot' });
const dust = new pc.Entity('dust');
dust.setPosition(0, 7.5, -8.5);
dust.addComponent('particlesystem', {
  numParticles: HIGH ? 700 : 260,
  lifetime: 14,
  rate: 0.02,
  rate2: 0.04,
  preWarm: true,
  loop: true,
  emitterShape: pc.EMITTERSHAPE_BOX,
  emitterExtents: new pc.Vec3(20, 14, 54),
  colorMap: dotTex,
  blendType: pc.BLEND_ADDITIVE,
  lighting: false,
  depthWrite: false,
  scaleGraph: new pc.Curve([0, 0.05, 1, 0.07]),
  scaleGraph2: new pc.Curve([0, 0.025, 1, 0.04]),
  alphaGraph: new pc.Curve([0, 0, 0.2, 0.75, 0.8, 0.75, 1, 0]),
  colorGraph: new pc.CurveSet([[0, 1, 1, 1], [0, 0.93, 1, 0.97], [0, 0.78, 1, 0.9]]),
  velocityGraph: new pc.CurveSet([[0, -0.08], [0, -0.03], [0, -0.08]]),
  velocityGraph2: new pc.CurveSet([[0, 0.08], [0, 0.05], [0, 0.08]])
});
app.root.addChild(dust);

const sparks = new pc.Entity('sparks');
sparks.setPosition(0, bannerY - 1.4, bannerZ + 0.6);
sparks.addComponent('particlesystem', {
  numParticles: HIGH ? 260 : 120,
  lifetime: 2.6,
  rate: 0.004,
  rate2: 0.01,
  loop: false,
  autoPlay: false,
  emitterShape: pc.EMITTERSHAPE_BOX,
  emitterExtents: new pc.Vec3(bannerW, 0.4, 0.2),
  colorMap: dotTex,
  blendType: pc.BLEND_ADDITIVE,
  lighting: false,
  depthWrite: false,
  scaleGraph: new pc.Curve([0, 0.09, 1, 0.02]),
  alphaGraph: new pc.Curve([0, 1, 1, 0]),
  colorGraph: new pc.CurveSet([[0, 1, 1, 1], [0, 0.85, 1, 0.5], [0, 0.4, 1, 0.1]]),
  velocityGraph: new pc.CurveSet([[0, -0.6], [0, 1.2], [0, 0.4]]),
  velocityGraph2: new pc.CurveSet([[0, 0.6], [0, 3.2], [0, 1.6]])
});
app.root.addChild(sparks);

// ---------------------------------------------------------------- camera + post
const camera = new pc.Entity('camera');
camera.addComponent('camera', {
  fov: isTouch ? 68 : 60,
  nearClip: 0.1,
  farClip: 160,
  clearColor: hex('#BFE3FF'),
  layers: [pc.LAYERID_WORLD, floorLayer.id, pc.LAYERID_SKYBOX, pc.LAYERID_IMMEDIATE, pc.LAYERID_UI]
});
app.root.addChild(camera);
camera.camera.horizontalFov = false;

const cf = new pc.CameraFrame(app, camera.camera);
cf.rendering.toneMapping = pc.TONEMAP_NEUTRAL;
cf.rendering.samples = HIGH ? 4 : 2;
cf.rendering.renderTargetScale = HIGH ? 1 : 0.8;
cf.rendering.sharpness = HIGH ? 0.15 : 0.35;
cf.bloom.intensity = 0.022;
cf.bloom.blurLevel = HIGH ? 16 : 12;
cf.bloom.threshold = 0.6;
cf.grading.enabled = true;
cf.grading.saturation = 1.08;
cf.grading.contrast = 1.12;
cf.grading.brightness = 1.0;
cf.vignette.enabled = true;
cf.vignette.intensity = 0.32;
cf.vignette.inner = 0.55;
cf.vignette.outer = 1.25;
cf.vignette.curvature = 0.6;
cf.vignette.color = hex('#0F2E8C');
if (params.get('fog') === '1') {
  cf.volumetricFog.enabled = true;
  cf.volumetricFog.light = sun.light;
  cf.volumetricFog.density = 0.018;
  cf.volumetricFog.heightBase = 0;
  cf.volumetricFog.heightFalloff = 0.02;
  cf.volumetricFog.intensity = 1.4;
  cf.volumetricFog.anisotropy = 0.55;
  cf.volumetricFog.tint = hex('#FFF3DC');
  cf.volumetricFog.ambientColor = hex('#BFE3FF');
  cf.volumetricFog.ambientIntensity = 0.03;
  cf.volumetricFog.maxDistance = 70;
  cf.volumetricFog.steps = 28;
  if (DBG.includes('fogmax')) { cf.volumetricFog.density = 0.08; cf.volumetricFog.intensity = 4; }
}
cf.update();

// mirror camera for the polished floor
const mirror = new pc.Entity('mirrorCam');
mirror.addComponent('camera', {
  layers: [pc.LAYERID_WORLD, pc.LAYERID_SKYBOX],
  priority: -1,
  clearColor: hex('#BFE3FF')
});
mirror.addComponent('script');
const planar = mirror.script.create(PlanarRenderer, {
  properties: {
    sceneCameraEntity: camera,
    mode: 'reflection',
    scale: HIGH ? 0.5 : 0.33,
    mipmaps: true,
    hdr: true,
    planePoint: new pc.Vec3(0, 0, 0),
    planeNormal: new pc.Vec3(0, 1, 0)
  }
});
app.root.addChild(mirror);

// ---------------------------------------------------------------- room menu
const ROOM_MENU = [
  { id: 'hall', label: 'The Great Hall', color: 'saffron' },
  { id: 'jewelry', label: JEWELRY.title, color: 'royal' },
  { id: 'studio-alley', label: STUDIO_ALLEY.title, color: 'orange' },
  { id: 'menfinity', label: MENFINITY.title, color: 'crimson' },
  { id: 'corridor', label: 'HQ Corridor', color: 'light' },
  ...OFFICES.flatMap((o) => o.id === 'radio' ? [{ id: o.id, label: o.name, color: o.color }, { id: 'organ', label: ORGAN_ROOM.name, color: ORGAN_ROOM.color }] : [{ id: o.id, label: o.name, color: o.color }]),
  ...CASBAH_ROOMS.map((o) => ({ id: o.id, label: o.name, color: o.color })),
  ...TECH_ROOMS.map((o) => ({ id: o.id, label: o.name, color: o.color }))
];
const ROOM_VIEW = {
  hall: { pos: [0, EYE, 13.5], look: [0, 7.6, -36] },
  corridor: { pos: [0, EYE, -40.5], look: [0, 3.2, -79] },
  jewelry: { pos: [HALL.halfW - (innerHeight > innerWidth ? 10.5 : 5.8), EYE, PORTALS.find((p) => p.id === 'jewelry').z], look: [HALL.halfW, 3.6, PORTALS.find((p) => p.id === 'jewelry').z] },
  'studio-alley': { pos: [HALL.halfW - (innerHeight > innerWidth ? 10.5 : 5.8), EYE, ALLEY_Z], look: [HALL.halfW, 3.6, ALLEY_Z] },
  menfinity: { pos: [-(HALL.halfW - (innerHeight > innerWidth ? 10.5 : 5.8)), EYE, MENF_Z], look: [-HALL.halfW, 3.6, MENF_Z] }
};
for (const o of OFFICES) ROOM_VIEW[o.id] = OFFICE_BY_ID[o.id].view;
for (const o of CASBAH_ROOMS) ROOM_VIEW[o.id] = OFFICE_BY_ID[o.id].view;
ROOM_VIEW.organ = OFFICE_BY_ID.organ.view;
for (const o of TECH_ROOMS) ROOM_VIEW[o.id] = OFFICE_BY_ID[o.id].view;
ui.buildRooms(ROOM_MENU, NAV.ROOMS);

// ---------------------------------------------------------------- motion: arrival then free look
const END_POSE = { pos: new pc.Vec3(0, EYE, 13.5), target: new pc.Vec3(0, 7.6, -36) };
const PATH = [
  { pos: new pc.Vec3(0, 19.5, -30), target: new pc.Vec3(0, 3.5, -8.5) },
  { pos: new pc.Vec3(-6.5, 11, -15), target: new pc.Vec3(0, 6.0, -8.5) },
  { pos: new pc.Vec3(-2.5, 6.5, 1), target: new pc.Vec3(0, 6.4, -9) },
  { pos: new pc.Vec3(1.2, 3.0, 9), target: new pc.Vec3(0, 6.4, -24) },
  END_POSE
];
const INTRO_LEN = 10.5;
// optional hyperspace clip before the arrival flight (see intro.js for when it plays)
const intro = createIntro({ enabled: !filmFirst && introWanted({ params, high: HIGH, isTouch, shot: autoplayShots }), onDone: () => {} });
const state = {
  mode: 'intro', t: 0,
  yaw: 0, pitch: 0, pos: END_POSE.pos.clone(),
  yawT: 0, pitchT: 0,
  glide: null,
  blend: null,
  ignite: -1,
  time: 0
};
function catmull(pts, t, key) {
  const n = pts.length - 1;
  const f = Math.min(n - 1e-6, Math.max(0, t * n));
  const i = Math.floor(f), u = f - i;
  const p0 = pts[Math.max(0, i - 1)][key], p1 = pts[i][key], p2 = pts[i + 1][key], p3 = pts[Math.min(n, i + 2)][key];
  const out = new pc.Vec3();
  for (const c of ['x', 'y', 'z']) {
    const a = p0[c], b = p1[c], cc = p2[c], d = p3[c];
    out[c] = 0.5 * ((2 * b) + (-a + cc) * u + (2 * a - 5 * b + 4 * cc - d) * u * u + (-a + 3 * b - 3 * cc + d) * u * u * u);
  }
  return out;
}
const ease = (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
function yawPitchFrom(pos, target) {
  const d = target.clone().sub(pos).normalize();
  return { yaw: Math.atan2(-d.x, -d.z) * pc.math.RAD_TO_DEG, pitch: Math.asin(d.y) * pc.math.RAD_TO_DEG };
}
{
  const yp = yawPitchFrom(END_POSE.pos, END_POSE.target);
  state.yaw = state.yawT = yp.yaw; state.pitch = state.pitchT = yp.pitch;
}

function endIntro(skipped) {
  if (state.mode !== 'intro') return;
  intro.cancel();
  state.mode = 'free';
  ui.introDone();
  if (skipped) {
    // quick blend from wherever the flight was to the end pose
    state.blend = { from: camera.getPosition().clone(), fromRot: camera.getRotation().clone(), t: 0 };
  }
  if (state.ignite < 0) ignite();
  setTimeout(() => { if (!ui.isOpen() && !ui.tourOpen()) ui.caption('Khephra, the glowing scarab, keeps you company. Click it for a tour of the offices.', 5200); }, 5200);
}
function ignite() {
  state.ignite = 0;
  sparks.particlesystem.reset();
  sparks.particlesystem.play();
  ui.caption('The motto takes the light.', 3800);
  audio.swell();
}

// ---------------------------------------------------------------- input
const keys = new Set();
window.addEventListener('keydown', (e) => {
  if (film.isOpen()) return; // the film handles its own keys (Escape enters the hall)
  if (studio.isOpen()) return; // the overlay handles its own keys (Escape closes it)
  if (intro.active) { intro.skip(); return; }
  if (ui.isOpen()) { if (e.key === 'Escape') ui.close(); return; }
  if (e.key === 'Escape') { if (ui.roomsOpen()) { ui.closeRooms(); return; } if (ui.tourOpen()) { if (tourState.on) endTour(); else ui.hush(); return; } }
  if (state.mode === 'intro') { endIntro(true); return; }
  keys.add(e.code);
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());

const pointers = new Map();
let dragDist = 0, pinchStart = 0, lastPinch = 0;
canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY });
  dragDist = 0;
  if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinchStart = lastPinch = Math.hypot(a.x - b.x, a.y - b.y); }
});
canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId);
  if (!p) { hover(e.clientX, e.clientY); return; }
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  dragDist += Math.abs(dx) + Math.abs(dy);
  if (state.mode !== 'free') return;
  if (pointers.size === 1) {
    const k = isTouch ? 0.22 : 0.16;
    state.yawT += dx * k; state.pitchT = pc.math.clamp(state.pitchT + dy * k, -60, 70);
    state.glide = null;
  } else if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const dist = Math.hypot(a.x - b.x, a.y - b.y);
    const delta = dist - lastPinch; lastPinch = dist;
    moveForward(delta * 0.03);
    state.glide = null;
  }
});
function endPointer(e) {
  const p = pointers.get(e.pointerId);
  pointers.delete(e.pointerId);
  if (!p) return;
  if (state.mode === 'intro') { endIntro(true); return; }
  if (ui.roomsOpen()) { ui.closeRooms(); return; }
  if (dragDist < 8 && pointers.size === 0 && !ui.isOpen()) click(e.clientX, e.clientY);
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', (e) => pointers.delete(e.pointerId));
canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (state.mode === 'free') { moveForward(-e.deltaY * 0.01); state.glide = null; } }, { passive: false });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
ui.onSkip(() => endIntro(true));

// the film: replays rest the hall; the first-visit showing only holds the arrival flight (the hall keeps warming up behind it)
let filmResting = false;
film.setHooks({ open: () => {
  if (state.mode !== 'intro' && !studio.isOpen()) { filmResting = true; app.autoRender = false; keys.clear(); state.glide = null; pointers.clear(); audio.pause(true); }
}, close: () => {
  if (filmResting) { filmResting = false; app.autoRender = true; app.renderNextFrame = true; audio.pause(false); }
} });
for (const id of ['film-btn', 'film-menu-btn']) {
  document.getElementById(id).addEventListener('click', (e) => {
    e.stopPropagation();
    if (ui.roomsOpen()) ui.closeRooms();
    film.open({ autoplay: true });
  });
}

function moveForward(amount) {
  const yaw = state.yaw * pc.math.DEG_TO_RAD;
  state.pos.x += -Math.sin(yaw) * amount;
  state.pos.z += -Math.cos(yaw) * amount;
  collide(state.pos);
}
function collide(p) {
  NAV.clampWalk(p);
  if (p.x < -12.3 && p.z > -36 && p.z < 40) {
    for (const b of hangar.obstacles) pushOutBox(p, b);
  } else if (p.z > HALL.zMax + 0.3) {
    for (const b of casbah.obstacles) pushOutBox(p, b);
  } else if (p.z > HALL.zMin - 0.5) {
    for (const c of columns) pushOut(p, c.x, c.z, 1.35);
    pushOut(p, PLAQ.x, PLAQ.z, 1.0);
    pushOut(p, 0, HALL.sealZ, 3.3);
    for (const st of JEWEL.stands) pushOut(p, st.x, st.z, 0.8);
  } else {
    for (const b of hq.obstacles) pushOutBox(p, b);
  }
  NAV.clampWalk(p);
}
function pushOutBox(p, b) {
  if (p.x <= b.x0 || p.x >= b.x1 || p.z <= b.z0 || p.z >= b.z1) return;
  const dl = p.x - b.x0, dr = b.x1 - p.x, dn = p.z - b.z0, ds = b.z1 - p.z;
  const m = Math.min(dl, dr, dn, ds);
  if (m === dl) p.x = b.x0; else if (m === dr) p.x = b.x1; else if (m === dn) p.z = b.z0; else p.z = b.z1;
}
function pushOut(p, cx, cz, r) {
  const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
  if (d < r && d > 1e-4) { p.x = cx + (dx / d) * r; p.z = cz + (dz / d) * r; }
}

const ray = new pc.Ray();
const tmpA = new pc.Vec3(), tmpB = new pc.Vec3(), hitP = new pc.Vec3();
function castRay(x, y) {
  const rect = canvas.getBoundingClientRect();
  const sx = x - rect.left, sy = y - rect.top;
  camera.camera.screenToWorld(sx, sy, camera.camera.nearClip, tmpA);
  camera.camera.screenToWorld(sx, sy, camera.camera.farClip, tmpB);
  ray.origin.copy(tmpA);
  ray.direction.copy(tmpB).sub(tmpA).normalize();
  let best = null, bestD = Infinity;
  const eye = ray.origin;
  for (const pk of pickables) {
    if (pk.kind === 'khephra' && khephra.mode === 'lead') continue;
    if (pk.aabb.intersectsRay(ray, hitP)) {
      const d = hitP.distance(ray.origin);
      if (d < bestD && NAV.clearLine(eye, hitP)) { bestD = d; best = { ...pk, point: hitP.clone() }; }
    }
  }
  if (ray.direction.y < -1e-3) {
    const t = -ray.origin.y / ray.direction.y;
    if (t < bestD) {
      const pt = ray.origin.clone().add(ray.direction.clone().mulScalar(t));
      pt.y = 0.05;
      if (NAV.clearLine(eye, pt)) best = { kind: 'floor', point: pt };
    }
  }
  return best;
}
let hovered = null;
function hover(x, y) {
  if (state.mode !== 'free' || ui.isOpen()) return;
  const h = castRay(x, y);
  hovered = h && h.kind === 'portal' ? h.obj : null;
  canvas.style.cursor = h && h.kind !== 'floor' ? 'pointer' : 'grab';
}
function click(x, y) {
  if (state.mode !== 'free') return;
  const h = castRay(x, y);
  if (!h) return;
  if (h.kind === 'portal' && h.obj.id === 'menfinity') {
    openMenfinity(MENFINITY.href);
  } else if (h.kind === 'portal' && h.obj.id === 'studio-alley') {
    openAlley(STUDIO_ALLEY.href);
  } else if (h.kind === 'portal' && h.obj.id === 'jewelry') {
    openJewelry(JEWELRY.href);
  } else if (h.kind === 'jewelpiece') {
    openJewelry(JEWELRY.showcaseHref);
  } else if (h.kind === 'portal') {
    const o = h.obj;
    const target = new pc.Vec3(o.side * (HALL.halfW - 4.6), EYE, o.z);
    glideTo(target, new pc.Vec3(o.side * HALL.halfW, 3.6, o.z), () => ui.openPortal(o));
  } else if (h.kind === 'plaque') {
    glideTo(new pc.Vec3(PLAQ.x - 1.2, EYE, PLAQ.z + 2.2), new pc.Vec3(PLAQ.x, 1.1, PLAQ.z), () => ui.openPlaque());
  } else if (h.kind === 'motto') {
    ignite();
  } else if (h.kind === 'office') {
    openOfficeAt(h.obj.id);
  } else if (h.kind === 'art') {
    ui.openArt(h.obj.art());
  } else if (h.kind === 'newsroom') {
    openNewsroom();
  } else if (h.kind === 'officedoor') {
    goRoom(h.id);
  } else if (h.kind === 'hqdoor') {
    goRoom('corridor');
  } else if (h.kind === 'khephra') {
    greet();
  } else if (h.kind === 'vehicle') {
    const name = hangar.select(h.obj);
    ui.caption(name, 3200);
    audio.blip(1318.51);
  } else if (h.kind === 'floor') {
    const t = h.point.clone(); t.y = EYE; collide(t);
    glideTo(t, null, null);
  }
}
function v3(a) { return new pc.Vec3(a[0], a[1], a[2]); }
function goRoom(id, done) {
  const v = ROOM_VIEW[id]; if (!v) return;
  if (state.mode === 'intro') endIntro(true);
  ui.close();
  glideTo(v3(v.pos), v3(v.look), done || null);
}
function openOfficeAt(id) {
  const o = OFFICE_BY_ID[id]; if (!o) return;
  const v = o.view;
  const here = state.pos.distance(v3(v.pos)) < 0.8;
  if (here) { ui.openOffice(o); return; }
  glideTo(v3(v.pos), v3(v.look), () => ui.openOffice(o));
}
ui.onGo((id) => { if (id === 'jewelry') openJewelry(JEWELRY.href); else if (id === 'studio-alley') openAlley(STUDIO_ALLEY.href); else if (id === 'menfinity') openMenfinity(MENFINITY.href); else goRoom(id); });

function openJewelry(href = JEWELRY.href) {
  if (state.mode === 'intro') endIntro(true);
  ui.close();
  const v = ROOM_VIEW.jewelry;
  const go = () => { audio.blip(1567.98); studio.open(href); };
  if (state.pos.distance(v3(v.pos)) < 0.8 || (currentRoom === 'hall' && state.pos.x > JX - 6.0 && Math.abs(state.pos.z - JZ) < 2.4)) { go(); return; }
  ui.caption(JEWELRY.opening, 1800);
  glideTo(v3(v.pos), v3(v.look), go);
}
// Real to Reels Studio Alley: glide to the east door at z 5.5, then open the studio lot full screen
function openAlley(href = STUDIO_ALLEY.href) {
  if (state.mode === 'intro') endIntro(true);
  ui.close();
  const v = ROOM_VIEW['studio-alley'];
  const go = () => { audio.blip(1174.66); studio.open(href, { title: STUDIO_ALLEY.title }); };
  if (state.pos.distance(v3(v.pos)) < 0.8 || (currentRoom === 'hall' && state.pos.x > HALL.halfW - 6.0 && Math.abs(state.pos.z - ALLEY_Z) < 2.4)) { go(); return; }
  ui.caption(STUDIO_ALLEY.opening, 1800);
  glideTo(v3(v.pos), v3(v.look), go);
}
// Menfinity Suits — Quantum Fusion: glide to the west door at z -15.5, then open the Menfinity page full screen
function openMenfinity(href = MENFINITY.href) {
  if (state.mode === 'intro') endIntro(true);
  ui.close();
  const v = ROOM_VIEW.menfinity;
  const go = () => { audio.blip(1108.73); studio.open(href, { title: MENFINITY.title }); };
  if (state.pos.distance(v3(v.pos)) < 0.8 || (currentRoom === 'hall' && state.pos.x < -HALL.halfW + 6.0 && Math.abs(state.pos.z - MENF_Z) < 2.4)) { go(); return; }
  ui.caption(MENFINITY.opening, 1800);
  glideTo(v3(v.pos), v3(v.look), go);
}
function openNewsroom() {
  const o = OFFICE_BY_ID.radio;
  const go = () => { ui.caption('Opening the Dirttt Nap News desk', 2000); audio.blip(987.77); setTimeout(() => { location.href = o.newsroomHref; }, 650); };
  const v = o.view;
  if (state.pos.distance(v3(v.pos)) < 0.8) go(); else glideTo(v3(v.pos), new pc.Vec3(13.4, 1.0, -47), go);
}
ui.onAction((href) => { if (href.includes('newsroom')) { ui.close(); openNewsroom(); } });

// ---------------------------------------------------------------- Khephra's tour
const TOUR = ['corridor', ...OFFICES.flatMap((o) => o.id === 'radio' ? ['radio', 'organ'] : [o.id]), ...CASBAH_ROOMS.map((o) => o.id), 'jewelry', 'hangar'];
// the Jewelry Studio stop: Khephra hovers by the door; "Open the studio" opens the overlay
const JEWEL_STOP = { id: 'jewelry', name: JEWELRY.title, khephra: [JX - 3.2, 2.7, JZ + 1.6], tour: JEWELRY.tour, jewelry: true };
const tourState = { on: false, i: -1 };
function greet() {
  ui.say({ line: KHEPHRA.greet, yes: KHEPHRA.yes, no: KHEPHRA.no, onYes: () => startTour(), onNo: () => { ui.hush(); } });
  audio.blip(1174.66);
}
function startTour() { tourState.on = true; tourState.i = -1; nextStop(); }
function endTour() {
  tourState.on = false; khephra.follow();
  ui.say({ line: KHEPHRA.done, no: 'Close', onNo: () => ui.hush() });
  setTimeout(() => { if (!tourState.on) ui.hush(); }, 4200);
}
function nextStop() {
  tourState.i++;
  if (tourState.i >= TOUR.length) { endTour(); return; }
  const id = TOUR[tourState.i];
  const o = id === 'jewelry' ? JEWEL_STOP : OFFICE_BY_ID[id];
  const view = ROOM_VIEW[id];
  const spot = o ? o.khephra : [0, 2.6, -44];
  const step = `${tourState.i + 1} of ${TOUR.length}`;
  const label = o ? o.name : 'HQ Corridor';
  ui.say({ line: 'Follow me to the ' + label + '.', step, no: 'End tour', onNo: () => endTour() });
  // Khephra flies the doorway route ahead of the visitor
  const pts = NAV.routePoints(khephra.pos, { x: spot[0], z: spot[2] }).map((p) => [p[0], 2.5, p[1]]);
  pts[pts.length - 1] = spot.slice();
  khephra.lead(pts, () => {
    khephra.hold(spot);
    const line = o ? o.tour : KHEPHRA.corridor;
    const last = tourState.i === TOUR.length - 1;
    ui.say({
      line, step,
      read: o ? (o.jewelry ? JEWELRY.read : 'Read this room') : null, onRead: () => { if (o && o.jewelry) { openJewelry(JEWELRY.href); return; } ui.hush(); openOfficeAt(id); },
      yes: last ? null : 'Next room', onYes: () => nextStop(),
      no: 'End tour', onNo: () => endTour()
    });
    audio.blip(1318.51);
  });
  goRoom(id);
}
ui.onTour(() => { if (state.mode === 'intro') endIntro(true); greet(); });
function glideTo(pos, lookAt, done) {
  const target = pos.clone(); collide(target);
  const way = NAV.routePoints(state.pos, target).map((p) => new pc.Vec3(p[0], EYE, p[1]));
  way[way.length - 1] = target;
  const pts = [state.pos.clone(), ...way];
  const lens = []; let total = 0;
  for (let i = 1; i < pts.length; i++) { const l = pts[i].distance(pts[i - 1]); lens.push(l); total += l; }
  let yawT = state.yawT, pitchT = state.pitchT;
  if (lookAt) {
    const yp = yawPitchFrom(target, lookAt);
    let dy = yp.yaw - state.yaw; dy = ((dy + 540) % 360) - 180;
    yawT = state.yaw + dy; pitchT = yp.pitch;
  }
  const multi = pts.length > 2;
  const dur = multi || total > 22 ? 1.4 + total / 8.5 : Math.min(2.4, 0.6 + total * 0.09);
  state.glide = { pts, lens, total, from: state.pos.clone(), to: target, yawFrom: state.yaw, yawTo: yawT, pitchFrom: state.pitch, pitchTo: pitchT, lookAt: lookAt ? lookAt.clone() : null, t: 0, dur, done, turn: !!lookAt, multi };
}
function glidePoint(g, u, out) {
  let d = u * g.total;
  for (let i = 0; i < g.lens.length; i++) {
    if (d <= g.lens[i] || i === g.lens.length - 1) { const f = g.lens[i] > 1e-6 ? Math.min(1, d / g.lens[i]) : 1; out.lerp(g.pts[i], g.pts[i + 1], f); return i; }
    d -= g.lens[i];
  }
  out.copy(g.to); return g.lens.length - 1;
}
ui.onClose(() => { /* stay where we are */ });

// ---------------------------------------------------------------- per-room mood (grading tint rgb + exposure)
const MOODS = {
  hall: [1, 1, 1, 0.9],
  corridor: [1.02, 1.0, 0.97, 0.95],
  dynasty: [0.98, 1.04, 0.97, 1.0],
  radio: [1.05, 0.98, 0.94, 1.02],
  terminal: [0.95, 1.0, 1.07, 1.05],
  tokenlab: [1.0, 1.0, 1.02, 0.82],
  founder: [1.05, 1.01, 0.95, 0.95],
  casbah: [1.06, 1.0, 0.92, 0.92],
  rotunda: [1.0, 1.0, 1.02, 1.0],
  organ: [0.98, 0.97, 1.06, 1.0],
  tech: [0.97, 1.0, 1.06, 1.0],
  hangar: [1.0, 1.0, 1.03, 1.0]
};
const mood = { cur: MOODS.hall.slice(), target: MOODS.hall };
let currentRoom = 'hall';
const seenRooms = new Set();
function khClamp(p) {
  const y = p.y; NAV.clampWalk(p);
  const r = NAV.ROOMS[NAV.roomAt(p.x, p.z)];
  p.y = pc.math.clamp(y, 0.9, (r ? r.h : 6) - 0.7);
}

// ---------------------------------------------------------------- frame loop
const tmpQ = new pc.Quat();
let first = true, frames = 0, perfAcc = 0, perfN = 0, downgraded = false;
app.on('update', (dt) => {
  dt = Math.min(dt, 0.05);
  // the Jewelry Studio overlay is open: the hall holds still and draws nothing until it closes
  // first visit: once the hall has drawn enough frames to warm up, it rests behind the opaque film overlay
  if (!filmResting && film.isOpen() && !first && frames > 30 && !studio.isOpen()) { filmResting = true; app.autoRender = false; }
  if (studio.isOpen() || filmResting) { frames++; if (first && frames > 2) { first = false; ui.ready(); } return; }
  state.time += dt;
  const t = state.time;

  // camera
  if (state.mode === 'intro') {
    if (!intro.active && !film.isOpen()) state.t += dt / INTRO_LEN;
    const u = ease(Math.min(1, state.t));
    const pos = catmull(PATH, u, 'pos');
    const tgt = catmull(PATH, u, 'target');
    camera.setPosition(pos);
    camera.lookAt(tgt);
    if (state.t > 0.84 && state.ignite < 0) ignite();
    if (state.t >= 1) endIntro(false);
  } else {
    if (state.glide) {
      const g = state.glide;
      g.t += dt / g.dur;
      const u = ease(Math.min(1, g.t));
      const seg = glidePoint(g, u, state.pos);
      if (g.multi) {
        collide(state.pos);
        // face the way we travel, then settle on the destination view
        const a = g.pts[seg], b = g.pts[seg + 1];
        let want = Math.atan2(-(b.x - a.x), -(b.z - a.z)) * pc.math.RAD_TO_DEG, wantP = 0;
        const lastLeg = seg === g.lens.length - 1 && g.lens[seg] < 9;
        if (g.lookAt && (lastLeg || u > 0.86)) { const yp = yawPitchFrom(state.pos, g.lookAt); want = yp.yaw; wantP = yp.pitch; }
        let dy = want - state.yawT; dy = ((dy + 540) % 360) - 180;
        state.yawT += dy * Math.min(1, dt * 4); state.pitchT += (wantP - state.pitchT) * Math.min(1, dt * 3);
      } else if (g.turn) { state.yaw = state.yawT = pc.math.lerp(g.yawFrom, g.yawTo, u); state.pitch = state.pitchT = pc.math.lerp(g.pitchFrom, g.pitchTo, u); }
      if (g.t >= 1) {
        if (g.multi && g.lookAt) { const yp = yawPitchFrom(state.pos, g.lookAt); let dy = yp.yaw - state.yawT; dy = ((dy + 540) % 360) - 180; state.yawT += dy; state.pitchT = yp.pitch; }
        const d = g.done; state.glide = null; if (d) d();
      }
    }
    // keyboard walk
    let fwd = 0, strafe = 0, turn = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) fwd += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) fwd -= 1;
    if (keys.has('KeyA')) strafe -= 1;
    if (keys.has('KeyD')) strafe += 1;
    if (keys.has('ArrowLeft') || keys.has('KeyQ')) turn += 1;
    if (keys.has('ArrowRight') || keys.has('KeyE')) turn -= 1;
    if (fwd || strafe || turn) {
      state.glide = null;
      const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 9 : 4.5) * dt;
      const yaw = state.yaw * pc.math.DEG_TO_RAD;
      state.pos.x += (-Math.sin(yaw) * fwd + Math.cos(yaw) * strafe) * speed;
      state.pos.z += (-Math.cos(yaw) * fwd - Math.sin(yaw) * strafe) * speed;
      state.yawT += turn * 90 * dt;
      collide(state.pos);
    }
    const k = 1 - Math.exp(-dt * 12);
    state.yaw += (state.yawT - state.yaw) * k;
    state.pitch += (state.pitchT - state.pitch) * k;
    const bob = Math.sin(t * 0.9) * 0.015;
    if (state.blend) {
      state.blend.t += dt / 0.9;
      const u = ease(Math.min(1, state.blend.t));
      tmpA.copy(state.pos); tmpA.y += bob;
      camera.setPosition(tmpB.lerp(state.blend.from, tmpA, u));
      const rq = new pc.Quat().setFromEulerAngles(state.pitch, state.yaw, 0);
      tmpQ.slerp(state.blend.fromRot, rq, u);
      camera.setRotation(tmpQ);
      if (state.blend.t >= 1) state.blend = null;
    } else {
      camera.setPosition(state.pos.x, state.pos.y + bob, state.pos.z);
      camera.setEulerAngles(state.pitch, state.yaw, 0);
    }
  }

  const cpEarly = camera.getPosition();
  // emblem
  ringA.setLocalEulerAngles(t * 9, t * 14, 0);
  ringB.setLocalEulerAngles(0, t * -22, t * 11);
  ringC.setLocalEulerAngles(t * 30, 0, t * -17);
  houseStars.setLocalEulerAngles(0, t * 6, 0);
  emblem.setLocalPosition(0, EMB_Y + Math.sin(t * 0.8) * 0.12, HALL.sealZ);
  const pulse = 0.5 + 0.5 * Math.sin(t * 1.6);
  coreHalo.setLocalScale(0.8 + pulse * 0.12, 0.8 + pulse * 0.12, 0.8 + pulse * 0.12);
  emblemLight.light.intensity = 1.0 + pulse * 0.3;
  beamMat.setParameter('uTime', t);
  shaftMat.setParameter('uTime', t);

  // Jewelry Studio door: load the framed pieces when the visitor nears it, fade them in, and open the studio on walking in
  {
    const inHall = state.mode === 'free' && NAV.roomAt(state.pos.x, state.pos.z) === 'hall';
    if (!JEWEL.loaded && inHall && Math.hypot(cpEarly.x - (JX - 2), cpEarly.z - JZ) < 17) loadJewelPieces();
    for (const pz of JEWEL.pieces) if (pz.fade >= 0 && pz.fade < 1) {
      pz.fade = Math.min(1, pz.fade + dt / 0.8); const k = pz.fade * pz.fade * (3 - 2 * pz.fade);
      pz.m.diffuse = new pc.Color(0.06 + 0.94 * k, 0.1 + 0.9 * k, 0.3 + 0.7 * k); pz.m.emissiveIntensity = 0.3 * k; pz.m.update();
    }
    const inDoor = inHall && state.pos.x > JX - 1.45 && Math.abs(state.pos.z - JZ) < 1.9;
    if (!inDoor && (state.pos.x < JX - 2.4 || Math.abs(state.pos.z - JZ) > 2.6)) jewelTrig.armed = true;
    if (inDoor && jewelTrig.armed && !state.glide && !ui.isOpen()) { jewelTrig.armed = false; openJewelry(JEWELRY.href); }
    // the Studio Alley door works the same way
    const inAlley = inHall && state.pos.x > HALL.halfW - 1.45 && Math.abs(state.pos.z - ALLEY_Z) < 1.9;
    if (!inAlley && (state.pos.x < HALL.halfW - 2.4 || Math.abs(state.pos.z - ALLEY_Z) > 2.6)) alleyTrig.armed = true;
    if (inAlley && alleyTrig.armed && !state.glide && !ui.isOpen()) { alleyTrig.armed = false; openAlley(STUDIO_ALLEY.href); }
    // the Menfinity Suits door on the west wall works the same way
    const inMenf = inHall && state.pos.x < -HALL.halfW + 1.45 && Math.abs(state.pos.z - MENF_Z) < 1.9;
    if (!inMenf && (state.pos.x > -HALL.halfW + 2.4 || Math.abs(state.pos.z - MENF_Z) > 2.6)) menfTrig.armed = true;
    if (inMenf && menfTrig.armed && !state.glide && !ui.isOpen()) { menfTrig.armed = false; openMenfinity(MENFINITY.href); }
  }

  // portals
  for (const o of portalObjs) {
    o.hover += ((hovered === o ? 1 : 0) - o.hover) * (1 - Math.exp(-dt * 8));
    o.mat.setParameter('uTime', t + o.z);
    o.mat.setParameter('uHover', o.hover);
    o.light.light.intensity = o.base * (1 + o.hover * 0.8) * (0.9 + 0.1 * Math.sin(t * 2 + o.z));
  }

  // motto ignition
  if (state.ignite >= 0) {
    const prev = state.ignite;
    state.ignite += dt;
    const DUR = 2.6;
    if (prev < DUR + 1.5) {
      const prog = Math.min(1, state.ignite / DUR);
      const flash = Math.max(0, 1 - Math.abs(state.ignite - DUR) / 0.6);
      T.drawMotto(mottoCanvas, prog, flash, MOTTO_STACK);
      mottoTex.upload();
      mottoMat.emissiveIntensity = 1.4 + prog * 1.4 + flash * 1.6;
      mottoMat.update();
      bannerLight.light.intensity = prog * 2.4 + flash * 2.5;
      floorMat.emissiveIntensity = 2.2 + flash * 1.6;
      floorMat.update();
    } else {
      // gentle breathing once lit
      const b = 0.5 + 0.5 * Math.sin(t * 1.2);
      mottoMat.emissiveIntensity = 2.7 + b * 0.4; mottoMat.update();
      bannerLight.light.intensity = 2.2 + b * 0.3;
    }
  }

  // where are we, and what does the room sound and look like
  const cp = camera.getPosition();
  const room = state.mode === 'intro' ? 'hall' : NAV.roomAt(cp.x, cp.z);
  if (room !== currentRoom) {
    currentRoom = room;
    audio.setRoom(room);
    ui.setSub(room === 'hall' ? BRAND.sub : (room === 'corridor' ? HQ.wing : NAV.ROOMS[room].label));
    mood.target = MOODS[room] || MOODS.hall;
    if (!seenRooms.has(room) && room !== 'hall') {
      seenRooms.add(room);
      if (!ui.tourOpen() && !ui.isOpen()) ui.caption(NAV.ROOMS[room].label, 2600);
    }
    if (room === 'founder' && hq.igniteFounder()) audio.swell(2.6);
  }
  {
    const tg = mood.target, k = 1 - Math.exp(-dt * 1.6);
    let moved = 0;
    for (let i = 0; i < 4; i++) { const d = (tg[i] - mood.cur[i]) * k; mood.cur[i] += d; moved += Math.abs(d); }
    if (moved > 1e-4) {
      cf.grading.tint.set(mood.cur[0], mood.cur[1], mood.cur[2], 1);
      scene.exposure = mood.cur[3];
      cf.update();
    }
  }
  hq.update(t, dt, room);
  casbah.update(t, dt, room);
  organ.update(t, dt, room);
  hangar.update(t, dt, room, cp);
  const fwdV = camera.forward;
  khephra.update(dt, t, cp, state.mode === 'intro' ? 0 : state.yaw, khClamp);
  audio.tick(dt, cp, fwdV);
  if (ui.roomsOpen()) ui.drawMap(cp, state.mode === 'intro' ? 0 : state.yaw, room);

  // floor mirror (after the camera moved this frame); only worth rendering while the hall floor can be seen
  const mirrorOn = room === 'hall' || (room === 'corridor' && cp.z > -50);
  if (mirror.enabled !== mirrorOn) mirror.enabled = mirrorOn;
  const tex = mirrorOn ? planar.frameUpdate() : null;
  if (tex) {
    if (floorMat.planarReflectionMap !== tex) { floorMat.planarReflectionMap = tex; }
    floorMat.planarReflectionMatrix = planar.viewProjectionMatrix;
    floorMat.update();
  }

  // perf watchdog: step down gracefully if the device struggles
  if (state.mode === 'free' && !downgraded) {
    perfAcc += dt; perfN++;
    if (perfN >= 120) {
      const fps = perfN / perfAcc;
      if (fps < 40) {
        downgraded = true;
        if (cf.volumetricFog.enabled) cf.volumetricFog.enabled = false;
        cf.rendering.renderTargetScale = Math.max(0.65, cf.rendering.renderTargetScale - 0.2);
        cf.update();
        planar.scale = 0.3;
      }
      perfAcc = 0; perfN = 0;
    }
  }

  frames++;
  if (first && frames > 2) { first = false; ui.ready(); if (state.mode === 'intro') intro.play(); }
});

app.start();
// deep link back from the newsroom (or any room): ?room=radio
{
  const want = params.get('room');
  if (want && ROOM_VIEW[want] && !autoplayShots) {
    endIntro(false);
    state.blend = null; state.ignite = 3.6;
    const v = ROOM_VIEW[want];
    state.pos.set(...v.pos);
    const yp = yawPitchFrom(v3(v.pos), v3(v.look));
    state.yaw = state.yawT = yp.yaw; state.pitch = state.pitchT = yp.pitch;
    khephra.place(want === 'jewelry' ? [v.pos[0] - 1.2, 2.5, v.pos[2] + 2.6] : [v.pos[0] + 1, 2.2, v.pos[2]]);
    if (want === 'jewelry') { loadJewelPieces(); studio.open(JEWELRY.href); }
    if (want === 'studio-alley') studio.open(params.get('stage') === '1' ? STUDIO_ALLEY.stageHref : STUDIO_ALLEY.href, { title: STUDIO_ALLEY.title });
    if (want === 'menfinity') studio.open(MENFINITY.href, { title: MENFINITY.title });
  }
}
window.__hall = { app, state, ignite, endIntro, pickables, castRay, click, glideTo, ui, PORTALS: portalObjs, tier,
  hq, casbah, organ, hangar, TOUR, intro, film, khephra, audio, NAV, mood, MOODS, openNewsroom, goRoom, openOfficeAt, greet, startTour, nextStop, endTour, tourState, ROOM_VIEW, camera, room: () => currentRoom,
  studio, openJewelry, JEWEL, jewelTrig, loadJewelPieces, openAlley, alleyTrig, openMenfinity, menfTrig };
if (autoplayShots) window.__hall.ready = true;
