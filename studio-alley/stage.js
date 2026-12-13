// Stage 1 · The Previs Stage (Real to Reels Studio Alley)
// A from-scratch previs tool: street set, primitives, mannequins and vehicles; keyframed marks on a timeline;
// a virtual camera with real lens choices that can be flown by this phone's motion sensor and a thumb stick;
// recorded camera takes that replay exactly; shot-plan JSON and a storyboard PNG out, JSON back in.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const C = { royal: '#1F4FD8', deep: '#0F2E8C', navy: '#0B1B44', light: '#8FD3FF', orange: '#FF7A1A', white: '#F7F9FF', green: '#1FA35B', saffron: '#F4C430' };
const PAINTS = ['orange', 'royal', 'light', 'white', 'green', 'saffron'];
const LENSES = [18, 24, 35, 50, 85, 135];
const LENGTHS = [4, 8, 12, 20];
const SENSOR_W = 36; // mm, full-frame width; the frame is 16:9
const ASPECT = 16 / 9;
const FORMAT = 'real-to-reels-shot-plan';
const AUTOSAVE = 'r2r-stage1-autosave';
const SAVED = 'r2r-stage1-scenes';
const PRESETS = [
  { id: 'day', label: 'Day' }, { id: 'golden', label: 'Golden hour' }, { id: 'neon', label: 'Night neon' },
  { id: 'fog', label: 'Fog' }, { id: 'rain', label: 'Rain' }
];
const KINDS = [
  { id: 'box', label: 'Box' }, { id: 'cylinder', label: 'Cylinder' }, { id: 'wall', label: 'Wall' }, { id: 'ramp', label: 'Ramp' },
  { id: 'person', label: 'Person' }, { id: 'car', label: 'Car' }, { id: 'van', label: 'Van' }, { id: 'bus', label: 'Bus' }
];
const POSES = ['stand', 'walk', 'run', 'point', 'wave', 'sit'];
const r4 = (x) => Math.round(x * 1e4) / 1e4;
const r4a = (a) => a.map(r4);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const DEG = Math.PI / 180;

export function startStage(root, { inFrame = false } = {}) {
  // ------------------------------------------------------------------ DOM
  root.innerHTML = `
  <div class="st">
    <canvas class="st-canvas" aria-label="Stage 1 viewport"></canvas>
    <div class="st-top">
      <a class="b" href="./" id="to-lot">&larr; Lot</a>
      <div class="st-title"><span class="long">Stage 1 &middot; The Previs Stage</span><span class="short">Stage 1</span><small id="scene-name">Untitled scene</small></div>
      <div class="seg" role="group" aria-label="View"><button class="b on" data-view="director" type="button">Director</button><button class="b" data-view="camera" type="button">Camera</button></div>
    </div>
    <div class="st-status"><span id="status" aria-live="polite"></span></div>
    <div class="guide" id="guide" hidden><span class="lens" id="guide-lens"></span></div>
    <div class="monitor-tag" id="monitor-tag" hidden>CAMERA</div>
    <div class="joy" id="joy" hidden><span class="jl">DOLLY &middot; TRUCK</span><div class="knob"></div></div>
    <div class="boom" id="boom" hidden><button class="b" type="button" data-boom="1">Boom &uarr;</button><button class="b" type="button" data-boom="-1">Boom &darr;</button></div>
    <div class="lower">
      <div class="sheet" id="sheet" hidden></div>
      <div class="timeline">
        <button class="b green" id="play" type="button" aria-label="Play">&#9654;</button>
        <div class="track"><div class="ticks" id="ticks"></div><input id="scrub" type="range" min="0" max="8" step="0.01" value="0" aria-label="Timeline" /></div>
        <div class="tl-time" id="tl-time">0.0 s</div>
        <button class="b orange" id="mark" type="button">Set mark</button>
      </div>
      <nav class="dock" aria-label="Tools">
        <button class="b" data-tab="set" type="button">Set</button>
        <button class="b" data-tab="marks" type="button">Marks</button>
        <button class="b" data-tab="camera" type="button">Camera</button>
        <button class="b" data-tab="export" type="button">Export</button>
      </nav>
    </div>
  </div>`;
  const $ = (s) => root.querySelector(s);
  const canvas = $('.st-canvas');
  const statusEl = $('#status');
  let statusTimer = 0;
  function say(msg, ms = 3200) { statusEl.textContent = msg; clearTimeout(statusTimer); if (ms) statusTimer = setTimeout(() => { statusEl.textContent = ''; }, ms); }

  // ------------------------------------------------------------------ renderer and cameras
  const isTouch = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isTouch || devicePixelRatio < 2, preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.autoClear = false;
  const scene = new THREE.Scene();
  const dirCam = new THREE.PerspectiveCamera(50, 1, 0.1, 600);
  dirCam.position.set(16, 12, 20);
  dirCam.layers.enable(1);
  const shotCam = new THREE.PerspectiveCamera(40, ASPECT, 0.05, 600);
  shotCam.filmGauge = SENSOR_W;
  const controls = { orbit: null };

  // ------------------------------------------------------------------ the street set (not saved: it is the stage itself)
  const set = new THREE.Group(); scene.add(set);
  const hemi = new THREE.HemisphereLight('#cfe9ff', '#59606b', 0.9); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffffff', 2.2);
  sun.castShadow = true; sun.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 160 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
  scene.add(sun); scene.add(sun.target);
  function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  const groundTex = tex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#7b8a6e'; g.fillRect(0, 0, w, h); // verge
    const y0 = h * 0.42, y1 = h * 0.58; // road band (z -5..5 of a 120 m ground ≈ 0.083 each side)
    g.fillStyle = '#b9c0c9'; g.fillRect(0, y0 - h * 0.05, w, h * 0.05); g.fillRect(0, y1, w, h * 0.05); // sidewalks
    g.fillStyle = '#3d4552'; g.fillRect(0, y0, w, y1 - y0);
    g.fillStyle = '#F4C430'; for (let x = 0; x < w; x += 40) g.fillRect(x, h * 0.4985, 22, h * 0.003);
    g.fillStyle = '#F7F9FF'; g.fillRect(0, y0 + 3, w, 2); g.fillRect(0, y1 - 5, w, 2);
    for (let i = 0; i < 8; i++) g.fillRect(w * 0.46 + i * 9, y0 + 6, 5, y1 - y0 - 12); // crosswalk
  });
  const groundMat = new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.92 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.name = 'ground'; set.add(ground);
  const windowTex = tex(256, 512, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#9aa7b8'; for (let y = 24; y < h - 20; y += 48) for (let x = 20; x < w - 20; x += 56) g.fillRect(x, y, 34, 28);
  });
  const litTex = tex(256, 512, (g, w, h) => {
    g.fillStyle = '#000000'; g.fillRect(0, 0, w, h);
    const cols = ['#F4C430', '#8FD3FF', '#FF7A1A', '#F7F9FF'];
    let k = 0; for (let y = 24; y < h - 20; y += 48) for (let x = 20; x < w - 20; x += 56) { if ((k++ * 7) % 5 < 3) { g.fillStyle = cols[k % 4]; g.fillRect(x, y, 34, 28); } }
  });
  const facades = [];
  const BUILD = [[-34, 14, '#F7F9FF'], [-20, 22, '#8FD3FF'], [-6, 12, '#F4C430'], [8, 18, '#F7F9FF'], [22, 26, '#FFB27A'], [36, 15, '#9ED9B5']];
  BUILD.forEach(([x, hgt, col], i) => {
    const m = new THREE.MeshStandardMaterial({ color: col, map: windowTex, emissiveMap: litTex, emissive: '#000000', roughness: 0.8 });
    m.map = windowTex.clone(); m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; m.map.repeat.set(2, hgt / 10); m.map.needsUpdate = true;
    m.emissiveMap = litTex.clone(); m.emissiveMap.wrapS = m.emissiveMap.wrapT = THREE.RepeatWrapping; m.emissiveMap.repeat.copy(m.map.repeat); m.emissiveMap.needsUpdate = true;
    const b = new THREE.Mesh(new THREE.BoxGeometry(12, hgt, 9), m);
    b.position.set(x, hgt / 2, -14.5 - (i % 2) * 1.5); b.castShadow = b.receiveShadow = true; set.add(b); facades.push(m);
  });
  // two low buildings on the near side, at the ends, so the camera keeps an open view
  for (const x of [-38, 38]) { const m = new THREE.MeshStandardMaterial({ color: '#E2ECFF', roughness: 0.85 }); const b = new THREE.Mesh(new THREE.BoxGeometry(14, 7, 9), m); b.position.set(x, 3.5, 14.5); b.castShadow = b.receiveShadow = true; set.add(b); }
  const lampHeads = []; const neon = [];
  const poleMat = new THREE.MeshStandardMaterial({ color: '#2b3442', roughness: 0.6, metalness: 0.4 });
  for (const x of [-30, -15, 0, 15, 30]) for (const side of [-1, 1]) {
    const z = side * 6.6;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5, 8), poleMat); pole.position.set(x, 2.5, z); pole.castShadow = true; set.add(pole);
    const hm = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#000000' });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), hm); head.position.set(x, 5.1, z); set.add(head); lampHeads.push(hm);
  }
  // neon signs on the far facades (lit only at night)
  [[-20, 8, C.orange], [8, 7, C.light], [22, 9, C.green], [-6, 6, C.saffron]].forEach(([x, y, col]) => {
    const m = new THREE.MeshStandardMaterial({ color: '#222831', emissive: col, emissiveIntensity: 0 });
    const s = new THREE.Mesh(new THREE.BoxGeometry(5, 1.1, 0.2), m); s.position.set(x, y, -9.9); set.add(s);
    const l = new THREE.PointLight(col, 0, 26, 1.6); l.position.set(x, y - 0.6, -8.6); set.add(l);
    neon.push({ m, l });
  });
  // rain
  const RAIN_N = isTouch ? 900 : 1800;
  const rainPos = new Float32Array(RAIN_N * 6);
  const rainSeed = new Float32Array(RAIN_N * 3);
  for (let i = 0; i < RAIN_N; i++) { rainSeed[i * 3] = Math.random() * 60 - 30; rainSeed[i * 3 + 1] = Math.random() * 20; rainSeed[i * 3 + 2] = Math.random() * 40 - 20; }
  const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: '#cfe6ff', transparent: true, opacity: 0.55 }));
  rain.frustumCulled = false; rain.visible = false; scene.add(rain);
  function updateRain(t) {
    if (!rain.visible) return;
    for (let i = 0; i < RAIN_N; i++) {
      const x = rainSeed[i * 3], z = rainSeed[i * 3 + 2];
      const y = 20 - ((rainSeed[i * 3 + 1] + t * 14) % 20);
      rainPos.set([x, y, z, x + 0.05, y - 0.7, z], i * 6);
    }
    rainGeo.attributes.position.needsUpdate = true;
  }

  function applyPreset(id) {
    state.preset = id;
    scene.fog = null; rain.visible = false; groundMat.roughness = 0.92; groundMat.metalness = 0;
    let bg = '#8FD3FF', night = false;
    if (id === 'day') { hemi.color.set('#cfe9ff'); hemi.groundColor.set('#59606b'); hemi.intensity = 0.9; sun.color.set('#ffffff'); sun.intensity = 2.3; sun.position.set(30, 42, 22); renderer.toneMappingExposure = 1.0; }
    if (id === 'golden') { bg = '#FFB066'; hemi.color.set('#ffd9a8'); hemi.groundColor.set('#3a4a6b'); hemi.intensity = 0.6; sun.color.set('#FFB347'); sun.intensity = 2.6; sun.position.set(-48, 9, 16); renderer.toneMappingExposure = 1.05; }
    if (id === 'neon') { bg = '#0B1B44'; night = true; hemi.color.set('#3a5a9a'); hemi.groundColor.set('#0b1020'); hemi.intensity = 0.25; sun.color.set('#8FD3FF'); sun.intensity = 0.35; sun.position.set(20, 40, 30); renderer.toneMappingExposure = 1.15; groundMat.roughness = 0.5; }
    if (id === 'fog') { bg = '#C9D6E3'; hemi.color.set('#eef3f8'); hemi.groundColor.set('#7a8594'); hemi.intensity = 1.1; sun.color.set('#ffffff'); sun.intensity = 0.8; sun.position.set(20, 40, 20); scene.fog = new THREE.Fog('#C9D6E3', 6, 52); renderer.toneMappingExposure = 1.0; }
    if (id === 'rain') { bg = '#7D8A99'; hemi.color.set('#c2ccd8'); hemi.groundColor.set('#3b4350'); hemi.intensity = 0.85; sun.color.set('#dfe8f2'); sun.intensity = 0.5; sun.position.set(10, 40, 20); scene.fog = new THREE.Fog('#7D8A99', 14, 85); rain.visible = true; groundMat.roughness = 0.32; groundMat.metalness = 0.15; renderer.toneMappingExposure = 1.0; }
    scene.background = new THREE.Color(bg);
    for (const m of facades) { m.emissive.set(night ? '#ffffff' : '#000000'); m.emissiveIntensity = night ? 0.9 : 0; }
    for (const m of lampHeads) { m.emissive.set(night || id === 'rain' || id === 'fog' ? '#FFE1A0' : '#000000'); m.emissiveIntensity = night ? 3 : 1.2; }
    for (const n of neon) { n.m.emissiveIntensity = night ? 2.6 : 0.15; n.l.intensity = night ? 60 : 0; }
    refreshPanel(); dirty();
  }

  // ------------------------------------------------------------------ props: build a three.js node for a scene item
  const items = []; // { id, type, name, color, pose, pos, rot, scale, keys:[{t,pos,rot,scale}], node, paint:[], joints }
  let nextId = 1;
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
  function mesh(geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; }
  function buildNode(it) {
    const g = new THREE.Group(); g.name = it.type; const paintMat = std(C[it.color] || C.orange); const paint = [paintMat];
    const dark = std('#1d2433', { roughness: 0.5 }), glass = std('#1a3a6b', { roughness: 0.15, metalness: 0.3 }), white = std(C.white);
    if (it.type === 'box') g.add(mesh(new THREE.BoxGeometry(2, 2, 2), paintMat, 0, 1, 0));
    if (it.type === 'cylinder') g.add(mesh(new THREE.CylinderGeometry(1, 1, 2, 28), paintMat, 0, 1, 0));
    if (it.type === 'wall') g.add(mesh(new THREE.BoxGeometry(6, 3, 0.3), paintMat, 0, 1.5, 0));
    if (it.type === 'ramp') {
      const sh = new THREE.Shape(); sh.moveTo(-2, 0); sh.lineTo(2, 0); sh.lineTo(2, 1.5); sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 3, bevelEnabled: false }); geo.translate(0, 0, -1.5);
      g.add(mesh(geo, paintMat));
    }
    if (it.type === 'car' || it.type === 'van' || it.type === 'bus') {
      const D = { car: { L: 4.4, W: 1.85, H: 0.8, cab: [2.3, 0.72, -0.2], wr: 0.36 }, van: { L: 5.2, W: 2.0, H: 2.0, cab: null, wr: 0.4 }, bus: { L: 12, W: 2.5, H: 2.7, cab: null, wr: 0.5 } }[it.type];
      const body = mesh(new THREE.BoxGeometry(D.L, D.H, D.W), paintMat, 0, D.wr + D.H / 2, 0); g.add(body);
      if (D.cab) g.add(mesh(new THREE.BoxGeometry(D.cab[0], D.cab[1], D.W * 0.92), glass, D.cab[2], D.wr + D.H + D.cab[1] / 2, 0));
      else { // window band
        g.add(mesh(new THREE.BoxGeometry(D.L * 0.86, D.H * 0.3, D.W + 0.02), glass, -D.L * 0.03, D.wr + D.H * 0.68, 0));
        g.add(mesh(new THREE.BoxGeometry(0.06, D.H * 0.45, D.W * 0.9), glass, D.L / 2 + 0.01, D.wr + D.H * 0.62, 0));
      }
      const wg = new THREE.CylinderGeometry(D.wr, D.wr, 0.3, 18); wg.rotateX(Math.PI / 2);
      const ax = D.L / 2 - Math.max(0.8, D.L * 0.16);
      for (const x of [-ax, ax]) for (const z of [-1, 1]) g.add(mesh(wg, dark, x, D.wr, z * (D.W / 2 - 0.05)));
      const hl = std('#ffffff', { emissive: '#FFF4D0', emissiveIntensity: 1.5 });
      for (const z of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.06, 0.18, 0.36), hl, D.L / 2 + 0.03, D.wr + D.H * 0.45, z * (D.W / 2 - 0.35)));
      const tl = std('#E0301E', { emissive: '#E0301E', emissiveIntensity: 0.8 });
      for (const z of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.06, 0.18, 0.3), tl, -D.L / 2 - 0.03, D.wr + D.H * 0.45, z * (D.W / 2 - 0.3)));
    }
    let joints = null;
    if (it.type === 'person') {
      const skin = std('#c9a27e'), shirt = paintMat, pants = std('#2B3A67');
      const hips = new THREE.Group(); hips.position.y = 0.98; g.add(hips);
      hips.add(mesh(new THREE.CapsuleGeometry(0.16, 0.1, 4, 10), pants, 0, 0.02, 0));
      const spine = new THREE.Group(); spine.position.y = 0.08; hips.add(spine);
      spine.add(mesh(new THREE.CapsuleGeometry(0.19, 0.36, 4, 12), shirt, 0, 0.3, 0));
      const neck = new THREE.Group(); neck.position.y = 0.62; spine.add(neck);
      neck.add(mesh(new THREE.SphereGeometry(0.13, 16, 12), skin, 0, 0.14, 0));
      neck.add(mesh(new THREE.BoxGeometry(0.06, 0.05, 0.08), skin, 0, 0.13, 0.13)); // nose: shows which way they face
      const limb = (parent, x, y, len, r, mat) => { const j = new THREE.Group(); j.position.set(x, y, 0); parent.add(j); j.add(mesh(new THREE.CapsuleGeometry(r, len - 2 * r, 4, 8), mat, 0, -len / 2, 0)); return j; };
      const sL = limb(spine, 0.26, 0.5, 0.3, 0.055, shirt), sR = limb(spine, -0.26, 0.5, 0.3, 0.055, shirt);
      const eL = limb(sL, 0, -0.3, 0.28, 0.05, skin), eR = limb(sR, 0, -0.3, 0.28, 0.05, skin); eL.position.x = 0; eR.position.x = 0;
      const hL = limb(hips, 0.1, -0.02, 0.46, 0.075, pants), hR = limb(hips, -0.1, -0.02, 0.46, 0.075, pants);
      const kL = limb(hL, 0, -0.46, 0.46, 0.065, pants), kR = limb(hR, 0, -0.46, 0.46, 0.065, pants); kL.position.x = 0; kR.position.x = 0;
      joints = { hips, spine, neck, sL, sR, eL, eR, hL, hR, kL, kR };
    }
    g.traverse((o) => { o.userData.item = it; });
    it.node = g; it.paint = paint; it.joints = joints;
    applyPose(it);
    return g;
  }
  function applyPose(it) {
    if (!it.joints) return;
    const J = it.joints, z = (j) => j.rotation.set(0, 0, 0);
    Object.values(J).forEach(z); J.hips.position.y = 0.98;
    const P = it.pose || 'stand';
    if (P === 'stand') { J.sL.rotation.z = 0.12; J.sR.rotation.z = -0.12; }
    if (P === 'walk') { J.hL.rotation.x = -0.45; J.kL.rotation.x = 0.25; J.hR.rotation.x = 0.35; J.kR.rotation.x = 0.45; J.sL.rotation.x = 0.4; J.sR.rotation.x = -0.4; J.eL.rotation.x = -0.3; J.eR.rotation.x = -0.3; }
    if (P === 'run') { J.spine.rotation.x = 0.25; J.hL.rotation.x = -1.0; J.kL.rotation.x = 1.2; J.hR.rotation.x = 0.6; J.kR.rotation.x = 1.0; J.sL.rotation.x = 1.0; J.sR.rotation.x = -0.9; J.eL.rotation.x = -1.4; J.eR.rotation.x = -1.4; J.hips.position.y = 0.9; }
    if (P === 'point') { J.sR.rotation.x = -1.5; J.sL.rotation.z = 0.12; J.neck.rotation.y = -0.2; }
    if (P === 'wave') { J.sR.rotation.z = -2.6; J.eR.rotation.z = 0.6; J.sL.rotation.z = 0.12; }
    if (P === 'sit') { J.hips.position.y = 0.5; J.hL.rotation.x = -1.57; J.hR.rotation.x = -1.57; J.kL.rotation.x = 1.57; J.kR.rotation.x = 1.57; J.sL.rotation.x = -0.5; J.sR.rotation.x = -0.5; J.eL.rotation.x = -0.6; J.eR.rotation.x = -0.6; }
  }
  const DEFAULTS = { box: 'orange', cylinder: 'light', wall: 'white', ramp: 'saffron', person: 'orange', car: 'royal', van: 'white', bus: 'saffron' };
  function addItem(type, opts = {}) {
    const count = items.filter((i) => i.type === type).length + 1;
    const label = (KINDS.find((k) => k.id === type) || { label: type }).label;
    const it = { id: opts.id || 'o' + (nextId++), type, name: opts.name || `${label} ${count}`, color: opts.color || DEFAULTS[type] || 'orange', pose: opts.pose || (type === 'person' ? 'stand' : null),
      pos: opts.pos ? opts.pos.slice() : spawnPoint(type), rot: opts.rot ? opts.rot.slice() : [0, type === 'person' ? 0 : 0, 0], scale: opts.scale ? opts.scale.slice() : [1, 1, 1], keys: (opts.keys || []).map(cloneKey) };
    const n = parseInt(String(it.id).replace(/^o/, ''), 10); if (Number.isFinite(n) && n >= nextId) nextId = n + 1;
    buildNode(it); scene.add(it.node); items.push(it);
    placeNode(it, it.pos, it.rot, it.scale);
    if (!opts.silent) { select(it); dirty(); say(`${it.name} is on set. Drag it to its spot.`); }
    return it;
  }
  function spawnPoint(type) {
    // in front of the director's eye, on the ground
    const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(0, -0.1), view === 'camera' ? shotCam : dirCam);
    const p = new THREE.Vector3(); ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p);
    if (!p || !Number.isFinite(p.x) || p.length() > 50) p.set(0, 0, 0);
    const n = items.length % 6; p.x += (n % 3 - 1) * 4; p.z += (Math.floor(n / 3) ? 3 : 0); // fan new pieces out so they do not pile up
    p.x = clamp(p.x, -40, 40); p.z = clamp(p.z, -20, 20);
    return [r4(p.x), 0, r4(p.z)];
  }
  function cloneKey(k) { return { t: r4(k.t), pos: r4a(k.pos), rot: r4a(k.rot), scale: r4a(k.scale) }; }
  function placeNode(it, pos, rot, scale) { it.node.position.set(pos[0], pos[1], pos[2]); it.node.rotation.set(rot[0] * DEG, rot[1] * DEG, rot[2] * DEG); it.node.scale.set(scale[0], scale[1], scale[2]); it.cur = { pos: pos.slice(), rot: rot.slice(), scale: scale.slice() }; }
  function removeItem(it) { scene.remove(it.node); it.node.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); items.splice(items.indexOf(it), 1); if (selected === it) select(null); dirty(); }
  function setPaint(it, color) { it.color = color; for (const m of it.paint) m.color.set(C[color]); dirty(); }

  // keyframes: linear between marks, held before the first and after the last
  function poseAt(it, t) {
    const k = it.keys; if (!k.length) return { pos: it.pos, rot: it.rot, scale: it.scale };
    if (t <= k[0].t) return k[0]; if (t >= k[k.length - 1].t) return k[k.length - 1];
    let i = 0; while (i < k.length - 1 && k[i + 1].t < t) i++;
    const a = k[i], b = k[i + 1], u = (t - a.t) / (b.t - a.t || 1);
    const L = (x, y) => x.map((v, j) => v + (y[j] - v) * u);
    return { pos: L(a.pos, b.pos), rot: L(a.rot, b.rot), scale: L(a.scale, b.scale) };
  }
  function setMark(it, t) {
    const c = it.cur; const key = cloneKey({ t, pos: c.pos, rot: c.rot, scale: c.scale });
    const i = it.keys.findIndex((k) => Math.abs(k.t - key.t) < 0.05);
    if (i >= 0) it.keys[i] = key; else it.keys.push(key);
    it.keys.sort((a, b) => a.t - b.t);
    if (it.keys.length === 1) { it.pos = key.pos.slice(); it.rot = key.rot.slice(); it.scale = key.scale.slice(); }
    dirty(); drawTicks();
    return key;
  }
  function deleteMark(it, t) { const i = it.keys.findIndex((k) => Math.abs(k.t - t) < 0.05); if (i < 0) return false; it.keys.splice(i, 1); dirty(); drawTicks(); return true; }

  // ------------------------------------------------------------------ the virtual camera
  const cam = { pos: [0, 1.6, 12], q: [0, 0, 0, 1], lens: 35, path: [] };
  const camYP = { yaw: 0, pitch: -3 };
  function camFromYP() { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(camYP.pitch * DEG, camYP.yaw * DEG, 0, 'YXZ')); cam.q = r4a([q.x, q.y, q.z, q.w]); }
  function ypFromQ(q) { const f = new THREE.Vector3(0, 0, -1).applyQuaternion(q); camYP.yaw = Math.atan2(-f.x, -f.z) / DEG; camYP.pitch = Math.asin(clamp(f.y, -1, 1)) / DEG; }
  camFromYP();
  function setLens(mm) { cam.lens = mm; shotCam.setFocalLength(mm); shotCam.updateProjectionMatrix(); $('#guide-lens').textContent = `${mm} mm`; refreshPanel(); dirty(); }
  // the camera body seen from the director's chair (layer 1: the shot camera never sees itself)
  const rig = new THREE.Group();
  { const bodyM = std(C.royal), lensM = std('#1d2433'), tally = std('#E0301E', { emissive: '#E0301E', emissiveIntensity: 1 });
    rig.add(mesh(new THREE.BoxGeometry(0.34, 0.26, 0.46), bodyM, 0, 0, 0.12));
    const lg = new THREE.CylinderGeometry(0.09, 0.11, 0.22, 16); lg.rotateX(Math.PI / 2); rig.add(mesh(lg, lensM, 0, 0, -0.2));
    rig.add(mesh(new THREE.SphereGeometry(0.035, 8, 6), tally, 0.12, 0.15, 0.2));
    const mag = new THREE.CylinderGeometry(0.13, 0.13, 0.06, 18); mag.rotateZ(Math.PI / 2); rig.add(mesh(mag, bodyM, 0, 0.24, 0.05)); rig.add(mesh(mag, bodyM, 0, 0.24, 0.3)); }
  scene.add(rig);
  const helper = new THREE.CameraHelper(shotCam); scene.add(helper);
  const pathLine = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: C.green })); pathLine.frustumCulled = false; scene.add(pathLine);
  const selBox = new THREE.BoxHelper(undefined, C.saffron); selBox.visible = false; scene.add(selBox);
  const toLayer1 = (o) => o.traverse((c) => c.layers.set(1));
  [rig, helper, pathLine, selBox].forEach(toLayer1);

  function pathAt(t) {
    const P = cam.path; if (!P.length) return null;
    if (t <= P[0].t) return P[0]; if (t >= P[P.length - 1].t) return P[P.length - 1];
    let lo = 0, hi = P.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P[m].t <= t) lo = m; else hi = m; }
    const a = P[lo], b = P[hi], u = (t - a.t) / (b.t - a.t || 1);
    const p = a.p.map((v, j) => v + (b.p[j] - v) * u);
    const q = new THREE.Quaternion(...a.q).slerp(new THREE.Quaternion(...b.q), u);
    return { t, p, q: [q.x, q.y, q.z, q.w] };
  }
  function applyCamPose(p, q) { shotCam.position.set(p[0], p[1], p[2]); shotCam.quaternion.set(q[0], q[1], q[2], q[3]); shotCam.updateMatrixWorld(); rig.position.copy(shotCam.position); rig.quaternion.copy(shotCam.quaternion); helper.update(); }
  function drawPathLine() {
    const pts = cam.path.map((s) => new THREE.Vector3(...s.p));
    pathLine.geometry.dispose(); pathLine.geometry = new THREE.BufferGeometry().setFromPoints(pts.length ? pts : [new THREE.Vector3(), new THREE.Vector3()]);
    pathLine.visible = pts.length > 1;
  }

  // phone as camera: DeviceOrientation (iOS asks permission on a tap), yaw calibrated so the shot does not jump
  const phone = { on: false, got: false, offset: new THREE.Quaternion(), dq: new THREE.Quaternion(), needCal: true, last: null };
  const zee = new THREE.Vector3(0, 0, 1), q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)), eul = new THREE.Euler(), q0 = new THREE.Quaternion();
  function deviceQuat(alpha, beta, gamma, orient) {
    eul.set(beta * DEG, alpha * DEG, -gamma * DEG, 'YXZ');
    const q = new THREE.Quaternion().setFromEuler(eul); q.multiply(q1); q.multiply(q0.setFromAxisAngle(zee, -orient * DEG)); return q;
  }
  const yawOf = (q) => { const f = new THREE.Vector3(0, 0, -1).applyQuaternion(q); return Math.atan2(-f.x, -f.z); };
  function onOrient(e) {
    if (!phone.on || e.alpha == null) return;
    phone.got = true;
    const orient = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    const dq = deviceQuat(e.alpha, e.beta, e.gamma, orient);
    if (phone.needCal) { const cur = new THREE.Quaternion(...cam.q); phone.offset.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yawOf(cur) - yawOf(dq)); phone.needCal = false; }
    if (!liveCamera()) return;
    const q = phone.offset.clone().multiply(dq);
    cam.q = r4a([q.x, q.y, q.z, q.w]); ypFromQ(q);
  }
  window.addEventListener('deviceorientation', onOrient);
  async function phoneToggle() {
    if (phone.on) { phone.on = false; refreshPanel(); say('Phone camera parked. Drag the frame to aim.'); return true; }
    const DOE = window.DeviceOrientationEvent;
    if (!DOE) { say('This browser has no motion sensor access. Drag the frame to aim instead.', 5000); return false; }
    if (typeof DOE.requestPermission === 'function') {
      try { const r = await DOE.requestPermission(); if (r !== 'granted') { say('Motion access was declined. Drag the frame to aim instead. On iPhone, Safari asks once; to reset it, close and reopen the page.', 6500); return false; } }
      catch (err) { say('Safari did not grant motion access here. Try Open full page, then tap Phone as camera again.', 6000); return false; }
    }
    phone.on = true; phone.got = false; phone.needCal = true;
    setView('camera');
    say('Phone is the camera. Hold it like a viewfinder; thumb the stick to dolly and truck.', 4200);
    setTimeout(() => { if (phone.on && !phone.got) say('No motion reading reached the stage yet. On a laptop, drag the frame to aim.', 5000); }, 2000);
    refreshPanel();
    return true;
  }

  // ------------------------------------------------------------------ state, time, playback, recording
  const state = { t: 0, duration: 8, playing: false, rec: null, replay: false, preset: 'day', name: 'Untitled scene', countdown: 0 };
  let view = 'director';
  let selected = null, tool = 'move';
  const liveCamera = () => !!state.rec || !cam.path.length; // the camera answers the stick, the drag and the phone
  function setTime(t) {
    state.t = clamp(t, 0, state.duration);
    for (const it of items) { const p = poseAt(it, state.t); placeNode(it, p.pos, p.rot, p.scale); }
    if (!state.rec && cam.path.length) { const s = pathAt(state.t); cam.pos = s.p.slice(); cam.q = s.q.slice(); }
    applyCamPose(cam.pos, cam.q);
    scrub.value = String(state.t); timeEl.textContent = state.t.toFixed(1) + ' s';
    if (selected) selBox.setFromObject(selected.node);
  }
  function play(on = !state.playing) {
    if (on && state.t >= state.duration - 1e-3) setTime(0);
    state.playing = on; playBtn.innerHTML = on ? '&#10074;&#10074;' : '&#9654;'; playBtn.setAttribute('aria-label', on ? 'Pause' : 'Play');
    if (!on) state.replay = false;
  }
  function recordStart({ countdown = 3 } = {}) {
    if (state.rec) return;
    if (cam.path.length) { const s0 = pathAt(0); cam.pos = s0.p.slice(); cam.q = s0.q.slice(); ypFromQ(new THREE.Quaternion(...cam.q)); }
    cam.path = []; drawPathLine(); play(false); setTime(0); setView('camera'); phone.needCal = true;
    const go = () => {
      state.countdown = 0;
      state.rec = { samples: [] }; sample(); play(true);
      if (innerWidth < 900 && tab) { tab = null; refreshPanel(); }
      say('Rolling. Fly the shot; it cuts at ' + state.duration + ' s, or tap \u25A0 to cut.', 0); statusEl.classList.add('recdot'); refreshPanel();
    };
    if (countdown > 0) {
      state.countdown = countdown; let n = countdown; say(`Rolling in ${n}`, 0);
      const tick = () => { n--; if (n <= 0) go(); else { say(`Rolling in ${n}`, 0); setTimeout(tick, 1000); } };
      setTimeout(tick, 1000);
    } else go();
  }
  function sample() { state.rec.samples.push({ t: r4(state.t), p: r4a(cam.pos), q: r4a(cam.q) }); }
  function recordStop() {
    if (!state.rec) return;
    const last = state.rec.samples[state.rec.samples.length - 1];
    if (!last || last.t < state.t) sample();
    cam.path = state.rec.samples; state.rec = null; play(false); statusEl.classList.remove('recdot');
    drawPathLine(); drawTicks(); dirty(); refreshPanel();
    const d = cam.path.length ? cam.path[cam.path.length - 1].t : 0;
    say(`Cut. Take saved: ${d.toFixed(1)} s, ${cam.path.length} camera samples. Replay to see it again.`, 5000);
  }
  function replay() { if (!cam.path.length) { say('No take yet. Record one first.'); return; } setView('camera'); setTime(0); state.replay = true; play(true); say('Replaying the take', 2000); }
  function clearPath() { cam.path = []; drawPathLine(); drawTicks(); dirty(); refreshPanel(); say('Path cleared. The camera is yours again.'); }

  // ------------------------------------------------------------------ serialization (shot plan)
  function storyboardTimes() { const n = 6; return Array.from({ length: n }, (_, i) => r4(i * state.duration / (n - 1))); }
  function toJSON() {
    shotCam.setFocalLength(cam.lens);
    return {
      format: FORMAT, version: 1, app: 'Real to Reels Studio Alley, Stage 1', name: state.name,
      set: { street: 'studio-alley-street', look: state.preset },
      timeline: { duration: state.duration, units: 'seconds', interpolation: 'linear' },
      objects: items.map((it) => ({ id: it.id, type: it.type, name: it.name, color: it.color, ...(it.pose ? { pose: it.pose } : {}),
        pos: r4a(it.pos), rot: r4a(it.rot), scale: r4a(it.scale), keys: it.keys.map(cloneKey) })),
      camera: { lensMM: cam.lens, sensorWidthMM: SENSOR_W, aspect: '16:9', verticalFovDeg: r4(shotCam.fov), pose: cam.path.length ? { p: cam.path[0].p.slice(), q: cam.path[0].q.slice() } : { p: r4a(cam.pos), q: r4a(cam.q) },
        path: { samples: cam.path.map((s) => ({ t: s.t, p: s.p.slice(), q: s.q.slice() })), axes: 'three.js: y up, -z forward, metres; q is x,y,z,w' } },
      storyboard: { frames: storyboardTimes() }
    };
  }
  function exportString() { const j = toJSON(); j.savedAt = new Date().toISOString(); return JSON.stringify(j, null, 2); }
  function fromJSON(j) {
    if (typeof j === 'string') j = JSON.parse(j);
    if (!j || j.format !== FORMAT) throw new Error('That file is not a Real to Reels shot plan.');
    const num = (v, d = 0) => (Number.isFinite(+v) ? +v : d);
    const vec = (a, n, d) => (Array.isArray(a) && a.length === n ? a.map((v) => num(v)) : d.slice());
    play(false); if (state.rec) { state.rec = null; statusEl.classList.remove('recdot'); }
    for (const it of items.slice()) { scene.remove(it.node); } items.length = 0; select(null); nextId = 1;
    state.name = String(j.name || 'Imported scene').slice(0, 80); $('#scene-name').textContent = state.name;
    state.duration = clamp(num(j.timeline && j.timeline.duration, 8), 1, 120);
    scrub.max = String(state.duration);
    for (const o of j.objects || []) {
      if (!KINDS.find((k) => k.id === o.type)) continue;
      addItem(o.type, { silent: true, id: String(o.id || ''), name: String(o.name || '').slice(0, 60) || undefined, color: PAINTS.includes(o.color) ? o.color : undefined, pose: POSES.includes(o.pose) ? o.pose : undefined,
        pos: vec(o.pos, 3, [0, 0, 0]), rot: vec(o.rot, 3, [0, 0, 0]), scale: vec(o.scale, 3, [1, 1, 1]),
        keys: (o.keys || []).filter((k) => k && Number.isFinite(+k.t)).map((k) => ({ t: num(k.t), pos: vec(k.pos, 3, [0, 0, 0]), rot: vec(k.rot, 3, [0, 0, 0]), scale: vec(k.scale, 3, [1, 1, 1]) })).sort((a, b) => a.t - b.t) });
    }
    const c = j.camera || {};
    cam.lens = LENSES.includes(num(c.lensMM)) ? num(c.lensMM) : 35;
    cam.pos = vec(c.pose && c.pose.p, 3, [0, 1.6, 12]); cam.q = vec(c.pose && c.pose.q, 4, [0, 0, 0, 1]);
    cam.path = ((c.path && c.path.samples) || []).filter((s) => s && Number.isFinite(+s.t)).map((s) => ({ t: num(s.t), p: vec(s.p, 3, [0, 1.6, 12]), q: vec(s.q, 4, [0, 0, 0, 1]) })).sort((a, b) => a.t - b.t);
    ypFromQ(new THREE.Quaternion(...cam.q));
    setLens(cam.lens);
    applyPreset(PRESETS.find((p) => p.id === (j.set && j.set.look)) ? j.set.look : 'day');
    drawPathLine(); setTime(0); drawTicks(); refreshPanel();
  }
  let saveTimer = 0;
  function dirty() { clearTimeout(saveTimer); saveTimer = setTimeout(() => { try { localStorage.setItem(AUTOSAVE, JSON.stringify(toJSON())); } catch {} }, 500); }
  function savedList() { try { return JSON.parse(localStorage.getItem(SAVED) || '{}'); } catch { return {}; } }
  function saveAs(name) {
    name = (name || state.name || 'Untitled scene').trim().slice(0, 60) || 'Untitled scene';
    state.name = name; $('#scene-name').textContent = name;
    const all = savedList(); all[name] = toJSON(); all[name].savedAt = new Date().toISOString();
    try { localStorage.setItem(SAVED, JSON.stringify(all)); say(`Saved "${name}" on this device.`); } catch { say('This browser would not save it (storage full or private mode). Download the shot plan instead.', 5000); }
    refreshPanel();
  }
  function download(name, blob) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  const slug = () => (state.name || 'scene').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'scene';

  // storyboard: six frames through the shot camera, laid out on one sheet
  function storyboardCanvas() {
    const FW = 640, FH = 360, PAD = 24, HEAD = 92, CAP = 44, cols = 2, rows = 3;
    const sheet = document.createElement('canvas'); sheet.width = PAD + cols * (FW + PAD); sheet.height = HEAD + rows * (FH + CAP + PAD) + PAD;
    const g = sheet.getContext('2d');
    g.fillStyle = C.white; g.fillRect(0, 0, sheet.width, sheet.height);
    g.fillStyle = C.royal; g.fillRect(0, 0, sheet.width, HEAD - 16); g.fillStyle = C.orange; g.fillRect(0, HEAD - 16, sheet.width, 6);
    g.fillStyle = C.saffron; g.font = '700 20px Georgia, serif'; g.fillText('REAL TO REELS STUDIO ALLEY  \u00b7  STAGE 1', PAD, 32);
    g.fillStyle = '#fff'; g.font = '700 26px -apple-system, Segoe UI, Arial, sans-serif'; g.fillText(`${state.name}  \u00b7  ${cam.lens} mm  \u00b7  ${state.duration} s  \u00b7  ${PRESETS.find((p) => p.id === state.preset).label}`, PAD, 64);
    const keepT = state.t, keepW = canvas.width, keepH = canvas.height, keepPR = renderer.getPixelRatio();
    const helpers = [rig, helper, pathLine, selBox].map((o) => [o, o.visible]); helpers.forEach(([o]) => { o.visible = false; });
    renderer.setPixelRatio(1); renderer.setSize(FW, FH, false); shotCam.aspect = ASPECT; shotCam.setFocalLength(cam.lens); shotCam.updateProjectionMatrix();
    renderer.setViewport(0, 0, FW, FH); renderer.setScissorTest(false);
    storyboardTimes().forEach((t, i) => {
      setTime(t); updateRain(t);
      renderer.clear(); renderer.render(scene, shotCam);
      const x = PAD + (i % cols) * (FW + PAD), y = HEAD + Math.floor(i / cols) * (FH + CAP + PAD);
      g.drawImage(renderer.domElement, 0, 0, FW, FH, x, y, FW, FH);
      g.strokeStyle = C.navy; g.lineWidth = 3; g.strokeRect(x, y, FW, FH);
      g.fillStyle = C.orange; g.fillRect(x, y + FH, 86, CAP - 8);
      g.fillStyle = '#fff'; g.font = '800 20px -apple-system, Segoe UI, Arial, sans-serif'; g.fillText(`${i + 1}`, x + 14, y + FH + 26);
      g.fillStyle = C.navy; g.fillText(`${t.toFixed(1)} s`, x + 100, y + FH + 26);
    });
    helpers.forEach(([o, v]) => { o.visible = v; });
    renderer.setPixelRatio(keepPR); renderer.setSize(keepW / keepPR, keepH / keepPR, false); resize(); setTime(keepT);
    return sheet;
  }

  // ------------------------------------------------------------------ selection and touch manipulation
  function select(it) {
    selected = it;
    selBox.visible = !!it; if (it) selBox.setFromObject(it.node);
    drawTicks(); refreshPanel();
  }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pickAt(x, y) {
    const r = canvas.getBoundingClientRect(); ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, dirCam); ray.layers.set(0);
    const hits = ray.intersectObjects(items.map((i) => i.node), true);
    return hits.length ? { it: hits[0].object.userData.item, point: hits[0].point } : null;
  }
  function groundAt(x, y, h) { const r = canvas.getBoundingClientRect(); ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, dirCam); const p = new THREE.Vector3(); return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -h), p) ? p : null; }
  const drag = { on: false, id: -1, it: null, sx: 0, sy: 0, off: null, start: null, moved: false, aim: false };
  const touches = new Map();
  canvas.addEventListener('pointerdown', (e) => {
    touches.set(e.pointerId, e);
    if (touches.size > 1) { if (drag.on) endDrag(); return; }
    drag.sx = e.clientX; drag.sy = e.clientY; drag.moved = false; drag.id = e.pointerId;
    if (view === 'camera') {
      drag.aim = true; drag.ax = camYP.yaw; drag.ay = camYP.pitch; canvas.setPointerCapture(e.pointerId); return;
    }
    const h = pickAt(e.clientX, e.clientY);
    if (h) {
      if (selected !== h.it) select(h.it);
      const it = h.it;
      drag.on = true; drag.it = it; controls.orbit.enabled = false; canvas.setPointerCapture(e.pointerId);
      drag.start = { pos: it.cur.pos.slice(), rot: it.cur.rot.slice(), scale: it.cur.scale.slice() };
      const gp = groundAt(e.clientX, e.clientY, it.cur.pos[1]);
      drag.off = gp ? [it.cur.pos[0] - gp.x, it.cur.pos[2] - gp.z] : [0, 0];
    }
  }, true);
  canvas.addEventListener('pointermove', (e) => {
    if (touches.has(e.pointerId)) touches.set(e.pointerId, e);
    if (e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (Math.hypot(dx, dy) > 6) drag.moved = true;
    if (drag.aim) {
      if (!liveCamera() || phone.on) return;
      camYP.yaw = drag.ax - dx * 0.15; camYP.pitch = clamp(drag.ay + dy * 0.12, -85, 85); camFromYP(); return;
    }
    if (!drag.on || !drag.moved) return;
    const it = drag.it, s = drag.start, c = { pos: s.pos.slice(), rot: s.rot.slice(), scale: s.scale.slice() };
    if (tool === 'move') { const gp = groundAt(e.clientX, e.clientY, s.pos[1]); if (gp) { c.pos[0] = r4(clamp(gp.x + drag.off[0], -58, 58)); c.pos[2] = r4(clamp(gp.z + drag.off[1], -58, 58)); } }
    if (tool === 'turn') c.rot[1] = r4(((s.rot[1] - dx * 0.6) % 360 + 360) % 360);
    if (tool === 'size') { const k = Math.exp(-dy * 0.006); c.scale = s.scale.map((v) => r4(clamp(v * k, 0.1, 20))); }
    if (tool === 'lift') c.pos[1] = r4(clamp(s.pos[1] - dy * 0.02, 0, 30));
    placeNode(it, c.pos, c.rot, c.scale);
    if (!it.keys.length) { it.pos = c.pos.slice(); it.rot = c.rot.slice(); it.scale = c.scale.slice(); }
    selBox.setFromObject(it.node);
  });
  function endDrag() {
    if (drag.on && drag.moved) { dirty(); if (drag.it.keys.length) say(`Moved. Tap Set mark to keep it at ${state.t.toFixed(1)} s.`, 4000); }
    drag.on = false; drag.it = null; drag.aim = false; drag.id = -1; controls.orbit.enabled = true;
  }
  const up = (e) => {
    touches.delete(e.pointerId);
    if (e.pointerId !== drag.id) return;
    const tapEmpty = !drag.on && !drag.aim && !drag.moved;
    if (drag.aim && !drag.moved) { /* tap in camera view: nothing */ }
    if (drag.aim && drag.moved) dirty();
    endDrag();
    if (tapEmpty && view === 'director' && !pickAt(e.clientX, e.clientY)) select(null);
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  controls.orbit = new OrbitControls(dirCam, canvas);
  controls.orbit.target.set(0, 1, 0); controls.orbit.enableDamping = true; controls.orbit.maxPolarAngle = Math.PI * 0.49; controls.orbit.minDistance = 3; controls.orbit.maxDistance = 120;
  controls.orbit.update();

  // joystick (dolly and truck) and boom buttons, plus WASD / QE on a keyboard
  const joy = $('#joy'), knob = joy.querySelector('.knob'), stick = { x: 0, y: 0, id: -1 }, boomHold = { v: 0 }, keys = new Set();
  joy.addEventListener('pointerdown', (e) => { stick.id = e.pointerId; joy.setPointerCapture(e.pointerId); moveStick(e); e.preventDefault(); });
  joy.addEventListener('pointermove', (e) => { if (e.pointerId === stick.id) moveStick(e); });
  const stickUp = (e) => { if (e.pointerId !== stick.id) return; stick.id = -1; stick.x = stick.y = 0; knob.style.transform = ''; };
  joy.addEventListener('pointerup', stickUp); joy.addEventListener('pointercancel', stickUp);
  function moveStick(e) { const r = joy.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; knob.style.transform = `translate(${x * 36}px, ${y * 36}px)`; }
  root.querySelectorAll('[data-boom]').forEach((b) => { const v = +b.dataset.boom; b.addEventListener('pointerdown', (e) => { boomHold.v = v; e.preventDefault(); }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { boomHold.v = 0; }); });
  window.addEventListener('keydown', (e) => { if (e.target && e.target.tagName === 'INPUT') return; keys.add(e.code); if (e.code === 'Space') { e.preventDefault(); play(); } });
  window.addEventListener('keyup', (e) => keys.delete(e.code)); window.addEventListener('blur', () => keys.clear());
  function flyCamera(dt) {
    if (!liveCamera() || view !== 'camera') return;
    let fx = stick.x, fy = stick.y, fb = boomHold.v;
    if (keys.has('KeyW') || keys.has('ArrowUp')) fy -= 1; if (keys.has('KeyS') || keys.has('ArrowDown')) fy += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) fx -= 1; if (keys.has('KeyD') || keys.has('ArrowRight')) fx += 1;
    if (keys.has('KeyE')) fb += 1; if (keys.has('KeyQ')) fb -= 1;
    if (!fx && !fy && !fb) return;
    const yaw = camYP.yaw * DEG, sp = 4;
    const fwd = [-Math.sin(yaw), -Math.cos(yaw)], right = [Math.cos(yaw), -Math.sin(yaw)];
    cam.pos = r4a([clamp(cam.pos[0] + (fwd[0] * -fy + right[0] * fx) * sp * dt, -58, 58), clamp(cam.pos[1] + fb * 1.6 * dt, 0.2, 40), clamp(cam.pos[2] + (fwd[1] * -fy + right[1] * fx) * sp * dt, -58, 58)]);
  }

  // ------------------------------------------------------------------ views, layout
  function setView(v) {
    view = v;
    root.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('on', b.dataset.view === v));
    $('#guide').hidden = v !== 'camera'; $('#joy').hidden = v !== 'camera'; $('#boom').hidden = v !== 'camera';
    $('#monitor-tag').hidden = v !== 'director';
    controls.orbit.enabled = v === 'director';
    resize();
  }
  root.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));
  const lay = { frame: { x: 0, y: 0, w: 1, h: 1 }, mon: { x: 0, y: 0, w: 1, h: 1 } };
  function resize() {
    const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight;
    renderer.setSize(w, h, false); dirCam.aspect = w / h; dirCam.updateProjectionMatrix();
    const lower = $('.lower').getBoundingClientRect(), topH = 64;
    const availH = Math.max(120, (lower.top || h) - topH - 8);
    let fw = w - 16, fh = fw / ASPECT; if (fh > availH) { fh = availH; fw = fh * ASPECT; }
    lay.frame = { x: (w - fw) / 2, y: topH + (availH - fh) / 2, w: fw, h: fh };
    const g = $('#guide'); Object.assign(g.style, { left: lay.frame.x + 'px', top: lay.frame.y + 'px', width: fw + 'px', height: fh + 'px' });
    const mw = w < 600 ? 150 : 300, mh = mw / ASPECT;
    lay.mon = { x: w - mw - 10, y: topH + 6, w: mw, h: mh };
    const tag = $('#monitor-tag'); Object.assign(tag.style, { left: (lay.mon.x + 6) + 'px', top: (lay.mon.y + 6) + 'px' });
    $('.st-status').style.top = 'auto'; $('.st-status').style.bottom = (h - (lower.top || h) + (view === 'camera' ? 176 : 10)) + 'px';
    const joyEl = $('#joy'); joyEl.style.bottom = (h - (lower.top || h) + 34) + 'px';
    $('#boom').style.bottom = (h - (lower.top || h) + 34) + 'px';
  }
  window.addEventListener('resize', () => setTimeout(resize, 50));
  new ResizeObserver(() => resize()).observe($('.lower'));

  // ------------------------------------------------------------------ the timeline and panels
  const playBtn = $('#play'), scrub = $('#scrub'), timeEl = $('#tl-time'), ticks = $('#ticks');
  playBtn.addEventListener('click', () => { if (state.rec) { recordStop(); return; } if (state.countdown) return; play(); });
  scrub.addEventListener('input', () => { play(false); setTime(+scrub.value); });
  $('#mark').addEventListener('click', () => {
    if (!selected) { say('Pick a piece on set first, then Set mark.'); return; }
    const k = setMark(selected, state.t); say(`${selected.name} marked at ${k.t.toFixed(1)} s.`);
  });
  function drawTicks() {
    ticks.innerHTML = '';
    if (selected) for (const k of selected.keys) { if (k.t > state.duration + 1e-6) continue; const i = document.createElement('i'); i.style.left = (k.t / state.duration * 100) + '%'; ticks.appendChild(i); }
    if (cam.path.length) { const b = document.createElement('b'); const e = Math.min(1, cam.path[cam.path.length - 1].t / state.duration); b.style.left = '0%'; b.style.width = (e * 100) + '%'; ticks.appendChild(b); }
  }
  let tab = null;
  root.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { tab = tab === b.dataset.tab ? null : b.dataset.tab; refreshPanel(); }));
  const sheet = $('#sheet');
  function btn(label, attrs = {}, cls = '') { return `<button type="button" class="b ${cls}" ${Object.entries(attrs).map(([k, v]) => `data-${k}="${v}"`).join(' ')}>${label}</button>`; }
  function refreshPanel() {
    if (!sheet) return;
    root.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    sheet.hidden = !tab;
    if (!tab) { resize(); return; }
    let h = '';
    if (tab === 'set') {
      h += `<h3>Build the set</h3><p class="tip">Tap a piece to pick it up and drag it to its spot. Turn, Size and Lift change what the drag does. Drag empty ground to circle the set; pinch to get closer.</p>`;
      h += `<div class="row">${KINDS.map((k) => btn('+ ' + k.label, { add: k.id }, 'blue')).join('')}</div>`;
      if (selected) {
        h += `<h3>${escapeHtml(selected.name)}</h3><div class="row">${[['move', 'Move'], ['turn', 'Turn'], ['size', 'Size'], ['lift', 'Lift']].map(([id, l]) => btn(l, { tool: id }, tool === id ? 'on' : '')).join('')}</div>`;
        h += `<div class="row">${selected.type === 'person' ? btn('Pose: ' + selected.pose, { act: 'pose' }) : ''}${btn('Paint', { act: 'paint' })}${btn('Copy', { act: 'copy' })}${btn('Remove', { act: 'remove' }, 'orange')}</div>`;
      } else h += `<p class="note">Nothing picked up. Tap a piece on set.</p>`;
      h += `<h3>Light and weather</h3><div class="row">${PRESETS.map((p) => btn(p.label, { preset: p.id }, state.preset === p.id ? 'on' : '')).join('')}</div>`;
      h += `<div class="row">${btn('Strike the set (clear all)', { act: 'clear' })}${btn('Starter scene', { act: 'starter' })}</div>`;
    }
    if (tab === 'marks') {
      h += `<h3>Marks</h3><p class="tip">Park the playhead, put the piece where it belongs, then Set mark. On playback it hits that mark at that second, and travels in a straight line between marks.</p>`;
      if (selected) {
        h += `<p class="note"><b>${escapeHtml(selected.name)}</b>: ${selected.keys.length ? selected.keys.map((k) => k.t.toFixed(1) + ' s').join(', ') : 'no marks yet'}</p>`;
        h += `<div class="row">${btn('Set mark at ' + state.t.toFixed(1) + ' s', { act: 'mark' }, 'orange')}${btn('Remove this mark', { act: 'unmark' })}${btn('&larr; Mark', { act: 'prevk' })}${btn('Mark &rarr;', { act: 'nextk' })}${btn('Clear marks', { act: 'clearkeys' })}</div>`;
      } else h += `<p class="note">Pick a piece on set to see its marks.</p>`;
      h += `<h3>Scene length</h3><div class="row">${LENGTHS.map((l) => btn(l + ' s', { len: l }, state.duration === l ? 'on' : '')).join('')}</div>`;
    }
    if (tab === 'camera') {
      h += `<h3>Lens</h3><div class="row">${LENSES.map((l) => btn(l + ' mm', { lens: l }, cam.lens === l ? 'on' : '')).join('')}</div>`;
      h += `<h3>Fly the camera</h3><p class="tip">In Camera view, drag the frame to aim and thumb the stick to dolly and truck. Phone as camera turns this phone into the viewfinder: tilt to aim.</p>`;
      h += `<div class="row">${btn(phone.on ? 'Phone camera: on' : 'Phone as camera', { act: 'phone' }, phone.on ? 'on' : 'blue')}${btn('Put camera at my view', { act: 'camhere' })}${inFrame ? `<a class="b" href="${location.href}" target="_top">Open full page</a>` : ''}</div>`;
      h += `<h3>Takes</h3><p class="note">${cam.path.length ? `Take on file: ${cam.path[cam.path.length - 1].t.toFixed(1)} s, ${cam.path.length} samples. The camera follows it until you clear it.` : 'No take yet. Record rolls the scene from 0 s and captures every camera move.'}</p>`;
      h += `<div class="row">${state.rec || state.countdown ? btn('Cut', { act: 'stop' }, 'rec') : btn('&#9679; Record take', { act: 'record' }, 'rec')}${btn('Replay take', { act: 'replay' }, 'green')}${btn('Clear path', { act: 'clearpath' })}</div>`;
    }
    if (tab === 'export') {
      h += `<h3>Wrap the shot plan</h3><p class="tip">The shot plan is one JSON file: set, objects, marks, lens and the recorded camera path. The storyboard is six frames through the camera on one PNG.</p>`;
      h += `<div class="row">${btn('Download shot plan (JSON)', { act: 'json' }, 'blue')}${btn('Download storyboard (PNG)', { act: 'png' }, 'blue')}<label class="b" for="imp">Open a shot plan</label><input id="imp" type="file" accept="application/json,.json" hidden /></div>`;
      const saved = savedList();
      h += `<h3>Scene name</h3><div class="row"><input type="text" id="name-in" maxlength="60" value="${escapeHtml(state.name)}" aria-label="Scene name" />${btn('Save on this device', { act: 'save' }, 'green')}</div>`;
      const names = Object.keys(saved);
      if (names.length) h += `<div class="saved">${names.map((n) => `<div class="it"><span>${escapeHtml(n)}</span>${btn('Load', { load: encodeURIComponent(n) })}${btn('Delete', { del: encodeURIComponent(n) })}</div>`).join('')}</div>`;
      h += `<div class="row">${btn('New scene', { act: 'new' })}</div>`;
    }
    sheet.innerHTML = h;
    const imp = sheet.querySelector('#imp');
    if (imp) imp.addEventListener('change', async () => { const f = imp.files[0]; if (!f) return; try { fromJSON(await f.text()); say(`Opened "${state.name}".`); } catch (err) { say(err.message || 'That file would not open.', 5000); } imp.value = ''; });
    resize();
  }
  function escapeHtml(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  sheet.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.add) addItem(d.add);
    if (d.tool) { tool = d.tool; say({ move: 'Drag to slide it across the ground.', turn: 'Drag left or right to turn it.', size: 'Drag up to grow it, down to shrink it.', lift: 'Drag up or down to lift it.' }[tool]); }
    if (d.preset) applyPreset(d.preset);
    if (d.lens) setLens(+d.lens);
    if (d.len) { state.duration = +d.len; scrub.max = String(state.duration); setTime(Math.min(state.t, state.duration)); drawTicks(); dirty(); }
    if (d.load) { const s = savedList()[decodeURIComponent(d.load)]; if (s) { fromJSON(s); say(`Loaded "${state.name}".`); } }
    if (d.del) { const all = savedList(); delete all[decodeURIComponent(d.del)]; localStorage.setItem(SAVED, JSON.stringify(all)); }
    const a = d.act;
    if (a === 'pose' && selected) { selected.pose = POSES[(POSES.indexOf(selected.pose) + 1) % POSES.length]; applyPose(selected); selBox.setFromObject(selected.node); dirty(); }
    if (a === 'paint' && selected) setPaint(selected, PAINTS[(PAINTS.indexOf(selected.color) + 1) % PAINTS.length]);
    if (a === 'copy' && selected) { const s = selected; addItem(s.type, { color: s.color, pose: s.pose, pos: [r4(s.cur.pos[0] + 1.5), s.cur.pos[1], r4(s.cur.pos[2] + 1.5)], rot: s.cur.rot, scale: s.cur.scale }); }
    if (a === 'remove' && selected) removeItem(selected);
    if (a === 'clear') { for (const it of items.slice()) removeItem(it); say('Set struck. Bare street, ready for the next build.'); }
    if (a === 'starter') starter();
    if (a === 'mark' && selected) setMark(selected, state.t);
    if (a === 'unmark' && selected) say(deleteMark(selected, state.t) ? 'Mark removed.' : 'No mark at this second. Use the arrows to land on one.');
    if ((a === 'prevk' || a === 'nextk') && selected && selected.keys.length) { const ks = selected.keys.map((k) => k.t); const t = a === 'nextk' ? ks.find((k) => k > state.t + 0.01) : ks.reverse().find((k) => k < state.t - 0.01); if (t !== undefined) { play(false); setTime(t); } }
    if (a === 'clearkeys' && selected) { selected.keys = []; selected.pos = selected.cur.pos.slice(); selected.rot = selected.cur.rot.slice(); selected.scale = selected.cur.scale.slice(); drawTicks(); dirty(); }
    if (a === 'phone') phoneToggle();
    if (a === 'camhere') { if (cam.path.length) { say('A take is on file. Clear path first to re-place the camera.'); } else { cam.pos = r4a(dirCam.position.toArray()); const q = dirCam.quaternion; cam.q = r4a([q.x, q.y, q.z, q.w]); ypFromQ(q); camFromYP(); dirty(); say('Camera moved to your view.'); } }
    if (a === 'record') recordStart();
    if (a === 'stop') { if (state.countdown) { state.countdown = 0; say('Countdown stopped.'); } recordStop(); }
    if (a === 'replay') replay();
    if (a === 'clearpath') clearPath();
    if (a === 'save') saveAs(sheet.querySelector('#name-in').value);
    if (a === 'json') { download(`${slug()}-shot-plan.json`, new Blob([exportString()], { type: 'application/json' })); say('Shot plan downloaded.'); }
    if (a === 'png') { const c = storyboardCanvas(); c.toBlob((bl) => { if (bl) { download(`${slug()}-storyboard.png`, bl); say('Storyboard downloaded.'); } }, 'image/png'); }
    if (a === 'new') { fromJSON({ format: FORMAT, name: 'Untitled scene', timeline: { duration: 8 }, objects: [], camera: { lensMM: 35 } }); starter(); }
    if (!['save'].includes(a)) refreshPanel();
  });
  function starter() {
    addItem('car', { silent: true, pos: [-8, 0, 2.2], color: 'royal' });
    addItem('person', { silent: true, pos: [2, 0, 6.2], rot: [0, 0, 0], pose: 'walk', color: 'orange' });
    addItem('box', { silent: true, pos: [6, 0, -7], color: 'saffron', scale: [0.6, 0.6, 0.6] });
    cam.pos = [0, 1.6, 14]; camYP.yaw = 0; camYP.pitch = -3; camFromYP();
    setTime(0); dirty(); refreshPanel();
  }

  // ------------------------------------------------------------------ the frame loop
  const clock = new THREE.Clock();
  let frame = 0;
  function render() {
    const W = canvas.width / renderer.getPixelRatio(), H = canvas.height / renderer.getPixelRatio();
    renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H); renderer.setClearColor(C.navy); renderer.clear();
    if (view === 'director') {
      rig.visible = helper.visible = true;
      renderer.render(scene, dirCam);
      const m = lay.mon; shotCam.aspect = ASPECT; shotCam.updateProjectionMatrix();
      const y = H - m.y - m.h;
      renderer.setScissorTest(true); renderer.setScissor(m.x - 2, y - 2, m.w + 4, m.h + 4); renderer.setViewport(m.x - 2, y - 2, m.w + 4, m.h + 4); renderer.setClearColor(C.saffron); renderer.clear();
      renderer.setScissor(m.x, y, m.w, m.h); renderer.setViewport(m.x, y, m.w, m.h); renderer.clear(); renderer.render(scene, shotCam);
      renderer.setScissorTest(false);
    } else {
      const f = lay.frame; shotCam.aspect = ASPECT; shotCam.updateProjectionMatrix();
      renderer.setScissorTest(true); renderer.setScissor(f.x, H - f.y - f.h, f.w, f.h); renderer.setViewport(f.x, H - f.y - f.h, f.w, f.h);
      renderer.render(scene, shotCam); renderer.setScissorTest(false);
    }
  }
  function loop() {
    const dt = Math.min(clock.getDelta(), 0.1);
    flyCamera(dt);
    if (state.playing) {
      let t = state.t + dt;
      if (t >= state.duration) { t = state.duration; setTime(t); if (state.rec) sample(); if (state.rec) recordStop(); else play(false); }
      else { setTime(t); if (state.rec) sample(); }
    } else applyCamPose(cam.pos, cam.q);
    if (state.playing) applyCamPose(cam.pos, cam.q);
    if (state.rec) playBtn.innerHTML = '&#9632;';
    updateRain(performance.now() / 1000);
    if (view === 'director') controls.orbit.update();
    render();
    frame++;
    requestAnimationFrame(loop);
  }

  // ------------------------------------------------------------------ boot
  setLens(35);
  let restored = false;
  try { const s = localStorage.getItem(AUTOSAVE); if (s) { fromJSON(s); restored = true; } } catch (e) { console.warn('autosave unreadable', e); }
  if (!restored) { applyPreset('day'); starter(); }
  if ((root.clientWidth || innerWidth) < (root.clientHeight || innerHeight)) { dirCam.position.set(20, 19, 34); controls.orbit.update(); }
  setView('director'); resize(); setTime(0);
  say(restored ? `Welcome back. "${state.name}" is where you left it.` : 'Stage 1 is lit. Tap Set to build, Marks to block action, Camera to shoot.', 4500);
  requestAnimationFrame(loop);

  // test and automation hooks
  const api = { THREE, state, cam, items, phone, get view() { return view; }, get selected() { return selected; }, get frame() { return frame; },
    addItem, select, setMark, deleteMark, setTime, play, setView, setLens, applyPreset, recordStart, recordStop, replay, clearPath, pathAt, poseAt,
    toJSON, exportString, fromJSON, storyboardCanvas, saveAs, savedList, phoneToggle, stick, shotCam, dirCam, orbit: controls.orbit, setTool: (t) => { tool = t; refreshPanel(); },
    openTab: (t) => { tab = t; refreshPanel(); } };
  window.__stage = api;
  return api;
}
