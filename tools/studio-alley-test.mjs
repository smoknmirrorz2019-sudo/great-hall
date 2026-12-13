// Real to Reels Studio Alley test: the hall door opens the studio lot full screen (click, Rooms menu, ?room deep links),
// the lot shows Stage 1 open and the other stages marked under construction, and Stage 1 passes its three tests:
//   TST-01 a camera path recorded from (simulated) phone orientation events replays identically,
//   TST-02 a keyframed object hits its marks at the right times,
//   TST-03 the shot-plan JSON round-trips (download, open it back in, download again: identical),
// plus objects can be added and dragged, the storyboard PNG downloads, scenes save to localStorage and survive a reload.
//
// usage: node tools/studio-alley-test.mjs [hall,deeplink,lot,stage,phone] [outdir] [site]
//   site: a folder laid out like GitHub Pages' great-hall/ (default dist/, with jewelry-studio/ from the gh-pages clone)
process.env.PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = '1';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = await import('/tmp/pw/node_modules/playwright/index.mjs');
const [list = 'hall,deeplink,lot,stage,phone', outDir = 'shots-alley', site = 'dist'] = process.argv.slice(2);
const want = new Set(list.split(','));
const root = path.resolve(site), out = path.resolve(outDir);
const studioDir = fs.existsSync(path.join(root, 'jewelry-studio')) ? path.join(root, 'jewelry-studio') : (process.env.JEWELRY_STUDIO_DIR || '/workspace/work/gh-great-hall/jewelry-studio');
fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.mp4': 'video/mp4', '.glb': 'model/gltf-binary', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webm': 'video/webm' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (!p.startsWith('/great-hall/')) { res.writeHead(404); return res.end(); }
  p = p.slice('/great-hall'.length); if (p.endsWith('/')) p += 'index.html';
  let f = path.join(root, p);
  if (p.startsWith('/jewelry-studio/')) f = path.join(studioDir, p.slice('/jewelry-studio'.length));
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/great-hall/`;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const res = [];
const check = (ok, msg) => { res.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' };
async function newPage(opts = { viewport: { width: 1280, height: 800 } }) {
  const context = await b.newContext({ ...opts, acceptDownloads: true });
  await context.grantPermissions(['accelerometer', 'gyroscope', 'magnetometer']).catch(() => {});
  const page = await context.newPage(); page.setDefaultTimeout(180000);
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
  return { page, context, errors };
}
const shot = async (page, name) => { await page.screenshot({ path: path.join(out, name), timeout: 180000 }); console.log('shot', path.join(out, name)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ------------------------------------------------------------------ the hall door
if (want.has('hall')) {
  const { page, errors } = await newPage();
  await page.goto(base + '?shot&q=low', { timeout: 120000 });
  await page.waitForFunction(() => window.__hall && document.getElementById('loader').classList.contains('gone'), null, { timeout: 150000 });
  const c = await page.evaluate(() => { const h = window.__hall, o = h.PORTALS.find((p) => p.id === 'studio-alley'); return { door: !!o, x: o && o.root.getPosition().x, z: o && o.z, sign: !!(o && o.root.findByName('alleySign')), menu: [...document.querySelectorAll('#room-list .room')].map((x) => x.textContent), jewel: !!h.PORTALS.find((p) => p.id === 'jewelry') }; });
  check(c.door && c.x > 11.5 && c.z === 5.5, 'Studio Alley door on the east wall at z 5.5');
  check(c.sign, 'door carries the REAL TO REELS / STUDIO ALLEY marquee sign');
  check(c.menu.includes('Real to Reels Studio Alley'), 'Rooms menu lists Real to Reels Studio Alley');
  check(c.jewel, 'Jewelry Studio door still present');
  await page.evaluate(() => { const h = window.__hall; h.endIntro(false); h.state.blend = null; h.state.glide = null; h.ui.close(); h.ui.hush(); h.state.pos.set(-3.0, 1.75, 5.5); h.state.yaw = h.state.yawT = -90; h.state.pitch = h.state.pitchT = 13; });
  await sleep(2500);
  await shot(page, 'alley-hall-door-desktop.png');
  // click the door
  const s = await page.evaluate(() => { const h = window.__hall; const o = h.PORTALS.find((p) => p.id === 'studio-alley'); const v = o.root.getPosition().clone(); v.y = 2.6; v.x -= 0.2; const p = h.camera.camera.worldToScreen(v); return [p.x, p.y]; });
  await page.mouse.click(s[0], s[1]);
  await sleep(300); await page.evaluate(() => { const g = window.__hall.state.glide; if (g) g.dur = Math.min(g.dur, 0.4); });
  await page.waitForFunction(() => window.__hall.studio.isOpen(), null, { timeout: 90000 });
  check(await page.evaluate(() => window.__hall.studio.src() === 'studio-alley/' && window.__hall.app.autoRender === false), 'clicking the door opens studio-alley/ full screen and pauses the hall');
  await page.waitForFunction(() => { const f = window.__hall.studio.frame(); try { return f.contentDocument.readyState === 'complete' && /Real to Reels/.test(f.contentDocument.title) && !f.contentDocument.getElementById('lot').hidden; } catch { return false; } }, null, { timeout: 150000 });
  const lot = await page.evaluate(() => { const d = window.__hall.studio.frame().contentDocument; return { title: document.querySelector('.studio-title span:last-child').textContent, open: d.querySelectorAll('.stage.open').length, closed: d.querySelectorAll('.stage.closed').length, wip: [...d.querySelectorAll('.stage.closed .badge')].every((x) => /Under construction/.test(x.textContent)), closedLinks: d.querySelectorAll('.stage.closed a, a.stage.closed').length, hallLink: !d.getElementById('to-hall').hidden }; });
  check(lot.title === 'Real to Reels Studio Alley', 'overlay bar names the district (' + lot.title + ')');
  check(lot.open === 1 && lot.closed === 3 && lot.wip && lot.closedLinks === 0, 'lot map: Stage 1 open, three stages marked Under construction with no links');
  check(!lot.hallLink, 'inside the hall the lot hides its own Back to the Great Hall link (the overlay bar has it)');
  await sleep(800);
  await shot(page, 'alley-overlay-lot-desktop.png');
  await page.click('#studio-back');
  await page.waitForFunction(() => !window.__hall.studio.isOpen(), null, { timeout: 30000 });
  check(true, 'Back to the Hall closes the lot');
  // Rooms menu entry
  await page.evaluate(() => { document.getElementById('rooms-btn').click(); });
  await sleep(300);
  await page.evaluate(() => { [...document.querySelectorAll('#room-list .room')].find((x) => x.textContent === 'Real to Reels Studio Alley').click(); });
  await page.evaluate(() => { const g = window.__hall.state.glide; if (g) g.dur = Math.min(g.dur, 0.4); });
  await page.waitForFunction(() => window.__hall.studio.isOpen(), null, { timeout: 60000 });
  check(await page.evaluate(() => window.__hall.studio.src() === 'studio-alley/'), 'Rooms menu opens the lot');
  await page.click('#studio-back');
  // jewelry still opens with its own title
  await page.evaluate(() => window.__hall.openJewelry());
  await page.evaluate(() => { const g = window.__hall.state.glide; if (g) g.dur = Math.min(g.dur, 0.4); });
  await page.waitForFunction(() => window.__hall.studio.isOpen(), null, { timeout: 60000 });
  check(await page.evaluate(() => window.__hall.studio.src() === 'jewelry-studio/' && document.querySelector('.studio-title span:last-child').textContent === 'Jewelry Studio'), 'Jewelry Studio still opens with its own title');
  await page.click('#studio-back');
  check(errors.length === 0, 'hall: no console errors' + (errors.length ? ' (' + errors.slice(0, 3).join(' | ') + ')' : ''));
  await page.context().close();
}

// ------------------------------------------------------------------ deep links
if (want.has('deeplink')) {
  for (const [q, src] of [['?room=studio-alley&q=low', 'studio-alley/'], ['?room=studio-alley&stage=1&q=low', 'studio-alley/?stage=1']]) {
    const { page } = await newPage();
    await page.goto(base + q, { timeout: 120000 });
    await page.waitForFunction(() => window.__hall && window.__hall.studio && window.__hall.studio.isOpen(), null, { timeout: 150000 });
    check(await page.evaluate((src) => window.__hall.studio.src() === src, src), `${q} opens ${src} at once`);
    if (src.includes('stage')) {
      await page.waitForFunction(() => { try { const w = window.__hall.studio.frame().contentWindow; return w.__stage && w.__stage.frame > 3; } catch { return false; } }, null, { timeout: 150000 });
      check(true, 'deep link: Stage 1 runs inside the overlay');
      await sleep(1000);
      await shot(page, 'alley-deeplink-stage-desktop.png');
    }
    await page.context().close();
  }
}

// ------------------------------------------------------------------ the lot (standalone)
if (want.has('lot')) {
  for (const [tag, opts] of [['desktop', { viewport: { width: 1280, height: 900 } }], ['phone', PHONE]]) {
    const { page, errors } = await newPage(opts);
    await page.goto(base + 'studio-alley/', { timeout: 60000 });
    await page.waitForSelector('#lot:not([hidden])');
    check(await page.evaluate(() => !document.getElementById('to-hall').hidden), `lot (${tag}) opened on its own shows Back to the Great Hall`);
    await sleep(500);
    await page.screenshot({ path: path.join(out, `alley-lot-${tag}.png`), fullPage: true }); console.log('shot', `alley-lot-${tag}.png`);
    await page.click('#stage-1');
    await page.waitForFunction(() => window.__stage && window.__stage.frame > 3, null, { timeout: 120000 });
    check(/\?stage=1$/.test(page.url()), `lot (${tag}): Stage 1 door opens ?stage=1`);
    check(errors.length === 0, `lot (${tag}): no console errors` + (errors.length ? ' (' + errors.slice(0, 3).join(' | ') + ')' : ''));
    await page.context().close();
  }
}

// ------------------------------------------------------------------ Stage 1
async function stageTests(tag, opts) {
  const { page, context, errors } = await newPage(opts);
  await page.goto(base + 'studio-alley/?stage=1', { timeout: 60000 });
  await page.evaluate(() => { localStorage.clear(); });
  await page.reload();
  await page.waitForFunction(() => window.__stage && window.__stage.frame > 3, null, { timeout: 120000 });
  const S = (fn, arg) => page.evaluate(fn, arg);
  check(await S(() => window.__stage.items.length === 3), `${tag}: starter scene has a car, a person and a box`);
  await sleep(600);
  await shot(page, `alley-stage-director-${tag}.png`);

  // add objects through the Set panel buttons
  await page.click('[data-tab="set"]');
  for (const k of ['box', 'cylinder', 'wall', 'ramp', 'person', 'car', 'van', 'bus']) await page.click(`[data-add="${k}"]`);
  const kinds = await S(() => window.__stage.items.map((i) => i.type));
  check(['box', 'cylinder', 'wall', 'ramp', 'person', 'car', 'van', 'bus'].every((k) => kinds.includes(k)) && kinds.length === 11, `${tag}: Set panel adds every kind (${kinds.length} pieces)`);
  await sleep(400);
  await shot(page, `alley-stage-set-panel-${tag}.png`);
  // presets
  for (const p of ['golden', 'neon', 'fog', 'rain', 'day']) { await page.click(`[data-preset="${p}"]`); }
  check(await S(() => window.__stage.state.preset === 'day'), `${tag}: light and weather presets switch`);
  if (tag === 'desktop') {
    await page.click(`[data-preset="neon"]`); await sleep(700); await shot(page, `alley-stage-neon-${tag}.png`);
    await page.click(`[data-preset="rain"]`); await sleep(700); await shot(page, `alley-stage-rain-${tag}.png`);
    await page.click(`[data-preset="day"]`);
  }
  await page.click('[data-tab="set"]'); // close the sheet

  // drag the first car on the ground (mouse on desktop, a finger on the phone)
  await S(() => { const s = window.__stage, c = s.items.find((i) => i.type === 'car').node.position; s.setView('director'); s.orbit.target.set(c.x, 0.5, c.z); s.dirCam.position.set(c.x, 18, c.z + 16); s.orbit.enableDamping = false; s.orbit.update(); s.dirCam.updateMatrixWorld(); });
  await sleep(400);
  const car = await S(() => { const s = window.__stage, it = s.items.find((i) => i.type === 'car'); s.select(null); s.orbit.update(); s.dirCam.updateMatrixWorld(); const v = it.node.position.clone(); v.y = 1.0; v.project(s.dirCam); const r = document.querySelector('.st-canvas').getBoundingClientRect(); return { id: it.id, x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height, before: Object.fromEntries(s.items.map((i) => [i.id, i.pos.slice()])) }; });
  if (tag === 'desktop') {
    await page.mouse.move(car.x, car.y); await page.mouse.down(); for (let i = 1; i <= 10; i++) await page.mouse.move(car.x + i * 12, car.y + i * 3); await page.mouse.up();
  } else {
    const cdp = await context.newCDPSession(page);
    const tp = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    await tp('touchStart', car.x, car.y); for (let i = 1; i <= 10; i++) await tp('touchMove', car.x + i * 10, car.y + i * 3); await tp('touchEnd');
  }
  await sleep(300);
  const after = await S(() => { const s = window.__stage.selected; return s ? { id: s.id, name: s.name, pos: s.pos.slice() } : null; });
  const was = after && car.before[after.id];
  check(after && was && Math.hypot(after.pos[0] - was[0], after.pos[2] - was[2]) > 1, `${tag}: dragging a piece picks it up and moves it on the ground (${after && after.name}: ${was} -> ${after && after.pos})`);

  // TST-02: marks
  const t2 = await S(() => {
    const s = window.__stage, it = s.items.find((i) => i.type === 'bus'); s.select(it); s.play(false);
    const marks = [[0, [-20, 0, -2.5], 0], [3, [0, 0, -2.5], 0], [6, [12, 0, 2.5], 90]];
    for (const [t, pos, yaw] of marks) { s.setTime(t); it.node.position.set(...pos); it.cur.pos = pos.slice(); it.cur.rot = [0, yaw, 0]; s.setMark(it, t); }
    s.setTime(1.5); const mid = it.node.position.toArray();
    s.setTime(4.5); const mid2 = [it.node.position.toArray(), it.node.rotation.y * 180 / Math.PI];
    return { keys: it.keys.length, mid, mid2, id: it.id };
  });
  check(t2.keys === 3, 'TST-02 setup: three marks on the bus (0 s, 3 s, 6 s)');
  check(Math.abs(t2.mid[0] + 10) < 1e-6 && Math.abs(t2.mid2[0][0] - 6) < 1e-6 && Math.abs(t2.mid2[1] - 45) < 1e-6, `TST-02: between marks the bus travels straight (1.5 s x=${t2.mid[0]}, 4.5 s x=${t2.mid2[0][0]} yaw=${t2.mid2[1].toFixed(2)})`);
  // play through and log every frame
  await S((id) => { const s = window.__stage; s.setTime(0); window.__log = []; const it = s.items.find((i) => i.id === id);
    const tick = () => { window.__log.push([s.state.t, ...it.node.position.toArray(), s.state.playing]); if (s.state.playing || window.__log.length < 3) requestAnimationFrame(tick); };
    s.play(true); requestAnimationFrame(tick); }, t2.id);
  await page.waitForFunction(() => window.__log && window.__log.length > 2 && !window.__stage.state.playing, null, { timeout: 120000 });
  const pl = await S((id) => { const s = window.__stage, it = s.items.find((i) => i.id === id); let worst = 0; for (const [t, x, y, z] of window.__log) { const p = s.poseAt(it, t).pos; worst = Math.max(worst, Math.abs(p[0] - x), Math.abs(p[2] - z)); }
    const hits = [0, 3, 6].map((t) => { s.setTime(t); return it.node.position.toArray(); }); return { n: window.__log.length, worst, hits, end: window.__log[window.__log.length - 1] }; }, t2.id);
  check(pl.worst < 1e-6, `TST-02: during playback (${pl.n} frames) every frame sits on the marked path (worst error ${pl.worst})`);
  check(Math.abs(pl.hits[0][0] + 20) < 1e-9 && Math.abs(pl.hits[1][0]) < 1e-9 && Math.abs(pl.hits[2][0] - 12) < 1e-9 && Math.abs(pl.hits[2][2] - 2.5) < 1e-9, 'TST-02: at 0 s, 3 s and 6 s the bus is exactly on its marks');
  check(Math.abs(pl.end[0] - 8) < 1e-6 && Math.abs(pl.end[1] - 12) < 1e-6, 'TST-02: playback ends at 8 s holding the last mark');

  // TST-01: phone camera path from simulated orientation events
  await page.click('[data-tab="camera"]');
  await page.click('[data-lens="50"]');
  await page.click('[data-act="phone"]');
  await page.waitForFunction(() => window.__stage.phone.on && window.__stage.view === 'camera', null, { timeout: 10000 });
  await page.click('[data-tab="marks"]'); await page.click('[data-len="4"]'); await page.click('[data-tab="camera"]');
  // the phone: a pan to the left and a slow tilt, sent like a real sensor (about 60 events a second)
  await S(() => { let k = 0; window.__orient = setInterval(() => { k++; window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: (360 + 28 * Math.sin(k / 70)) % 360, beta: 88 + 3 * Math.sin(k / 45), gamma: Math.sin(k / 30) * 2, absolute: false })); }, 16); });
  await sleep(300);
  await page.click('[data-act="record"]');
  await page.waitForFunction(() => !!window.__stage.state.rec, null, { timeout: 10000 });
  check(true, 'TST-01 setup: Record take counts 3, 2, 1 then rolls');
  await S(() => { window.__stage.stick.x = 0.6; window.__stage.stick.y = -0.4; });
  await sleep(1200);
  await shot(page, `alley-stage-recording-${tag}.png`);
  await page.waitForFunction(() => !window.__stage.state.rec && window.__stage.cam.path.length > 5, null, { timeout: 120000 });
  await S(() => { window.__stage.stick.x = 0; window.__stage.stick.y = 0; });
  const rec = await S(() => { const s = window.__stage, P = s.cam.path; const T = s.THREE; const yaw = (q) => { const f = new T.Vector3(0, 0, -1).applyQuaternion(new T.Quaternion(...q)); return Math.atan2(-f.x, -f.z) * 180 / Math.PI; };
    return { n: P.length, t0: P[0].t, t1: P[P.length - 1].t, moved: Math.hypot(P[P.length - 1].p[0] - P[0].p[0], P[P.length - 1].p[2] - P[0].p[2]), yawSpan: Math.abs(yaw(P[P.length - 1].q) - yaw(P[0].q)), lens: s.cam.lens, path: JSON.parse(JSON.stringify(P)) }; });
  check(rec.n > 10 && rec.t0 === 0 && Math.abs(rec.t1 - 4) < 1e-6, `TST-01: the take recorded ${rec.n} samples from 0 s to ${rec.t1} s`);
  check(rec.yawSpan > 3 && rec.moved > 1, `TST-01: the path follows the phone (yaw swung ${rec.yawSpan.toFixed(1)} deg) and the stick (moved ${rec.moved.toFixed(2)} m)`);
  // replay while the "phone" keeps moving differently and the stick is pushed: the camera must ignore both
  await S(() => { window.__stage.openTab('camera'); window.__stage.stick.x = -1; window.__stage.stick.y = 1; });
  await S(() => { const s = window.__stage; window.__rlog = []; const tick = () => { const c = s.shotCam; window.__rlog.push([s.state.t, ...c.position.toArray(), ...c.quaternion.toArray()]); if (s.state.playing || window.__rlog.length < 3) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  await page.click('[data-act="replay"]');
  await page.waitForFunction(() => window.__rlog && window.__rlog.length > 5 && !window.__stage.state.playing, null, { timeout: 120000 });
  await S(() => { clearInterval(window.__orient); window.__stage.stick.x = 0; window.__stage.stick.y = 0; });
  const rp = await S(() => { const s = window.__stage; let worst = 0, n = 0;
    for (const [t, x, y, z, qx, qy, qz, qw] of window.__rlog) { if (t <= 0) continue; const e = s.pathAt(t); n++; worst = Math.max(worst, Math.abs(e.p[0] - x), Math.abs(e.p[1] - y), Math.abs(e.p[2] - z), Math.min(Math.abs(e.q[0] - qx) + Math.abs(e.q[1] - qy) + Math.abs(e.q[2] - qz) + Math.abs(e.q[3] - qw), Math.abs(e.q[0] + qx) + Math.abs(e.q[1] + qy) + Math.abs(e.q[2] + qz) + Math.abs(e.q[3] + qw))); }
    let exact = 0; for (const smp of s.cam.path) { s.setTime(smp.t); const c = s.shotCam; exact = Math.max(exact, ...smp.p.map((v, j) => Math.abs(v - c.position.getComponent(j))), ...smp.q.map((v, j) => Math.abs(v - c.quaternion.toArray()[j]))); }
    return { n, worst, exact, same: JSON.stringify(s.cam.path) }; });
  check(rp.n > 5 && rp.worst < 1e-5, `TST-01: replay (${rp.n} frames) follows the recorded path while the phone and stick keep moving (worst error ${rp.worst.toExponential(1)})`);
  check(rp.exact < 1e-6, `TST-01: at every recorded sample time the replayed camera is identical (worst ${rp.exact})`);
  check(rp.same === JSON.stringify(rec.path), 'TST-01: replay leaves the recorded take untouched');
  await sleep(500);
  await shot(page, `alley-stage-camera-${tag}.png`);
  await S(() => window.__stage.openTab('camera'));
  await page.click('[data-act="phone"]'); // park the phone camera
  await S(() => window.__stage.openTab(null));

  // TST-03: download the shot plan, open it back in, download again
  await page.click('[data-tab="export"]');
  await page.fill('#name-in', 'Alley chase test');
  await page.click('[data-act="save"]');
  const dl1p = page.waitForEvent('download'); await page.click('[data-act="json"]'); const dl1 = await dl1p;
  const f1 = path.join(out, `alley-shot-plan-${tag}.json`); await dl1.saveAs(f1);
  const j1 = JSON.parse(fs.readFileSync(f1, 'utf8'));
  check(j1.format === 'real-to-reels-shot-plan' && j1.objects.length === 11 && j1.camera.lensMM === 50 && j1.camera.path.samples.length === rec.n && j1.storyboard.frames.length === 6, `TST-03: shot plan downloads (${dl1.suggestedFilename()}: 11 objects, 50 mm, ${j1.camera.path.samples.length} path samples)`);
  // wipe the scene, then open the file through the real file picker
  await S(() => window.__stage.fromJSON({ format: 'real-to-reels-shot-plan', name: 'Blank', timeline: { duration: 8 }, objects: [], camera: { lensMM: 35 } }));
  check(await S(() => window.__stage.items.length === 0 && window.__stage.cam.path.length === 0), 'TST-03 setup: scene wiped before import');
  await page.click('[data-tab="export"]'); await page.click('[data-tab="export"]');
  await page.setInputFiles('#imp', f1);
  await page.waitForFunction(() => window.__stage.items.length === 11, null, { timeout: 20000 });
  const dl2p = page.waitForEvent('download'); await page.click('[data-act="json"]'); const dl2 = await dl2p;
  const f2 = path.join(out, `alley-shot-plan-${tag}-reimport.json`); await dl2.saveAs(f2);
  const j2 = JSON.parse(fs.readFileSync(f2, 'utf8'));
  delete j1.savedAt; delete j2.savedAt;
  check(JSON.stringify(j1) === JSON.stringify(j2), 'TST-03: open the shot plan back in and download again: identical file (apart from the save time)');
  const camOk = await S((p) => { const s = window.__stage; s.setTime(2); const e = s.pathAt(2); return Math.abs(s.shotCam.position.x - e.p[0]) < 1e-9 && s.cam.lens === 50 && JSON.stringify(s.cam.path) === JSON.stringify(p); }, rec.path);
  check(camOk, 'TST-03: after import the camera path, lens and pose at 2 s are intact');

  // storyboard PNG
  const dl3p = page.waitForEvent('download'); await page.click('[data-act="png"]'); const dl3 = await dl3p;
  const f3 = path.join(out, `alley-storyboard-${tag}.png`); await dl3.saveAs(f3);
  const png = fs.readFileSync(f3);
  const w = png.readUInt32BE(16), h = png.readUInt32BE(20);
  check(png.slice(1, 4).toString() === 'PNG' && w === 1352 && h > 1300, `storyboard PNG downloads (${dl3.suggestedFilename()}, ${w}x${h})`);

  // localStorage: saved scene list and autosave survive a reload
  await sleep(900);
  await page.reload();
  await page.waitForFunction(() => window.__stage && window.__stage.frame > 3, null, { timeout: 120000 });
  const ls = await S(() => ({ saved: Object.keys(window.__stage.savedList()), n: window.__stage.items.length, path: window.__stage.cam.path.length, name: window.__stage.state.name }));
  check(ls.saved.includes('Alley chase test') && ls.n === 11 && ls.path === rec.n, `localStorage: after a reload the saved scene is listed and the autosave restored ${ls.n} pieces and the take ("${ls.name}")`);
  await page.click('[data-tab="export"]');
  await sleep(400);
  await shot(page, `alley-stage-export-${tag}.png`);
  check(errors.length === 0, `${tag}: no console errors` + (errors.length ? ' (' + errors.slice(0, 3).join(' | ') + ')' : ''));
  await context.close();
}
if (want.has('stage')) await stageTests('desktop', { viewport: { width: 1280, height: 800 } });
if (want.has('phone')) await stageTests('phone', PHONE);

await b.close(); server.close();
const fails = res.filter((x) => !x).length;
console.log(`\n${res.length - fails}/${res.length} passed`);
process.exit(fails ? 1 : 0);
