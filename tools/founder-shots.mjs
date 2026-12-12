// Founder portrait wall test: views, smoke video texture, click-to-enlarge (image + video), lazy loading.
// usage: node tools/founder-shots.mjs <q> <W> <H> [wide,close,video,click]
process.env.PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = '1';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = await import('/tmp/pw/node_modules/playwright/index.mjs');
const [q = 'high', W = '1280', H = '720', list = 'nave,checks'] = process.argv.slice(2);
const want = new Set(list.split(','));
const root = path.resolve('dist'), out = path.resolve('shots');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.mp4': 'video/mp4', '.webm': 'video/webm' };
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
page.on('request', (r) => { const u = r.url(); if (/\.(webp|mp4|webm)$/.test(u)) reqs.push(u.split('/').pop()); });
const res = [];
const check = (ok, msg) => { res.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const settle = async () => { await page.waitForFunction(() => { const h = window.__hall; return h.hq.art.pending() === 0; }, null, { timeout: 60000, polling: 300 }); await frames(6); };
const aside = (pos, look) => page.evaluate(({ pos, look }) => { const L = Math.hypot(look[0] - pos[0], look[2] - pos[2]) || 1; window.__hall.khephra.place([pos[0] - (look[0] - pos[0]) / L * 2.5, pos[1] + 0.3, pos[2] - (look[2] - pos[2]) / L * 2.5]); }, { pos, look });

check(!reqs.some((u) => /^(hero-smoke|tux-|contact-grid|smoke-portrait|wall-loop)/.test(u)), 'hall first load fetched no founder portraits');
const WIDE = [[0, 1.85, -84.6], [0, 3.55, -96]], CLOSE = [[0, 1.85, -88.7], [0, 3.6, -96]];
if (want.has('wide')) { await view(...WIDE, 'founder'); await aside(...WIDE); await frames(3); await settle(); await frames(20); await shot(`60-founder-wall-${q}.png`); }
if (want.has('close')) { await view(...CLOSE, 'founder'); await aside(...CLOSE); await frames(3); await settle(); await frames(20); await shot(`61-founder-wall-close-${q}.png`); }
if (want.has('video')) {
  await view(...CLOSE, 'founder'); await frames(3);
  const can = await page.evaluate(() => window.__hall.hq.art.smokeCanVideo());
  if (can) {
    await page.waitForFunction(() => window.__hall.hq.art.smokeLive(), null, { timeout: 60000, polling: 500 }).catch(() => {});
    check(await page.evaluate(() => window.__hall.hq.art.smokeLive()), 'smoke loop plays as a live video texture (' + reqs.filter((u) => /^(wall-loop|smoke-portrait-[^s])/.test(u)).join(',') + ')');
  } else check(!reqs.some((u) => /\.(mp4|webm)$/.test(u) && /^(wall-loop|smoke-portrait)/.test(u)), 'this tier keeps the still poster and fetches no video');
}
const clickAt = async (pos, look, title, isVideo) => {
  await view(pos, look, 'founder'); await aside(pos, look); await frames(3); await settle();
  const box = await page.evaluate(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.evaluate(({ x, y }) => window.__hall.click(x, y), box);
  await page.waitForFunction(() => window.__hall.ui.isOpen(), null, { timeout: 30000, polling: 300 }).catch(() => {});
  const got = await page.evaluate(() => ({ open: window.__hall.ui.isOpen(), title: document.getElementById('p-title').textContent,
    img: !!document.querySelector('#p-body img.art-view'), video: !!document.querySelector('#p-body video.art-view') }));
  check(got.open && got.title === title && (isVideo ? got.video : got.img), 'click opens ' + title + ': ' + JSON.stringify(got));
  await page.waitForFunction(() => getComputedStyle(document.getElementById('panel')).opacity === '1', null, { timeout: 30000, polling: 200 }).catch(() => {});
  return got;
};
if (want.has('click')) {
  await clickAt([0, 1.85, -88.7], [0, 3.65, -96], 'Marshall Robertson, Crowned in Smoke', false);
  await shot(`62-founder-panel-${q}.png`); await page.keyboard.press('Escape'); await frames(3);
  await clickAt([-2.85, 1.85, -89.5], [-2.85, 1.9, -96], 'Smoke Portrait (moving)', true);
  await page.waitForTimeout(1200); await shot(`63-founder-smoke-panel-${q}.png`); await page.keyboard.press('Escape'); await frames(3);
}
if (want.has('click2')) {
  await clickAt([2.85, 1.85, -89.5], [2.85, 4.07, -96], 'Marshall Robertson at the Marble Column', false); await page.keyboard.press('Escape'); await frames(3);
  await clickAt([-2.85, 1.85, -89.5], [-2.85, 4.07, -96], 'Marshall Robertson by the Gold Mirror', false); await page.keyboard.press('Escape'); await frames(3);
  await clickAt([2.85, 1.85, -89.5], [2.85, 1.9, -96], 'The Founder, Nine Ways', false); await page.keyboard.press('Escape');
}
console.log('requests', reqs.filter((u) => /^(hero-smoke|tux-|contact-grid|smoke-portrait|wall-loop)/.test(u)).join(' '));
console.log('ERRORS:', errors.length ? errors.join('\n') : 'none');
console.log(res.every(Boolean) && !errors.length ? 'ALL PASS' : 'SOME FAILED');
await b.close(); server.close();
