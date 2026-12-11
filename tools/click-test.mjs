// Interaction test: real mouse clicks on a portal and the plaque must open the overlay through the picking code.
process.env.PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = '1';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = await import('/tmp/pw/node_modules/playwright/index.mjs');
const root = path.resolve('dist');
const server = http.createServer((req, res) => { let p = req.url.split('?')[0]; if (p === '/') p = '/index.html'; const f = path.join(root, p); if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'text/html' }); fs.createReadStream(f).pipe(res); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await b.newPage({ viewport: { width: 640, height: 360 } });
const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(`http://127.0.0.1:${server.address().port}/?q=low`);
await page.waitForFunction(() => window.__hall && document.getElementById('loader').classList.contains('gone'), null, { timeout: 90000 });
// skip the intro with a real click, as a visitor would
await page.mouse.click(320, 180);
await page.waitForFunction(() => window.__hall.state.mode === 'free', null, { timeout: 30000 });
console.log('intro skipped by click: ok');
await page.evaluate(() => { const h = window.__hall; h.state.blend = null; h.state.pos.set(-2, 1.75, -8.5); h.state.yaw = h.state.yawT = 90; h.state.pitch = h.state.pitchT = 8; });
await page.waitForFunction(() => window.__hall.app.frame > 0 && true, null, { timeout: 10000 });
await new Promise(r => setTimeout(r, 3000));
const pt = await page.evaluate(() => { const h = window.__hall; const cam = h.app.root.findByName('camera').camera; const pcV = h.PORTALS[0].root.getPosition().clone(); pcV.y = 3; const s = cam.worldToScreen(pcV); return [s.x, s.y, h.PORTALS[0].name]; });
console.log('portal on screen at', pt);
await page.mouse.click(pt[0], pt[1]);
await page.waitForFunction(() => document.getElementById('panel').classList.contains('open'), null, { timeout: 90000 });
console.log('overlay opened by clicking portal:', await page.textContent('#p-title'));
await page.screenshot({ path: 'shots/07-click-test-overlay-low.png' });
await page.keyboard.press('Escape');
await page.waitForFunction(() => !document.getElementById('panel').classList.contains('open'), null, { timeout: 10000 });
console.log('Escape closes overlay: ok');
console.log('ERRORS:', errors.length ? errors.join('\n') : 'none');
await b.close(); server.close();
