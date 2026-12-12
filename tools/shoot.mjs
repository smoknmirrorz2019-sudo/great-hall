// Local test: serve dist/, load it in headless Chromium (SwiftShader WebGL2), log console errors, take screenshots.
process.env.PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = '1';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const { chromium } = await import('/tmp/pw/node_modules/playwright/index.mjs');
const root = path.resolve(process.argv[2] || 'dist');
const out = path.resolve(process.argv[3] || 'shots');
const q = process.argv[4] || 'high';
const which = (process.argv[5] || 'arrival,hall,portal').split(',');
const W = +(process.argv[6] || 1280), H = +(process.argv[7] || 720);
fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  // serve under a sub path to prove relative URLs work
  if (!p.startsWith('/ipfs/hash/')) { res.writeHead(404); return res.end(); }
  p = p.slice('/ipfs/hash'.length); if (p === '/') p = '/index.html';
  const f = path.join(root, p);
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(0);
const port = server.address().port;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog', '--disable-features=GpuWatchdog'], logger: { isEnabled: (n) => n === 'browser', log: (n, s, m) => { globalThis.__bl = (globalThis.__bl||[]); globalThis.__bl.push(String(m).slice(0,400)); if (0) console.log('BROWSER', String(m).slice(0, 300)); } } });
const page = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
page.setDefaultTimeout(240000); // the shared headless sandbox renders slowly; screenshots need more than the 30 s default
const errors = [], logs = [], failed = [];
page.on('console', (m) => { const t = `[${m.type()}] ${m.text()}`; logs.push(t); if (m.type() === 'error') errors.push(t); });
page.on('crash', () => console.log('PAGE CRASHED')); page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
page.on('requestfailed', (r) => failed.push(r.url()));
page.on('response', (r) => { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url()); });
process.on('exit', () => console.log('BLOG:\n' + (globalThis.__bl||[]).slice(-25).join('\n')));
const t0 = Date.now();
await page.goto(`http://127.0.0.1:${port}/ipfs/hash/?shot&q=${q}&dbg=${process.argv[8]||''}`);
await page.waitForFunction(() => window.__hall && document.getElementById('loader').classList.contains('gone'), null, { timeout: 180000 });
console.log('ready after', (Date.now() - t0) / 1000, 's');
const frames = async (n) => {  const s = await page.evaluate(() => window.__hall.app.frame); await page.waitForFunction(({ s, n }) => window.__hall.app.frame >= s + n, { s, n }, { timeout: 100000, polling: 500 }); };
const fps = async () => { const a = await page.evaluate(() => [window.__hall.app.frame, performance.now()]); await new Promise(r => setTimeout(r, 4000)); const b2 = await page.evaluate(() => [window.__hall.app.frame, performance.now()]); return ((b2[0] - a[0]) / ((b2[1] - a[1]) / 1000)).toFixed(2); };
if (which.includes('arrival')) {
  await page.evaluate(() => { window.__hall.state.t = 0.28; });
  await frames(3);
  await page.evaluate(() => { window.__hall.state.t = 0.28; });
  await frames(2);
  await page.screenshot({ path: path.join(out, `01-arrival-${q}.png`) });
  console.log('arrival shot');
}
if (which.includes('hall')) {
  await page.evaluate(() => { window.__hall.endIntro(false); window.__hall.state.ignite = 2.4; });
  await frames(6);
  await page.screenshot({ path: path.join(out, `02-hall-${q}.png`) });
  console.log('hall shot; fps in software renderer:', await fps());
}
if (which.includes('portal')) {
  await page.evaluate(() => { const h = window.__hall; h.endIntro(false); const o = h.PORTALS[0]; h.state.glide = null; h.state.pos.set(-3, 1.75, -2.5); h.state.yaw = h.state.yawT = 52; h.state.pitch = h.state.pitchT = 6; });
  await frames(4);
  await page.screenshot({ path: path.join(out, `03-portals-${q}.png`) });
  await page.evaluate(() => { const h = window.__hall; h.ui.openPortal(h.PORTALS[0]); });
  await new Promise(r => setTimeout(r, 900));
  await frames(2);
  await page.screenshot({ path: path.join(out, `04-portal-overlay-${q}.png`) });
  console.log('portal shots');
}
if (which.includes('plaque')) {
  await page.evaluate(() => { const h = window.__hall; h.ui.close(); h.endIntro(false); h.state.pos.set(1.6, 1.75, 13.2); h.state.yaw = h.state.yawT = -35; h.state.pitch = h.state.pitchT = -18; });
  await frames(4);
  await page.screenshot({ path: path.join(out, `05-plaque-${q}.png`) });
}
if (which.includes('motto')) {
  await page.evaluate(() => { const h = window.__hall; h.ui.close(); h.endIntro(false); h.state.pos.set(0, 1.75, -22); h.state.yaw = h.state.yawT = 0; h.state.pitch = h.state.pitchT = 14; });
  await frames(4);
  await page.screenshot({ path: path.join(out, `06-motto-${q}.png`) });
}
console.log('ERRORS:', errors.length ? errors.join('\n') : 'none');
console.log('FAILED REQUESTS:', failed.length ? failed.join('\n') : 'none');
console.log('LOG TAIL:\n' + logs.slice(-15).join('\n'));
await b.close(); server.close();
