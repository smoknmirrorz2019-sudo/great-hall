// Wall art test: teleports to each piece, waits for its texture, screenshots, clicks a painting to open the larger view.
// usage: node tools/art-shots.mjs <q> <W> <H> [studio-north,studio-south,founder-vaults,founder-poster,corridor-posters,corridor-close,click]
// (the swiftshader renderer is slow, so run a few views per call)
process.env.PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = '1';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = await import('/tmp/pw/node_modules/playwright/index.mjs');
const [q = 'high', W = '1280', H = '720', list = 'studio-north,studio-south,founder-vaults,founder-poster,corridor-posters,corridor-close,click'] = process.argv.slice(2);
const want = new Set(list.split(','));
const root = path.resolve('dist'), out = path.resolve('shots');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' };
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
const reqs = [];
page.on('request', (r) => { if (r.url().endsWith('.webp')) reqs.push(r.url().split('/').pop()); });
const settle = async () => {
  await page.waitForFunction(() => window.__hall.hq.art.pending() === 0, null, { timeout: 60000, polling: 300 });
  await frames(6);
};
const res = [];
const check = (ok, msg) => { res.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
check(reqs.length === 0, 'hall first load fetched no art images (' + reqs.length + ')');
const views = [
  ['studio-north', [10.6, 1.75, -44.2], [10.6, 3.2, -54], 'radio'],
  ['studio-south', [10.6, 1.75, -51.0], [10.6, 3.3, -40], 'radio'],
  ['founder-vaults', [0, 1.75, -88.6], [0, 4.0, -80.6], 'founder'],
  ['founder-poster', [-5.4, 1.75, -89.5], [-10, 3.7, -94.35], 'founder'],
  ['corridor-posters', [0.4, 1.75, -51.5], [-1.2, 2.6, -66], 'corridor'],
  ['corridor-close', [1.2, 1.75, -59.35], [-4, 2.75, -59.35], 'corridor']
];
const aside = (pos, look) => page.evaluate(({ pos, look }) => { const L = Math.hypot(look[0] - pos[0], look[2] - pos[2]) || 1; window.__hall.khephra.place([pos[0] - (look[0] - pos[0]) / L * 2.5, pos[1] + 0.3, pos[2] - (look[2] - pos[2]) / L * 2.5]); }, { pos, look });
for (const [name, pos, look, room] of views) {
  if (!want.has(name)) continue;
  await view(pos, look, room); await aside(pos, look); await frames(3); await settle();
  await shot(`30-art-${name}-${q}.png`);
}
const loaded = await page.evaluate(() => ({ loaded: window.__hall.hq.art.loaded(), failed: window.__hall.hq.art.failed() }));
check(loaded.failed === 0, 'art textures loaded, none failed: ' + JSON.stringify(loaded));
// pieces that only ship one size (already small, e.g. the 285 px marble portrait) are fine at either tier
const hasSm = (u) => { const stem = u.replace(/-[A-Za-z0-9_-]{8}\.webp$/, ''); return fs.readdirSync(path.join(root, 'assets')).some((f) => f.startsWith(stem + '-sm-')); };
check(q === 'low' ? reqs.every((u) => u.includes('-sm-') || !hasSm(u)) : reqs.every((u) => !u.includes('-sm-')), (q === 'low' ? 'low tier used the small files: ' : 'high tier used the full files: ') + reqs.length + ' requests');
// click a painting in the studio and in the corridor: the reading panel shows the larger view
if (want.has('click')) for (const [pos, look, room, title] of [[[10.6, 1.75, -48.5], [10.6, 3.35, -54], 'radio', 'The Whispering Den'], [[1.2, 1.75, -59.35], [-4, 2.8, -59.35], 'corridor', 'The Bayou District, Neo-Rapture City']]) {
  await view(pos, look, room); await aside(pos, look); await frames(3); await settle();
  const box = await page.evaluate(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.evaluate(({ x, y }) => window.__hall.click(x, y), box);
  await new Promise((r) => setTimeout(r, 1200));
  const got = await page.evaluate(() => ({ open: window.__hall.ui.isOpen(), title: document.getElementById('p-title').textContent, img: !!document.querySelector('#p-body img.art-view'), done: document.querySelector('#p-body img.art-view')?.complete && document.querySelector('#p-body img.art-view')?.naturalWidth > 0 }));
  check(got.open && got.title === title && got.img, `click opens larger view of "${title}": ` + JSON.stringify(got));
  await page.waitForFunction(() => getComputedStyle(document.getElementById('panel')).opacity === '1', null, { timeout: 30000, polling: 200 }).catch(() => {});
  await shot(`31-art-panel-${room}-${q}.png`);
  await page.keyboard.press('Escape'); await new Promise((r) => setTimeout(r, 600));
  check(!(await page.evaluate(() => window.__hall.ui.isOpen())), 'Escape closes the art view');
}
console.log('ERRORS:', errors.length ? errors.join('\n') : 'none');
console.log(res.every(Boolean) && !errors.length ? 'ALL PASS' : 'SOME FAILED');
await b.close(); server.close();
