// Organ Loft test: stills first, animated loops only inside, views, menu/tour/deep link, click-to-enlarge.
// usage: node tools/organ-shots.mjs <q> <W> <H> [door,nave,back,pipes,upper,checks,animate,click,deeplink]
process.env.PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = '1';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = await import('/tmp/pw/node_modules/playwright/index.mjs');
const [q = 'high', W = '1280', H = '720', list = 'nave,checks'] = process.argv.slice(2);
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
await page.goto(first === 'deeplink' ? base + `?room=organ&q=${q}` : first === 'intro' ? base + `?intro=1&q=${q}` : base + `?shot&q=${q}`, { timeout: 100000 });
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
page.on('request', (r) => { const u = r.url(); if (u.endsWith('.webp')) reqs.push(u.split('/').pop()); });
const res = [];
const check = (ok, msg) => { res.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const settle = async () => { await page.waitForFunction(() => { const h = window.__hall; return h.hq.art.pending() + h.organ.art.pending() === 0; }, null, { timeout: 60000, polling: 300 }); await frames(6); };
const aside = (pos, look) => page.evaluate(({ pos, look }) => { const L = Math.hypot(look[0] - pos[0], look[2] - pos[2]) || 1; window.__hall.khephra.place([pos[0] - (look[0] - pos[0]) / L * 2.5, pos[1] + 0.3, pos[2] - (look[2] - pos[2]) / L * 2.5]); }, { pos, look });
const loopReqs = () => reqs.filter((u) => /^organ-\d+-[^s]/.test(u) && !u.includes('still'));
if (first !== 'deeplink') check(!reqs.some((u) => u.startsWith('organ-')), 'hall first load fetched no organ images');
const views = [
  ['door', [12.2, 1.75, -51.0], [24, 3.4, -53.5], 'radio'],
  ['nave', [24.5, 1.75, -40.6], [24.5, 7.5, -59], 'organ'],
  ['back', [24.5, 1.75, -56.0], [24.5, 6.5, -38], 'organ'],
  ['pipes', [24.5, 1.75, -52.5], [24.5, 10.5, -60], 'organ'],
  ['upper', [21.0, 1.75, -40.5], [31.5, 7.8, -50], 'organ']
];
for (const [name, pos, look, room] of views) {
  if (!want.has(name)) continue;
  await view(pos, look, room); await aside(pos, look); await frames(3); await settle();
  if (name === 'door') check(loopReqs().length === 0, 'from the studio only stills load (' + reqs.filter((u) => u.includes('still')).length + ' stills, ' + loopReqs().length + ' loops)');
  await shot(`50-organ-${name}-${q}.png`);
}
if (want.has('checks')) {
  const r = await page.evaluate(() => {
    const h = window.__hall;
    return { menu: [...document.querySelectorAll('#room-list .room')].map((b) => b.textContent), views: Object.keys(h.ROOM_VIEW), route: h.NAV.routeRooms('hall', 'organ').map((x) => x.room) };
  });
  check(r.menu.includes('The Organ Loft'), 'rooms menu lists The Organ Loft: ' + r.menu.join(' | '));
  check(r.views.includes('organ'), 'ROOM_VIEW (deep link) has organ');
  check(r.route.join(',') === 'corridor,radio,organ', 'route hall to organ: ' + r.route.join(','));
}
if (want.has('animate')) {
  await view([24.5, 1.75, -40.6], [24.5, 7.5, -59], 'organ'); await frames(3);
  const can = await page.evaluate(() => window.__hall.organ.art.canAnimate);
  if (can) {
    await page.waitForFunction(() => window.__hall.organ.art.live() >= 15, null, { timeout: 100000, polling: 500 }).catch(() => {});
    const live = await page.evaluate(() => window.__hall.organ.art.live());
    check(live === 15, 'all 15 loops playing as live textures: ' + live + ' (loop files requested ' + loopReqs().length + ')');
  } else console.log('INFO: this tier keeps still posters (ImageDecoder or high tier missing); loops requested', loopReqs().length);
}
if (want.has('click')) {
  await view([21.0, 1.75, -41.5], [31.5, 3.5, -41.5], 'organ'); await aside([21.0, 1.75, -41.5], [31.5, 3.5, -41.5]); await frames(3); await settle();
  const box = await page.evaluate(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.evaluate(({ x, y }) => window.__hall.click(x, y), box);
  await page.waitForFunction(() => window.__hall.ui.isOpen(), null, { timeout: 30000, polling: 300 }).catch(() => {});
  const got = await page.evaluate(() => ({ open: window.__hall.ui.isOpen(), title: document.getElementById('p-title').textContent, src: (document.querySelector('#p-body img.art-view') || {}).src || '' }));
  check(got.open && got.title === 'Above the Clouds I' && /organ-\d+-[A-Za-z0-9_-]+\.webp$/.test(got.src) && !got.src.includes('still'), 'click opens the moving loop: ' + JSON.stringify({ ...got, src: got.src.split('/').pop() }));
  await page.waitForFunction(() => getComputedStyle(document.getElementById('panel')).opacity === '1', null, { timeout: 30000, polling: 200 }).catch(() => {});
  await shot(`51-organ-panel-${q}.png`);
  await page.keyboard.press('Escape');
}
if (want.has('deeplink')) {
  await frames(4);
  const r = await page.evaluate(() => ({ room: window.__hall.room() }));
  check(r.room === 'organ', '?room=organ deep link lands in the loft: ' + JSON.stringify(r));
}
console.log('webp requests', reqs.length, 'loops', loopReqs().length);
console.log('ERRORS:', errors.length ? errors.join('\n') : 'none');
console.log(res.every(Boolean) && !errors.length ? 'ALL PASS' : 'SOME FAILED');
await b.close(); server.close();
