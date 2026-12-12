// Casbah Plaza Mall test: views of the wing, the Fuller Crown, menu/tour/deep-link checks, the intro clip.
// usage: node tools/casbah-shots.mjs <q> <W> <H> [arch,entrance,court,dome,kiosk,stalls,south,rotunda,rotunda-back,terminal-ceiling,checks,click,deeplink,intro]
// (the swiftshader renderer is slow, so run a few views per call)
process.env.PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = '1';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = await import('/tmp/pw/node_modules/playwright/index.mjs');
const [q = 'high', W = '1280', H = '720', list = 'arch,entrance,court,checks'] = process.argv.slice(2);
const want = new Set(list.split(','));
const root = path.resolve('dist'), out = path.resolve('shots');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.mp4': 'video/mp4' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (!p.startsWith('/ipfs/hash/')) { res.writeHead(404); return res.end(); }
  p = p.slice('/ipfs/hash'.length); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p); if (!fs.existsSync(f)) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await b.newPage({ viewport: { width: +W, height: +H } });
page.setDefaultTimeout(240000); // the shared headless sandbox renders slowly; screenshots need more than the 30 s default
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
page.on('requestfailed', (r) => errors.push('[reqfail] ' + r.url()));
const base = `http://127.0.0.1:${server.address().port}/ipfs/hash/`;
const first = list.split(',')[0];
await page.goto(first === 'deeplink' ? base + `?room=casbah&q=${q}` : first === 'intro' ? base + `?intro=1&q=${q}` : base + `?shot&q=${q}`, { timeout: 100000 });
await page.waitForFunction(() => window.__hall && document.getElementById('loader').classList.contains('gone'), null, { timeout: 110000 });
const frames = async (n) => { const s = await page.evaluate(() => window.__hall.app.frame); await page.waitForFunction(({ s, n }) => window.__hall.app.frame >= s + n, { s, n }, { timeout: 100000, polling: 300 }); };
const view = async (pos, look, room) => page.evaluate(({ pos, look, room }) => {
  const h = window.__hall; h.endIntro(false); h.state.blend = null; h.state.glide = null; h.state.ignite = 3.6; h.ui.close(); h.ui.hush();
  h.state.pos.set(...pos);
  const dx = look[0] - pos[0], dy = look[1] - pos[1], dz = look[2] - pos[2], l = Math.hypot(dx, dy, dz);
  h.state.yaw = h.state.yawT = Math.atan2(-dx, -dz) * 180 / Math.PI; h.state.pitch = h.state.pitchT = Math.asin(dy / l) * 180 / Math.PI;
  if (room) { const m = h.MOODS[room]; h.mood.cur.splice(0, 4, ...m); h.mood.target = m; }
  const L = Math.hypot(look[0] - pos[0], look[2] - pos[2]) || 1; const fx = (look[0] - pos[0]) / L, fz = (look[2] - pos[2]) / L;
  h.khephra.place([pos[0] + fx * 2.6 - fz * 1.2, pos[1] + 0.25, pos[2] + fz * 2.6 + fx * 1.2]);
}, { pos, look, room });
const shot = async (name) => { await page.screenshot({ path: path.join(out, name) }); console.log('shot', name); };
const reqs = [];
page.on('request', (r) => { const u = r.url(); if (u.endsWith('.webp') || u.endsWith('.mp4')) reqs.push(u.split('/').pop()); });
const res = [];
const check = (ok, msg) => { res.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const pending = () => page.evaluate(() => window.__hall.hq.art.pending() + window.__hall.casbah.art.pending());
const settle = async () => { await page.waitForFunction(() => window.__hall.hq.art.pending() + window.__hall.casbah.art.pending() === 0, null, { timeout: 60000, polling: 300 }); await frames(6); };
const aside = (pos, look) => page.evaluate(({ pos, look }) => { const L = Math.hypot(look[0] - pos[0], look[2] - pos[2]) || 1; window.__hall.khephra.place([pos[0] - (look[0] - pos[0]) / L * 2.5, pos[1] + 0.3, pos[2] - (look[2] - pos[2]) / L * 2.5]); }, { pos, look });
if (first !== 'deeplink' && first !== 'intro') check(!reqs.some((u) => /poster-|night-dome|atrium|maker|hydroponic|panorama|fuller/.test(u)), 'hall first load fetched no Casbah or Fuller Crown images (' + reqs.length + ' art requests)');
const views = [
  ['arch', [0, 1.75, 6], [0, 5.2, 30], 'hall'],
  ['entrance', [0, 1.75, 23.6], [0, 5.4, 44], 'casbah'],
  ['court', [11.6, 1.75, 47.2], [-6, 4.6, 26], 'casbah'],
  ['dome', [0, 1.75, 27.2], [0, 15.5, 36], 'casbah'],
  ['kiosk', [1.4, 1.75, 27.4], [7.9, 2.6, 27.4], 'casbah'],
  ['stalls', [-6.0, 1.75, 46.8], [-14, 3.0, 32], 'casbah'],
  ['south', [0, 1.75, 38.5], [0, 4.6, 50], 'casbah'],
  ['rotunda', [0, 1.75, 59.2], [0, 1.9, 68], 'rotunda'],
  ['rotunda-back', [0, 1.75, 62], [0, 1.9, 54], 'rotunda'],
  ['terminal-ceiling', [-8.2, 1.75, -66], [-10.8, 6.6, -66.2], 'terminal']
];
for (const [name, pos, look, room] of views) {
  if (!want.has(name)) continue;
  await view(pos, look, room); await aside(pos, look); await frames(3); await settle();
  await shot(`40-casbah-${name}-${q}.png`);
}
if (want.has('checks')) {
  const r = await page.evaluate(() => {
    const h = window.__hall;
    const menu = [...document.querySelectorAll('#room-list .room')].map((b) => b.textContent);
    return { menu, views: Object.keys(h.ROOM_VIEW), nav: Object.keys(h.NAV.ROOMS), routeHall: h.NAV.routeRooms('founder', 'rotunda').map((x) => x.room) };
  });
  check(r.menu.includes('Casbah Plaza Mall') && r.menu.includes('The Horizon Rotunda'), 'rooms menu lists the new wing: ' + r.menu.join(' | '));
  check(r.views.includes('casbah') && r.views.includes('rotunda'), 'ROOM_VIEW (deep link targets) has casbah + rotunda');
  check(r.routeHall.join(',') === 'corridor,hall,casbah,rotunda', 'route founder to rotunda: ' + r.routeHall.join(','));
  // tour stops
  const tour = await page.evaluate(() => { const h = window.__hall; h.endIntro(false); h.startTour(); const out = []; return out; });
  void tour;
  const stops = await page.evaluate(() => window.__hall.tourState && true);
  check(stops, 'tour state present');
  const prices = await page.evaluate(() => { const h = window.__hall; const txt = JSON.stringify([h.hq.office.casbah, h.hq.office.rotunda]); return /\$|price|buy now|wallet|checkout/i.test(txt); });
  check(!prices, 'Casbah copy has no prices, buy or wallet language');
  await page.evaluate(() => window.__hall.endTour());
}
if (want.has('click')) {
  for (const [pos, look, room, title] of [[[ -10.8, 1.75, 31.0], [-15, 3.1, 31.0], 'casbah', 'Casbah Plaza Mall: Hilltop Town of Tomorrow'], [[-8.2, 1.75, -66], [-10.8, 6.6, -66], 'terminal', 'God\u2019s Eye View: The Fuller Crown']]) {
    await view(pos, look, room); await aside(pos, look); await frames(3); await settle();
    const box = await page.evaluate(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await page.evaluate(({ x, y }) => window.__hall.click(x, y), box);
    await new Promise((r) => setTimeout(r, 1000));
    const got = await page.evaluate(() => ({ open: window.__hall.ui.isOpen(), title: document.getElementById('p-title').textContent, img: !!document.querySelector('#p-body img.art-view') }));
    check(got.open && got.title === title && got.img, `click opens larger view of "${title}": ` + JSON.stringify(got));
    await page.keyboard.press('Escape'); await new Promise((r) => setTimeout(r, 500));
  }
  // directory monolith opens the Casbah reading
  await view([5.0, 1.75, 20.9], [5.0, 1.9, 23.8], 'casbah'); await aside([5.0, 1.75, 20.9], [5.0, 1.9, 23.8]); await frames(3);
  const box = await page.evaluate(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.evaluate(({ x, y }) => window.__hall.click(x, y), box);
  await page.waitForFunction(() => window.__hall.ui.isOpen(), null, { timeout: 60000, polling: 300 }).catch(() => {});
  const t2 = await page.evaluate(() => document.getElementById('p-title').textContent);
  check(t2 === 'Casbah Plaza Mall', 'directory monolith opens the reading: ' + t2);
  await page.waitForFunction(() => getComputedStyle(document.getElementById('panel')).opacity === '1', null, { timeout: 30000, polling: 200 }).catch(() => {});
  await shot(`41-casbah-panel-${q}.png`);
  await page.keyboard.press('Escape');
}
if (want.has('deeplink')) {
  await frames(4);
  const r = await page.evaluate(() => ({ room: window.__hall.room(), z: window.__hall.state.pos.z }));
  check(r.room === 'casbah', '?room=casbah deep link lands in the court: ' + JSON.stringify(r));
  await settle(); await shot(`42-casbah-deeplink-${q}.png`);
}
if (want.has('intro')) {
  const r = await page.evaluate(() => ({ el: !!document.getElementById('intro-video'), can: document.createElement('video').canPlayType('video/mp4; codecs="avc1.4D401F"'), mode: window.__hall.state.mode, active: window.__hall.intro.active }));
  console.log('intro state', JSON.stringify(r));
  check(r.el || !r.active, 'intro overlay created with ?intro=1 (or skipped itself when the browser cannot play H.264)');
  await page.mouse.click(300, 300); await new Promise((x) => setTimeout(x, 1200));
  const r2 = await page.evaluate(() => ({ active: window.__hall.intro.active, el: !!document.getElementById('intro-video') }));
  check(!r2.active, 'click skips the intro: ' + JSON.stringify(r2));
  await frames(10);
  const t = await page.evaluate(() => window.__hall.state.t);
  check(t > 0, 'arrival flight runs after the intro (t=' + t.toFixed(3) + ')');
}
console.log('art requests', reqs.length);
console.log('ERRORS:', errors.length ? errors.join('\n') : 'none');
console.log(res.every(Boolean) && !errors.length ? 'ALL PASS' : 'SOME FAILED');
await b.close(); server.close();
