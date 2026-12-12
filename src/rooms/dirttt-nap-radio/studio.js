// DIRTTT NAP RADIO studio (WDNR 66.6 FM), a self-contained room module.
// It needs only PlayCanvas plus the small building kit the host world passes in, so it can be lifted
// into the station's own site later: hand it a kit and a room rectangle and it furnishes itself.
//
// kit: { app, device, mat, std, hex, addMesh, box, boxMM, omni, boxMesh, sphereMesh, HIGH, EYE, aabbMM,
//        shell, ceilingPanels, placed, quadMesh, glow, emissiveCanvasMat, cyl, torus, lacquer, canvasTex,
//        block, mergedBoxes, makeCanvas }
import * as pc from 'playcanvas';
import { STATION, RADIO_OFFICE } from './content.js';
import { createGallery } from './frames.js';
import { STUDIO_SPIRITS, STUDIO_STAGE, STUDIO_GRAMOPHONE } from './art.js';
import { P, foamCanvas, onAirCanvas, speakerCanvas, drawVU, logoCanvas, micFlagCanvas, windowDecalCanvas, makeCanvas } from './textures.js';

export { STATION, RADIO_OFFICE };

// The studio window onto the corridor (z range along the shared wall), so the host world can cut the opening.
export const BOOTH_WINDOW = { c: -51.7, hw: 1.7, y0: 1.3, h: 3.7 };
// Doorway in the studio's east wall into the Organ Loft (z centre, half width, height), so the host can cut it.
export const ORGAN_DOOR = { c: -52, hw: 1.4, h: 3.6 };

export function buildDirtttNapStudio(kit, id = 'radio') {
  const { app, mat, std, hex, addMesh, box, boxMM, omni, boxMesh, sphereMesh, HIGH, EYE, aabbMM,
    shell, ceilingPanels, placed, quadMesh, glow, emissiveCanvasMat, cyl, torus, lacquer, canvasTex, block, mergedBoxes } = kit;
  const C = (h) => hex(h);
  const updaters = [];

  const foam = canvasTex(foamCanvas(HIGH ? 256 : 128, HIGH ? 256 : 128), { repeat: true });
  const r = shell(id, {
    floorMat: lacquer('#13338F', 0.25, 0.5),
    wallMat: std({ diffuseMap: foam, diffuseMapTiling: new pc.Vec2(5, 2.5), gloss: 0.15, ambient: new pc.Color(0.45, 0.45, 0.5) }),
    ceilMat: lacquer('#0F2E8C', 0.2, 0.4),
    corridorSide: 'west',
    windows: [BOOTH_WINDOW],
    eastOpenings: kit.organDoor ? [ORGAN_DOOR] : null
  });
  if (kit.organDoor) {
    // brass frame and a sign over the doorway into the Organ Loft
    const d = ORGAN_DOOR, x = r.x1 - 0.05;
    const fr = [{ c: [x, d.h / 2, d.c - d.hw - 0.08], s: [0.12, d.h + 0.16, 0.16] }, { c: [x, d.h / 2, d.c + d.hw + 0.08], s: [0.12, d.h + 0.16, 0.16] }, { c: [x, d.h + 0.08, d.c], s: [0.12, 0.16, d.hw * 2 + 0.32] }];
    addMesh(mergedBoxes(kit.device, fr), mat.saffron, { name: 'organDoorFrame' });
    const lc = makeCanvas(HIGH ? 512 : 256, HIGH ? 96 : 48), g = lc.getContext('2d');
    g.fillStyle = P.light; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = P.light; g.shadowBlur = lc.height * 0.2;
    g.font = `600 ${Math.round(lc.height * 0.5)}px Georgia, serif`; g.fillText('ORGAN LOFT', lc.width / 2, lc.height / 2);
    placed(quadMesh(2.6, 2.6 * lc.height / lc.width), emissiveCanvasMat(lc, 2.6, { alpha: true }), [r.x1 - 0.06, d.h + 0.55, d.c], -90, [0, 0, 0], [1, 1, 1], { cast: false });
  }
  ceilingPanels(r, P.light, 1.2, 2);
  addMesh(cyl(2.6, 0.02, 48), lacquer('#163CB0', 0.15, 0.5), { pos: [10.4, 0.01, -47], cast: false, name: 'rug' });
  addMesh(torus(2.45, 0.05, 64), glow(P.orange, 1.6), { pos: [10.4, 0.03, -47], cast: false, name: 'rugRing' });

  // ---------------------------------------------------------------- booth window with call letters
  {
    const w = BOOTH_WINDOW, x = r.x0 - 0.3;
    const glass = std({ diffuse: C('#BFE3FF'), opacity: 0.16, blendType: pc.BLEND_NORMAL, depthWrite: false, gloss: 0.95, metalness: 0, emissive: C(P.light), emissiveIntensity: 0.08 });
    glass.cull = pc.CULLFACE_NONE; glass.update();
    placed(quadMesh(w.hw * 2, w.h - w.y0), glass, [x, (w.y0 + w.h) / 2, w.c], 90, [0, 0, 0], [1, 1, 1], { cast: false });
    const decal = emissiveCanvasMat(windowDecalCanvas(HIGH ? 1024 : 512, HIGH ? 384 : 192), 2.4, { alpha: true });
    placed(quadMesh(w.hw * 2 - 0.3, (w.hw * 2 - 0.3) * 0.375), decal, [x - 0.33, w.y0 + 1.25, w.c], -90, [0, 0, 0], [1, 1, 1], { cast: false });
    const fr = [];
    for (const s of [-1, 1]) fr.push({ c: [x, (w.y0 + w.h) / 2, w.c + s * w.hw], s: [0.7, w.h - w.y0 + 0.16, 0.08] });
    fr.push({ c: [x, w.y0, w.c], s: [0.75, 0.08, w.hw * 2 + 0.16] }, { c: [x, w.h, w.c], s: [0.7, 0.08, w.hw * 2 + 0.16] });
    addMesh(mergedBoxes(kit.device, fr), mat.saffron, { name: 'windowFrame' });
  }

  // ---------------------------------------------------------------- station logo, built in code
  {
    const logo = emissiveCanvasMat(logoCanvas(HIGH ? 1024 : 512), 1.5, { alpha: true });
    const root = new pc.Entity('stationLogo'); root.setPosition(9.6, 3.5, r.z1 - 0.06); root.setEulerAngles(0, 180, 0); app.root.addChild(root);
    addMesh(cyl(1.62, 0.08, 64), mat.royalDeep, { parent: root, rot: [90, 0, 0], pos: [0, 0, -0.02] });
    addMesh(torus(1.62, 0.06, 64), mat.saffron, { parent: root, rot: [90, 0, 0], pos: [0, 0, 0.03] });
    addMesh(quadMesh(3.1, 3.1), logo, { parent: root, pos: [0, 0, 0.05], cast: false, name: 'logoFace' });
    omni([9.6, 3.6, r.z1 - 1.6], '#FFE2C0', 0.7, 5);
  }

  // ---------------------------------------------------------------- console desk + mixing board
  const dx0 = 12.9, dx1 = 14.6, dz0 = -50.2, dz1 = -43.8;
  boxMM(dx0, 0, dz0, dx1, 0.88, dz1, mat.royalDeep, { name: 'desk' });
  boxMM(dx0 - 0.06, 0.88, dz0 - 0.06, dx1 + 0.04, 0.95, dz1 + 0.06, mat.saffron, { name: 'deskTop' });
  boxMM(dx0 - 0.02, 0.72, dz0 + 0.1, dx0, 0.77, dz1 - 0.1, glow(P.orange, 2.2), { cast: false, name: 'deskGlow' });
  const mix = new pc.Entity('mixer'); mix.setPosition(13.45, 1.0, -47); mix.setEulerAngles(0, 0, 14); app.root.addChild(mix);
  addMesh(boxMesh, mat.royal, { parent: mix, scale: [0.9, 0.07, 3.8], name: 'mixSlab' });
  const slots = [], caps = [], knobs = [], leds = [];
  const ch = HIGH ? 16 : 12;
  for (let i = 0; i < ch; i++) {
    const z = -1.7 + 3.4 * i / (ch - 1);
    slots.push({ c: [-0.2, 0.04, z], s: [0.36, 0.01, 0.03] });
    caps.push({ c: [-0.2 + Math.sin(i * 1.7) * 0.12, 0.07, z], s: [0.06, 0.05, 0.11] });
    for (let k = 0; k < 3; k++) knobs.push({ c: [0.13 + k * 0.1, 0.06, z], s: [0.05, 0.05, 0.05] });
    leds.push({ c: [0.42, 0.045, z], s: [0.03, 0.01, 0.07] });
  }
  addMesh(mergedBoxes(kit.device, slots), mat.royalDeep, { parent: mix, cast: false });
  addMesh(mergedBoxes(kit.device, caps), std({ diffuse: C('#F7F9FF'), gloss: 0.7 }), { parent: mix, cast: false });
  addMesh(mergedBoxes(kit.device, knobs), mat.saffron, { parent: mix, cast: false });
  addMesh(mergedBoxes(kit.device, leds), glow(P.light, 3), { parent: mix, cast: false });

  // ---------------------------------------------------------------- VU meters + waveform (one canvas, two screens)
  const vu = makeCanvas(HIGH ? 768 : 384, HIGH ? 256 : 128);
  const levels = [0.3, 0.3], wave = new Array(48).fill(0);
  drawVU(vu, levels, wave, 0);
  const vuMat = emissiveCanvasMat(vu, 1.6, { mips: false });
  box(14.45, 1.45, -47, 0.08, 0.9, 2.5, mat.royalDeep);
  placed(quadMesh(2.4, 0.8), vuMat, [14.4, 1.45, -47], -90, [0, 0, 0], [1, 1, 1], { cast: false });
  placed(quadMesh(4.5, 1.5), vuMat, [r.x1 - 0.03, 3.2, -47], -90, [0, 0, 0], [1, 1, 1], { cast: false });
  boxMM(r.x1 - 0.08, 2.38, -49.35, r.x1, 2.45, -44.65, mat.saffron);

  // ---------------------------------------------------------------- ON AIR (with call letters) + corridor lamp
  const onAir = emissiveCanvasMat(onAirCanvas(HIGH ? 512 : 256, HIGH ? 200 : 100), 3.2, { additiveBlend: true });
  placed(quadMesh(2.2, 0.86), onAir, [r.x1 - 0.04, 4.85, -47], -90, [0, 0, 0], [1, 1, 1], { cast: false });
  const onAirLight = omni([r.x1 - 1.0, 4.6, -47], P.orange, 1.0, 7);
  const onAirSmall = emissiveCanvasMat(onAirCanvas(256, 80), 3.0, { additiveBlend: true });
  placed(quadMesh(0.9, 0.28), onAirSmall, [r.x0 - 0.63, 3.2, -44.4], -90, [0, 0, 0], [1, 1, 1], { cast: false });

  // ---------------------------------------------------------------- broadcast mic, boom, pop filter, mic flag
  box(14.3, 1.0, -45.0, 0.18, 0.06, 0.18, mat.royalDeep);
  const micMetal = std({ diffuse: C('#F7F9FF'), metalness: 0.7, gloss: 0.7 });
  addMesh(cyl(0.025, 0.8), mat.saffron, { pos: [14.3, 1.4, -45.0] });
  {
    const a = new pc.Vec3(14.3, 1.8, -45.0), b = new pc.Vec3(13.6, 1.92, -46.2);
    const arm = new pc.Entity('boom'); arm.setPosition((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); app.root.addChild(arm);
    arm.lookAt(b);
    addMesh(boxMesh, mat.saffron, { parent: arm, scale: [0.035, 0.035, a.distance(b)], name: 'boomArm' });
    addMesh(cyl(0.012, 0.14), mat.saffron, { pos: [13.6, 1.88, -46.2] });
  }
  addMesh(cyl(0.06, 0.34), mat.saffron, { pos: [13.6, 1.58, -46.2], name: 'micBody' });
  addMesh(sphereMesh, micMetal, { pos: [13.6, 1.8, -46.2], scale: [0.08, 0.1, 0.08], name: 'micHead' });
  const flagTex = canvasTex(micFlagCanvas(256, 256));
  const flag = std({ diffuseMap: flagTex, emissiveMap: flagTex, emissive: new pc.Color(1, 1, 1), emissiveIntensity: 0.45, gloss: 0.5 });
  addMesh(boxMesh, flag, { pos: [13.6, 1.52, -46.2], rot: [0, 0, 0], scale: [0.2, 0.2, 0.2], name: 'micFlag' });
  placed(torus(0.13, 0.012), mat.royalDeep, [13.33, 1.8, -46.2], 90, [90, 0, 0], [1, 1, 1], { cast: false });
  placed(quadMesh(0.24, 0.24), std({ diffuse: new pc.Color(0, 0, 0), emissive: C(P.light), emissiveIntensity: 0.5, opacity: 0.25, blendType: pc.BLEND_ADDITIVE, depthWrite: false, useLighting: false }), [13.33, 1.8, -46.2], -90, [0, 0, 0], [1, 1, 1], { cast: false });

  // ---------------------------------------------------------------- host chair, speakers, turntable
  boxMM(15.0, 0.45, -47.4, 15.7, 0.56, -46.6, lacquer('#FF7A1A', 0.35, 0.8));
  boxMM(15.6, 0.45, -47.4, 15.75, 1.35, -46.6, lacquer('#FF7A1A', 0.35, 0.8));
  box(15.35, 0.22, -47, 0.08, 0.45, 0.08, mat.saffron);
  const spk = std({ diffuseMap: canvasTex(speakerCanvas(128, 256)), gloss: 0.4 });
  for (const z of [-52.4, -41.6]) {
    boxMM(13.6, 0, z - 0.35, 14.3, 1.7, z + 0.35, mat.royalDeep, { name: 'speaker' });
    placed(quadMesh(0.64, 1.6), spk, [13.59, 0.85, z], -90, [0, 0, 0], [1, 1, 1], { cast: false });
    block(13.6, 14.3, z - 0.35, z + 0.35, 0.45);
  }
  boxMM(7.6, 0, -53.6, 9.6, 0.8, -52.6, mat.royal, { name: 'sideTable' });
  boxMM(7.9, 0.8, -53.45, 9.3, 0.92, -52.75, mat.royalDeep);
  const rec = new pc.Entity('record'); rec.setPosition(8.45, 0.94, -53.1); app.root.addChild(rec);
  addMesh(cyl(0.3, 0.015, 40), lacquer('#0F2E8C', 0.8), { parent: rec, name: 'vinyl' });
  addMesh(cyl(0.1, 0.017, 24), mat.saffron, { parent: rec, name: 'label' });
  box(8.45, 0.955, -52.95, 0.04, 0.01, 0.14, mat.saffron);
  box(9.0, 0.96, -53.0, 0.03, 0.03, 0.5, mat.saffron, { name: 'tonearm' });
  block(7.6, 9.6, -53.6, -52.6, 0.45);

  // ---------------------------------------------------------------- wall art (Marshall's OpenArt pieces, loaded when the studio is near)
  const gallery = createGallery(kit);
  {
    const near = [id, 'corridor'];
    // north wall: the three speakeasy stage scenes in black lacquer with a gold fillet
    STUDIO_STAGE.forEach((a, i) => gallery.hang(a, { pos: [7.3 + i * 3.3, 3.35, r.z0 + 0.005], yaw: 0, w: 2.6, style: 'lacquer', rooms: near, glowAmt: 0.36, lightColor: '#FFD9A8' }));
    // south wall, left of the station logo: the gramophone in a gilded deco frame
    gallery.hang(STUDIO_GRAMOPHONE, { pos: [6.35, 3.45, r.z1 - 0.005], yaw: 180, w: 2.2, style: 'gilded', rooms: near, glowAmt: 0.34 });
    // south wall, right of the logo: a wall screen crossfading through the four turntable spirits
    gallery.slideshow(STUDIO_SPIRITS, { pos: [14.05, 3.45, r.z1 - 0.005], yaw: 180, w: 3.4, rooms: near, every: 7 });
  }
  updaters.push((t, dt, room) => gallery.update(t, dt, room));

  // ---------------------------------------------------------------- animation
  let acc = 0;
  const rate = HIGH ? 1 / 20 : 1 / 10;
  updaters.push((t, dt, room) => {
    const here = room === id || room === 'corridor';
    rec.setLocalEulerAngles(0, t * 200, 0);
    const b = 0.75 + 0.25 * Math.sin(t * 2.2);
    onAir.emissiveIntensity = 2.4 + b * 1.2; onAir.update();
    onAirLight.light.intensity = 0.7 + b * 0.6;
    if (!here) return;
    acc += dt; if (acc < rate) return; acc = 0;
    const beat = Math.pow(Math.max(0, Math.sin(t * Math.PI * 2 * 1.6)), 6);
    for (let k = 0; k < 2; k++) {
      const target = 0.32 + 0.35 * beat + 0.2 * Math.abs(Math.sin(t * (3.1 + k) + k)) + 0.08 * Math.random();
      levels[k] += (target - levels[k]) * 0.55;
    }
    wave.shift(); wave.push((Math.sin(t * 13) * 0.5 + Math.sin(t * 29) * 0.3) * (0.4 + beat * 0.8) + (Math.random() - 0.5) * 0.25);
    drawVU(vu, levels, wave, t);
    vuMat._tex.upload();
  });

  omni([12.6, 3.4, -47], '#FFB98A', 1.8, 9);
  omni([9.0, 5.4, -47], '#8FB4FF', 0.9, 15);
  omni([6.4, 2.6, -42], '#FF9D5C', 0.5, 7);
  block(dx0, dx1, dz0, dz1, 0.5); block(15.0, 15.75, -47.4, -46.6, 0.4);

  return {
    // the wall screen, ON AIR sign and station logo open the reading; the console opens the newsroom
    pick: aabbMM(r.x1 - 0.5, 2.3, -49.5, r.x1, 5.4, -44.5),
    pickExtra: [aabbMM(7.9, 1.8, r.z1 - 0.4, 11.3, 5.2, r.z1)],
    artPicks: gallery.picks,
    gallery,
    newsroomPick: aabbMM(dx0 - 0.3, 0, dz0 - 0.2, dx1 + 0.2, 2.2, dz1 + 0.2),
    newsroomHref: './newsroom/index.html',
    view: { pos: [9.2, EYE, -47], look: [14.0, 1.2, -47] },
    khephra: [11.6, 2.4, -48.8],
    update: (t, dt, room) => { for (const u of updaters) u(t, dt, room); }
  };
}
