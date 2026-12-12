// Real-click checks: sound toggle, door routing, desk -> reading panel, studio console -> newsroom and back.
process.env.PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = '1';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = await import('/tmp/pw/node_modules/playwright/index.mjs');
const root = path.resolve('dist');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (!p.startsWith('/ipfs/hash/')) { res.writeHead(404); return res.end(); }
  p = p.slice('/ipfs/hash'.length); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p); if (!fs.existsSync(f)) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/ipfs/hash/`;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await b.newPage({ viewport: { width: 640, height: 360 } });
const errors = []; page.on('pageerror', (e) => errors.push(page.url() + ' ' + e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(page.url() + ' ' + m.text()); });
const ok = (name, v) => console.log((v ? 'PASS ' : 'FAIL ') + name);
await page.goto(base + '?q=low');
await page.waitForFunction(() => window.__hall && document.getElementById('loader').classList.contains('gone'), null, { timeout: 100000 });
// sound: first click on the toggle starts sound (stays on), next mutes, next unmutes
await page.click('#sound');
let a = await page.evaluate(() => window.__hall.audio.debug());
ok('sound starts on first click: ' + JSON.stringify(a), a.started && !a.muted);
await page.click('#sound'); a = await page.evaluate(() => window.__hall.audio.debug());
ok('second click mutes, label: ' + await page.textContent('#sound .lbl'), a.muted);
await page.click('#sound'); a = await page.evaluate(() => window.__hall.audio.debug());
ok('third click unmutes, ctx ' + a.state, !a.muted);
await page.evaluate(() => window.__hall.endIntro(false));
// door pick in the corridor routes into the office through the doorway
await page.evaluate(() => { const h = window.__hall; h.state.blend = null; h.state.pos.set(0, 1.75, -47); h.state.yaw = h.state.yawT = 90; h.state.pitch = h.state.pitchT = 0; });
await new Promise((r) => setTimeout(r, 4000));
let pt = await page.evaluate(() => { const h = window.__hall; const s = h.camera.camera.worldToScreen(new (h.camera.getPosition().constructor)(-4.3, 2.0, -47)); return [s.x, s.y]; });
await page.mouse.click(pt[0], pt[1]);
let g = await page.evaluate(() => { const gl = window.__hall.state.glide; return gl ? { n: gl.pts.length, to: [gl.to.x, gl.to.z] } : null; });
ok('click Dynasty doorway starts a routed glide ' + JSON.stringify(g), g && g.to[0] < -5);
await page.evaluate(() => { const gl = window.__hall.state.glide; if (gl) gl.dur = 0.3; });
await page.waitForFunction(() => !window.__hall.state.glide, null, { timeout: 60000 });
ok('arrived in ' + await page.evaluate(() => window.__hall.room()), (await page.evaluate(() => window.__hall.room())) === 'dynasty');
// click the blueprint table -> reading panel
pt = await page.evaluate(() => { const h = window.__hall; const s = h.camera.camera.worldToScreen(new (h.camera.getPosition().constructor)(-10.6, 0.95, -47)); return [s.x, s.y]; });
await page.mouse.click(pt[0], pt[1]);
await page.evaluate(() => { const gl = window.__hall.state.glide; if (gl) gl.dur = 0.2; });
await page.waitForFunction(() => document.getElementById('panel').classList.contains('open'), null, { timeout: 60000 });
ok('table opens panel: ' + await page.textContent('#p-title'), true);
const txt = await page.textContent('#p-body');
ok('Dynasty panel credits the Bully + not-advice line', txt.includes('Chicago Crypto Blockchain Bully') && txt.includes('Block Wall Street EDU') && (await page.textContent('#p-chip')).includes('not financial advice'));
await page.keyboard.press('Escape');
await page.waitForFunction(() => !document.getElementById('panel').classList.contains('open'), null, { timeout: 10000 });
ok('Escape closes panel', true);
// studio console -> newsroom
await page.evaluate(() => { const h = window.__hall; const v = h.ROOM_VIEW.radio; h.state.glide = null; h.state.pos.set(...v.pos); h.state.yaw = h.state.yawT = -90; h.state.pitch = h.state.pitchT = -12; });
await new Promise((r) => setTimeout(r, 4000));
pt = await page.evaluate(() => { const h = window.__hall; const s = h.camera.camera.worldToScreen(new (h.camera.getPosition().constructor)(13.4, 1.0, -47)); return [s.x, s.y]; });
await Promise.all([page.waitForURL(/newsroom/, { timeout: 60000 }), page.mouse.click(pt[0], pt[1])]);
await page.waitForSelector('text=Dirttt Nap News', { timeout: 30000 });
ok('studio console opened ' + page.url().replace(base, ''), true);
await page.screenshot({ path: 'shots/21-newsroom-from-console.png' });
await Promise.all([page.waitForURL(/room=radio/, { timeout: 30000 }), page.click('text=Back to the studio')]);
await page.waitForFunction(() => window.__hall && document.getElementById('loader').classList.contains('gone'), null, { timeout: 100000 });
await new Promise((r) => setTimeout(r, 3000));
ok('back link returns to ' + await page.evaluate(() => window.__hall.room()), (await page.evaluate(() => window.__hall.room())) === 'radio');
console.log('ERRORS:', errors.length ? errors.join('\n') : 'none');
await b.close(); server.close();
