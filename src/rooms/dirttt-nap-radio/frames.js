// Framed wall art and a crossfading wall-screen slideshow, with lazy texture loading per room.
// Needs only PlayCanvas plus the kit the host passes in (app, device, mat, std, addMesh, quadMesh, glow, omni,
// aabbMM, mergedBoxes, HIGH), so it lifts out with the studio. The HQ wing uses it too.
//
// art item: { id, title, kicker, credit, src, srcSm, w, h (pixel size of src, for the aspect) }
import * as pc from 'playcanvas';

export function createGallery(kit) {
  const { app, device, mat, std, addMesh, quadMesh, glow, omni, aabbMM, mergedBoxes, HIGH } = kit;
  const entries = [];   // { rooms, items, loaded, apply(tex, item) }
  const picks = [];
  const fades = [];
  let pending = 0, failed = 0;
  const cache = new Map();

  const darkMat = std({ diffuse: new pc.Color(0.03, 0.04, 0.08), gloss: 0.2 });
  const liner = std({ diffuse: new pc.Color(0.09, 0.07, 0.05), gloss: 0.35 });
  const lacquerBlack = std({ diffuse: new pc.Color(0.025, 0.03, 0.06), gloss: 0.8 });

  function loadTex(url, done) {
    if (cache.has(url)) { const c = cache.get(url); if (c.tex) done(c.tex); else c.wait.push(done); return; }
    const c = { tex: null, wait: [done] }; cache.set(url, c);
    pending++;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      pending--;
      const tex = new pc.Texture(device, {
        name: 'art', width: img.naturalWidth, height: img.naturalHeight, format: pc.PIXELFORMAT_SRGBA8,
        mipmaps: true, minFilter: pc.FILTER_LINEAR_MIPMAP_LINEAR, magFilter: pc.FILTER_LINEAR,
        addressU: pc.ADDRESS_CLAMP_TO_EDGE, addressV: pc.ADDRESS_CLAMP_TO_EDGE, anisotropy: HIGH ? 8 : 4
      });
      tex.setSource(img);
      c.tex = tex;
      for (const f of c.wait) f(tex);
      c.wait.length = 0;
    };
    img.onerror = () => { pending--; failed++; console.warn('art image did not load', url); };
    img.src = url;
  }
  const urlOf = (item) => (HIGH ? item.src : (item.srcSm || item.src));

  // picture material: lit like a painting, with a little self-light so it reads in the moody rooms
  function pictureMat(glowAmt) {
    const m = new pc.StandardMaterial();
    m.useMetalness = true; m.metalness = 0; m.gloss = 0.22;
    m.diffuse = new pc.Color(0.03, 0.04, 0.08);
    m.emissive = new pc.Color(0, 0, 0); m.emissiveIntensity = glowAmt;
    m.update();
    return m;
  }
  function setPicture(m, tex, glowAmt) {
    if (m._live) return; // a live (animated) texture already took over
    m.diffuse = new pc.Color(1, 1, 1); m.diffuseMap = tex;
    m.emissive = new pc.Color(1, 1, 1); m.emissiveMap = tex; m.emissiveIntensity = glowAmt;
    m.update();
  }

  // world-space pick box for something centred at pos on a wall facing direction yaw
  function wallBox(pos, yaw, w, h, depth = 0.3) {
    const a = yaw * Math.PI / 180, nx = Math.sin(a), nz = Math.cos(a);
    const cx = pos[0] + nx * depth / 2, cz = pos[2] + nz * depth / 2;
    const alongX = Math.abs(nz) > 0.5;
    const hx = alongX ? w / 2 : depth / 2 + 0.05, hz = alongX ? depth / 2 + 0.05 : w / 2;
    return aabbMM(cx - hx, pos[1] - h / 2, cz - hz, cx + hx, pos[1] + h / 2, cz + hz);
  }

  // frame bars around a w x h opening, in the root's local space (picture faces +z)
  function frameBoxes(w, h, bw, d, z = 0) {
    const W = w + bw * 2, Hh = h + bw * 2;
    return [
      { c: [0, h / 2 + bw / 2, z], s: [W, bw, d] }, { c: [0, -h / 2 - bw / 2, z], s: [W, bw, d] },
      { c: [-w / 2 - bw / 2, 0, z], s: [bw, h, d] }, { c: [w / 2 + bw / 2, 0, z], s: [bw, h, d] }
    ];
  }

  // style: 'gilded' (deco gold frame), 'lacquer' (black lacquer with a gold fillet), 'screen' (wall screen)
  function buildFrame(root, w, h, style) {
    if (style === 'screen') {
      addMesh(mergedBoxes(device, [{ c: [0, 0, 0.02], s: [w + 0.3, h + 0.3, 0.06] }]), lacquerBlack, { parent: root, name: 'screenBezel' });
      addMesh(mergedBoxes(device, frameBoxes(w + 0.26, h + 0.26, 0.04, 0.08, 0.03)), mat.saffron, { parent: root, name: 'screenTrim', cast: false });
      return 0.06;
    }
    const gold = style === 'gilded';
    const bw = gold ? Math.max(0.13, Math.min(w, h) * 0.07) : Math.max(0.11, Math.min(w, h) * 0.055);
    const outer = gold ? mat.saffron : lacquerBlack;
    addMesh(mergedBoxes(device, frameBoxes(w, h, bw, 0.1, 0.05)), outer, { parent: root, name: 'frame' });
    // stepped deco lip on the outside edge and a thin inner fillet
    addMesh(mergedBoxes(device, frameBoxes(w + bw * 2, h + bw * 2, 0.035, 0.06, 0.03)), gold ? mat.orange : mat.saffron, { parent: root, name: 'frameLip', cast: false });
    addMesh(mergedBoxes(device, frameBoxes(w, h, 0.03, 0.12, 0.06)), gold ? liner : mat.saffron, { parent: root, name: 'fillet', cast: false });
    if (gold) {
      const corners = [];
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) corners.push({ c: [sx * (w / 2 + bw / 2), sy * (h / 2 + bw / 2), 0.11], s: [bw * 0.62, bw * 0.62, 0.03] });
      addMesh(mergedBoxes(device, corners), mat.orange, { parent: root, name: 'frameCorners', cast: false });
    }
    // backing board
    addMesh(mergedBoxes(device, [{ c: [0, 0, 0.01], s: [w + 0.02, h + 0.02, 0.02] }]), darkMat, { parent: root, name: 'backing', cast: false });
    return bw;
  }

  // brass picture light above the frame plus a soft pool of light on the canvas
  function pictureLight(root, pos, yaw, w, h, bw, color, pool = true) {
    const y = h / 2 + bw + 0.12;
    addMesh(mergedBoxes(device, [
      { c: [0, y, 0.05], s: [0.05, 0.12, 0.05] },
      { c: [0, y + 0.04, 0.17], s: [0.04, 0.04, 0.26] },
      { c: [0, y + 0.02, 0.3], s: [Math.min(w * 0.55, 1.6), 0.07, 0.09] }
    ]), mat.saffron, { parent: root, name: 'pictureLight', cast: false });
    addMesh(mergedBoxes(device, [{ c: [0, y - 0.02, 0.3], s: [Math.min(w * 0.5, 1.5), 0.012, 0.05] }]), glow('#FFE2A8', 2.4), { parent: root, name: 'pictureLightGlow', cast: false });
    const a = yaw * Math.PI / 180;
    const lp = [pos[0] + Math.sin(a) * 0.75, pos[1] + h * 0.35, pos[2] + Math.cos(a) * 0.75];
    if (pool) omni(lp, color || '#FFE6BE', HIGH ? 0.55 : 0.45, Math.max(2.6, w * 1.2));
  }

  // hang one framed picture. pos is the wall face point (centre of the picture), yaw faces it into the room.
  // pitch tilts the picture (90 = facing straight down, for a ceiling); pickBox overrides the computed pick volume.
  function hang(item, { pos, yaw, w, style = 'gilded', rooms, glowAmt = 0.32, light = true, lightColor, pitch = 0, pickBox = null, pool = true }) {
    const h = w * item.h / item.w;
    const root = new pc.Entity('art-' + item.id); root.setPosition(...pos); root.setEulerAngles(pitch, yaw, 0); app.root.addChild(root);
    const bw = buildFrame(root, w, h, style);
    const m = pictureMat(glowAmt);
    addMesh(quadMesh(w, h), m, { parent: root, pos: [0, 0, 0.035], cast: false, name: 'picture' });
    if (light) pictureLight(root, pos, yaw, w, h, bw, lightColor, pool);
    entries.push({ rooms: new Set(rooms), loaded: false, load: () => loadTex(urlOf(item), (tex) => { setPicture(m, tex, 0); fades.push({ m, to: glowAmt, t: 0 }); }) });
    picks.push({ kind: 'art', obj: { art: () => item }, aabb: pickBox || wallBox(pos, yaw, w + bw * 2, h + bw * 2) });
    root.picture = m; // lets a host swap in a live (animated) texture later
    return root;
  }

  // a wall screen that crossfades through several pictures
  function slideshow(items, { pos, yaw, w, rooms, every = 7, fade = 1.4, glowAmt = 0.9 }) {
    const a0 = items[0];
    const h = w * a0.h / a0.w;
    const root = new pc.Entity('slideshow'); root.setPosition(...pos); root.setEulerAngles(0, yaw, 0); app.root.addChild(root);
    buildFrame(root, w, h, 'screen');
    const mk = () => {
      const m = new pc.StandardMaterial();
      m.diffuse = new pc.Color(0, 0, 0); m.useLighting = false;
      m.emissive = new pc.Color(0.02, 0.03, 0.08); m.emissiveIntensity = 1;
      m.update(); return m;
    };
    const base = mk(), top = mk();
    top.blendType = pc.BLEND_NORMAL; top.opacity = 0; top.depthWrite = false; top.update();
    addMesh(quadMesh(w, h), base, { parent: root, pos: [0, 0, 0.06], cast: false, name: 'slideBase' });
    addMesh(quadMesh(w, h), top, { parent: root, pos: [0, 0, 0.064], cast: false, name: 'slideTop' });
    const texs = new Array(items.length).fill(null);
    const show = (m, tex) => { m.emissive = new pc.Color(1, 1, 1); m.emissiveMap = tex; m.emissiveIntensity = glowAmt; m.update(); };
    const st = { i: 0, next: -1, t: 0, f: -1 };
    entries.push({
      rooms: new Set(rooms), loaded: false,
      load: () => items.forEach((it, k) => loadTex(urlOf(it), (tex) => { texs[k] = tex; if (k === st.i) show(base, tex); }))
    });
    fades.push({
      tick: (dt, active) => {
        if (!active || !texs[st.i]) return;
        if (st.f < 0) {
          st.t += dt;
          if (st.t < every) return;
          const n = (st.i + 1) % items.length;
          if (!texs[n]) return;
          st.next = n; st.f = 0; show(top, texs[n]); top.opacity = 0; top.update();
          return;
        }
        st.f += dt;
        const k = Math.min(1, st.f / fade);
        top.opacity = k * k * (3 - 2 * k); top.update();
        if (k >= 1) { st.i = st.next; show(base, texs[st.i]); top.opacity = 0; top.update(); st.f = -1; st.t = 0; }
      },
      rooms: new Set(rooms)
    });
    // a soft spill from the screen
    const a = yaw * Math.PI / 180;
    omni([pos[0] + Math.sin(a) * 1.2, pos[1], pos[2] + Math.cos(a) * 1.2], '#B9A2FF', HIGH ? 0.45 : 0.35, 4.5);
    picks.push({ kind: 'art', obj: { art: () => items[st.f >= 0 && st.f > fade / 2 ? st.next : st.i] }, aabb: wallBox(pos, yaw, w + 0.3, h + 0.3) });
    return root;
  }

  function update(t, dt, room) {
    for (const e of entries) if (!e.loaded && e.rooms.has(room)) { e.loaded = true; e.load(); }
    for (let i = fades.length - 1; i >= 0; i--) {
      const f = fades[i];
      if (f.tick) { f.tick(dt, f.rooms.has(room)); continue; }
      f.t = Math.min(1, f.t + dt / 0.8);
      const k = f.t * f.t * (3 - 2 * f.t);
      f.m.diffuse = new pc.Color(k, k, k); f.m.emissiveIntensity = f.to * k; f.m.update();
      if (f.t >= 1) fades.splice(i, 1);
    }
  }

  // run fn once, the first frame the visitor is in one of rooms (for other lazy textures)
  function whenNear(rooms, fn) { entries.push({ rooms: new Set(rooms), loaded: false, load: fn }); }
  function loadItem(item, done) { loadTex(urlOf(item), done); }

  return { hang, slideshow, update, picks, whenNear, loadItem, pending: () => pending, failed: () => failed, loadedCount: () => [...cache.values()].filter((c) => c.tex).length };
}
