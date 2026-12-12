// HQ wing test: teleports to each room, screenshots, opens panels, checks console errors.
// usage: node tools/hq-shots.mjs <q> <W> <H> <shot,shot,...>
process.env.PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = '1';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = await import('/tmp/pw/node_modules/playwright/index.mjs');
const [q = 'high', W = '1280', H = '720', list = 'corridor'] = process.argv.slice(2);
const root = path.resolve('dist'), out = path.resolve('shots');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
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
await page.goto(`http://127.0.0.1:${server.address().port}/ipfs/hash/?shot&q=${q}`);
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
const V = await page.evaluate(() => window.__hall.ROOM_VIEW);
for (const s of list.split(',')) {
  if (s === 'entrance') { await view([0, 1.75, 13.5], [0, 7.6, -36], 'hall'); await frames(4); await shot(`10-hall-entrance-${q}.png`); }
  if (s === 'hqdoor') { await view([0, 1.75, -24], [0, 5.5, -40], 'hall'); await frames(4); await shot(`11-hq-doorway-${q}.png`); }
  if (s === 'corridor') { await view([0, 1.75, -39.5], [0, 3.2, -79], 'corridor'); await frames(4); await shot(`12-hq-corridor-${q}.png`); }
  for (const id of ['dynasty', 'radio', 'terminal', 'tokenlab', 'founder']) {
    if (s === id) { const v = V[id]; await view(v.pos, v.look, id); await frames(id === 'founder' ? 5 : 4); await shot(`13-office-${id}-${q}.png`); }
    if (s === id + '-wide') {
      const v = V[id]; const p = [v.pos[0] + (v.pos[0] - v.look[0]) * 0.25, 1.75, v.pos[2] + (v.pos[2] - v.look[2]) * 0.25];
      await view(id === 'founder' ? [0, 1.75, -81.6] : p, id === 'founder' ? [3, 2.6, -95] : v.look, id); await frames(4); await shot(`14-wide-${id}-${q}.png`);
    }
    if (s === id + '-panel') { const v = V[id]; await view(v.pos, v.look, id); await page.evaluate((id) => window.__hall.openOfficeAt(id), id); await new Promise((r) => setTimeout(r, 900)); await frames(2); await shot(`15-panel-${id}-${q}.png`); }
  }
  if (s === 'radio-window') { await view([-1.5, 1.75, -51.7], [4.3, 2.4, -51.7], 'corridor'); await frames(4); await shot(`16-radio-window-${q}.png`); }
  if (s === 'radio-logo') { await view([12.4, 1.75, -51.5], [9.6, 3.2, -40], 'radio'); await frames(4); await shot(`17-radio-logo-${q}.png`); }
  if (s === 'radio-mic') { await view([11.6, 1.6, -46.6], [13.6, 1.5, -46.2], 'radio'); await frames(4); await shot(`17-radio-mic-${q}.png`); }
  if (s === 'khephra') {
    await view([0, 1.75, -42], [0, 2.2, -50], 'corridor');
    await page.evaluate(() => { const h = window.__hall; h.khephra.place([0.3, 1.9, -44.0]); h.khephra.hold([0.3, 1.9, -44.0]); h.khephra.face(150); });
    await frames(3); await shot(`18-khephra-${q}.png`);
  }
  if (s === 'tour') {
    await view([0, 1.75, 6], [0, 2, -10], 'hall');
    await page.evaluate(() => { const h = window.__hall; h.khephra.follow(); h.greet(); });
    await frames(2); await shot(`19-khephra-greet-${q}.png`);
  }
  if (s === 'rooms') {
    await view([0, 1.75, -39.5], [0, 3.2, -79], 'corridor');
    await page.click('#rooms-btn'); await frames(2); await shot(`20-rooms-menu-${q}.png`);
    await page.click('#rooms-btn');
  }
}
const audio = await page.evaluate(() => window.__hall.audio.debug());
console.log('audio', JSON.stringify(audio));
console.log('ERRORS:', errors.length ? errors.join('\n') : 'none');
await b.close(); server.close();
