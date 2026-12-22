// Tech Complex + Hangar test: hall loads no fleet, the lobby loads no fleet, the hangar loads all 57 vehicles,
// views, rooms menu / route / tour / deep link, and a real click on a vehicle shows its name label.
// On low (phones) the fleet streams in by proximity: the flight line and hovercraft at the entrance, the rest as the
// visitor walks down the aisle; high (desktop) still pulls all 57 at the entrance.
// usage: node tools/hangar-shots.mjs <q> <W> <H> [halldoor,lobby,entrance,wide,flyers,depot,motorpool,back,checks,click,deeplink] [outdir]
process.env.PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = '1';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = await import('/tmp/pw/node_modules/playwright/index.mjs');
const [q = 'high', W = '1280', H = '720', list = 'entrance,wide,checks,click', outDir = 'shots'] = process.argv.slice(2);
const want = new Set(list.split(','));
const root = path.resolve('dist'), out = path.resolve(outDir);
fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.mp4': 'video/mp4', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (!p.startsWith('/ipfs/hash/')) { res.writeHead(404); return res.end(); }
  p = p.slice('/ipfs/hash'.length); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p); if (!fs.existsSync(f)) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await b.newPage({ viewport: { width: +W, height: +H } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
page.on('requestfailed', (r) => errors.push('[reqfail] ' + r.url()));
const reqs = [];
let glbBytes = 0;
page.on('request', (r) => { const u = r.url(); if (u.endsWith('.glb') || u.includes('meshopt')) reqs.push(u.split('/').pop()); });
page.on('response', async (r) => { if (r.url().endsWith('.glb')) { try { glbBytes += (await r.body()).length; } catch {} } });
const base = `http://127.0.0.1:${server.address().port}/ipfs/hash/`;
const first = list.split(',')[0];
await page.goto(first === 'deeplink' ? base + `?room=hangar&q=${q}` : base + `?shot&q=${q}`, { timeout: 100000 });
await page.waitForFunction(() => window.__hall && document.getElementById('loader').classList.contains('gone'), null, { timeout: 110000 });
const frames = async (n) => { const s = await page.evaluate(() => window.__hall.app.frame); await page.waitForFunction(({ s, n }) => window.__hall.app.frame >= s + n, { s, n }, { timeout: 100000, polling: 300 }); };
const view = async (pos, look, room) => page.evaluate(({ pos, look, room }) => {
  const h = window.__hall; h.endIntro(false); h.state.blend = null; h.state.glide = null; h.state.ignite = 3.6; h.ui.close(); h.ui.hush();
  h.state.pos.set(...pos);
  const dx = look[0] - pos[0], dy = look[1] - pos[1], dz = look[2] - pos[2], l = Math.hypot(dx, dy, dz);
  h.state.yaw = h.state.yawT = Math.atan2(-dx, -dz) * 180 / Math.PI; h.state.pitch = h.state.pitchT = Math.asin(dy / l) * 180 / Math.PI;
  if (room) { const m = h.MOODS[room]; h.mood.cur.splice(0, 4, ...m); h.mood.target = m; }
  const L = Math.hypot(look[0] - pos[0], look[2] - pos[2]) || 1;
  const kp = [pos[0] - (look[0] - pos[0]) / L * 2.5, pos[1] + 0.3, pos[2] - (look[2] - pos[2]) / L * 2.5];
  h.khephra.place(kp); if (room === 'hangar') h.khephra.hold(kp); else h.khephra.follow();
}, { pos, look, room });
const shot = async (name) => { await page.screenshot({ path: path.join(out, name), timeout: 180000 }); console.log('shot', path.join(outDir, name)); };
const res = [];
const check = (ok, msg) => { res.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const lowTier = q === 'low';
const fleetIdle = async () => {
  await page.waitForFunction(() => { const f = window.__hall.hangar.fleet; return f.started() && f.pending() === 0 && window.__hall.app.frame > 5; }, null, { timeout: 300000, polling: 500 });
  await frames(6);
};
const fleetDone = async () => {
  await page.waitForFunction(() => { const f = window.__hall.hangar.fleet; return f.started() && f.pending() === 0 && f.requested() === f.total && f.loaded() + f.failed() === f.total; }, null, { timeout: 300000, polling: 500 });
  await frames(6);
};
const fleetState = () => page.evaluate(() => { const f = window.__hall.hangar.fleet; return { total: f.total, requested: f.requested(), loaded: f.loaded(), failed: f.failed(), near: Number.isFinite(f.near()) ? f.near() : 'all' }; });
if (first !== 'deeplink') {
  await frames(4);
  check(reqs.length === 0, 'hall first load fetched no fleet GLB and no meshopt decoder (' + reqs.length + ')');
}
const views = [
  ['halldoor', [-2.5, 1.75, 5.5], [-14, 3.0, 5.5], 'hall'],
  ['lobby', [-14.2, 1.75, 5.5], [-30, 3.0, 5.5], 'tech'],
  ['entrance', [-33.6, 1.75, 5.5], [-80, 8.5, 5.5], 'hangar'],
  ['wide', [-34.5, 9.5, -22.0], [-90, 1.0, 12.0], 'hangar'],
  ['flyers', [-33.5, 4.2, -7.5], [-44, 2.6, 6.0], 'hangar'],
  ['hover', [-48.5, 2.4, 5.5], [-60, 1.2, -6.0], 'hangar'],
  ['depot', [-68.0, 3.0, 5.5], [-96, 1.6, 16.0], 'hangar'],
  ['motorpool', [-101.0, 2.4, 5.5], [-126, 0.6, 1.0], 'hangar'],
  ['back', [-137.5, 6.0, 5.5], [-60, 5.0, 5.5], 'hangar']
];
for (const [name, pos, look, room] of views) {
  if (!want.has(name)) continue;
  await view(pos, look, room); await frames(4);
  if (name === 'halldoor' || name === 'lobby') check(!reqs.some((u) => u.endsWith('.glb')), `${name}: still no fleet GLB requested (${reqs.filter((u) => u.endsWith('.glb')).length})`);
  if (room === 'hangar') { if (lowTier) await fleetIdle(); else await fleetDone(); }
  await shot(`70-hangar-${name}-${q}.png`);
}
if (want.has('checks') || want.has('click')) {
  await view([-33.6, 1.75, 5.5], [-80, 8.5, 5.5], 'hangar'); await frames(3);
  if (lowTier) {
    await fleetIdle();
    const f = await fleetState();
    const glbs = reqs.filter((u) => u.endsWith('.glb'));
    check(f.near === 50 && f.loaded === f.requested && f.loaded > 0 && f.loaded < f.total, 'low tier streams only the near vehicles at the entrance: ' + JSON.stringify(f));
    check(glbs.length === f.loaded, `entrance requested only ${glbs.length} GLB files (${f.loaded} of ${f.total})`);
    // walk down the aisle: each stop brings in the vehicles around it
    const stops = [[-48.5, 2.4, 5.5, [-60, 1.2, -6]], [-68, 3.0, 5.5, [-96, 1.6, 16]], [-101, 2.4, 5.5, [-126, 0.6, 1]]];
    let prev = f.loaded, grew = 0;
    for (const [px, py, pz, lk] of stops) { await view([px, py, pz], lk, 'hangar'); await frames(3); await fleetIdle(); const n = (await fleetState()).loaded; if (n > prev) grew++; prev = n; }
    await fleetDone();
    const g = await fleetState();
    check(g.loaded === 57 && g.failed === 0 && g.requested === 57, 'the whole fleet arrives as the visitor walks down the aisle: ' + JSON.stringify(g));
    check(grew === stops.length, `every stop along the aisle loaded more vehicles (${grew} of ${stops.length}), then all 57 at the motor pool`);
    const glbs2 = reqs.filter((u) => u.endsWith('.glb'));
    check(glbs2.length === 57, `57 GLB files requested once the walk is done (${glbs2.length})`);
  } else {
    await fleetDone();
    const f = await fleetState();
    check(f.total === 57 && f.loaded === 57 && f.failed === 0, 'fleet loaded inside the hangar: ' + JSON.stringify(f));
    const glbs = reqs.filter((u) => u.endsWith('.glb'));
    check(glbs.length === 57, `57 GLB files requested (${glbs.length}), ${(glbBytes / 1048576).toFixed(2)} MB`);
  }
}
if (want.has('checks')) {
  const r = await page.evaluate(() => {
    const h = window.__hall;
    const sizes = h.hangar.slots.map((s) => { const bb = new (s.root.constructor)(); void bb; let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
      for (const rc of s.root.findComponents('render')) for (const mi of rc.meshInstances) { const a = mi.aabb; const lo = a.getMin(), hi = a.getMax(); mn = [Math.min(mn[0], lo.x), Math.min(mn[1], lo.y), Math.min(mn[2], lo.z)]; mx = [Math.max(mx[0], hi.x), Math.max(mx[1], hi.y), Math.max(mx[2], hi.z)]; }
      const sx = mx[0] - mn[0], sz = mx[2] - mn[2];
      return { id: s.v.id, kind: s.v.kind, L: s.v.L, sx: +sx.toFixed(2), sz: +sz.toFixed(2), fx: s.v.fx, fz: s.v.fz, floor: +(mn[1] - (s.root.getPosition().y - s.baseY)).toFixed(2), baseY: +s.baseY.toFixed(2) }; });
    return { menu: [...document.querySelectorAll('#room-list .room')].map((b) => b.textContent), views: Object.keys(h.ROOM_VIEW), route: h.NAV.routeRooms('hall', 'hangar').map((x) => x.room), tour: h.TOUR, sizes };
  });
  check(r.menu.includes('Tech Complex') && r.menu.includes('The Hangar'), 'rooms menu lists Tech Complex and The Hangar');
  check(r.views.includes('tech') && r.views.includes('hangar'), 'ROOM_VIEW (deep link) has tech and hangar');
  check(r.route.join(',') === 'tech,hangar', 'route hall to hangar: ' + r.route.join(','));
  check(r.tour.includes('hangar'), 'Khephra tour includes the hangar (' + r.tour.length + ' stops)');
  // world AABB vs the planned footprint (fx along X, fz along Z) and the floor each kind should sit on
  const bad = r.sizes.filter((s) => s.kind !== 'flyer' && (Math.abs(s.sx - s.fx) / s.fx > 0.2 || Math.abs(s.sz - s.fz) / s.fz > 0.2));
  check(bad.length === 0, 'every vehicle matches its planned real-size footprint within 20% (non-flyers): ' + (bad.length ? JSON.stringify(bad) : 'ok'));
  const heavyX = r.sizes.filter((s) => s.kind === 'heavy' && Math.abs(s.sx - s.L) / s.L > 0.05);
  check(heavyX.length === 0, 'depot vehicles parked along the aisle at their real length: ' + (heavyX.length ? JSON.stringify(heavyX) : 'ok'));
  const sink = r.sizes.filter((s) => Math.abs(s.floor - s.baseY) > 0.25);
  check(sink.length === 0, 'every vehicle sits on its floor, cushion or stand: ' + (sink.length ? JSON.stringify(sink) : 'ok'));
  console.log('sizes', r.sizes.map((s) => `${s.id}:${s.sx}x${s.sz}/${s.fx}x${s.fz}`).join(' '));
}
if (want.has('click')) {
  await view([-33.6, 1.75, 5.5], [-44, 2.0, 14.8], 'hangar'); await frames(4); await fleetIdle();
  const pt = await page.evaluate(() => { const h = window.__hall; const s = h.hangar.slots.find((x) => x.v.id === 'b23'); const p = s.root.getPosition().clone(); p.y += 0.6; const sc = h.camera.camera.worldToScreen(p); return [sc.x, sc.y]; });
  await page.mouse.click(pt[0], pt[1]);
  await frames(6);
  const got = await page.evaluate(() => ({ label: window.__hall.hangar.fleet.label(), caption: document.getElementById('caption').textContent }));
  check(got.label === 'Evtol Quad' || got.label === 'eVTOL Quad', 'real click on the quad eVTOL shows its name: ' + JSON.stringify(got));
  await shot(`71-hangar-label-${q}.png`);
}
if (want.has('deeplink')) {
  await frames(4);
  const r = await page.evaluate(() => ({ room: window.__hall.room() }));
  check(r.room === 'hangar', '?room=hangar deep link lands in the hangar: ' + JSON.stringify(r));
  if (lowTier) {
    await fleetIdle();
    const start = await fleetState();
    check(start.loaded > 0 && start.loaded < 57, 'deep link on low tier starts with the near vehicles: ' + JSON.stringify(start));
    await view([-101, 2.4, 5.5], [-126, 0.6, 1], 'hangar'); await frames(3);
  }
  await fleetDone();
  const f = await fleetState();
  check(f.loaded === 57 && f.failed === 0 && f.requested === 57, 'deep link loads the fleet: ' + JSON.stringify(f));
}
console.log('fleet requests', reqs.length, 'glb MB', (glbBytes / 1048576).toFixed(2));
console.log('ERRORS:', errors.length ? errors.join('\n') : 'none');
console.log(res.every(Boolean) && !errors.length ? 'ALL PASS' : 'SOME FAILED');
await b.close(); server.close();
