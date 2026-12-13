// Jewelry Studio door test: the door and its sign, the three framed Forge pieces (lazy, same-origin showcase WebPs),
// a real click on the door opens the full-screen studio overlay (iframe) and pauses the hall, Escape (in the hall and
// inside the studio) and the Back button close it, walking into the door opens it, a piece opens the Showcase,
// the Rooms menu and Khephra's tour include it, and ?room=jewelry opens straight to the overlay.
//
// usage: node tools/jewelry-test.mjs <q> <W> <H> [checks,door,wide,crest,click,escape,walk,piece,menu,tour,deeplink] [outdir] [site]
//   site: a folder laid out like GitHub Pages' great-hall/ (index.html, assets/, jewelry-studio/). Default: dist/, with
//   jewelry-studio/ taken from $JEWELRY_STUDIO_DIR (or /workspace/work/gh-great-hall/jewelry-studio) when dist has none.
//   Add "phone" to the list for a touch phone viewport (low tier).
process.env.PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = '1';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = await import('/tmp/pw/node_modules/playwright/index.mjs');
const [q = 'low', W = '1280', H = '720', list = 'checks,door,click,escape,walk,piece,menu,tour,deeplink', outDir = 'shots', site = 'dist'] = process.argv.slice(2);
const want = new Set(list.split(','));
const root = path.resolve(site), out = path.resolve(outDir);
const studioDir = fs.existsSync(path.join(root, 'jewelry-studio')) ? path.join(root, 'jewelry-studio') : (process.env.JEWELRY_STUDIO_DIR || '/workspace/work/gh-great-hall/jewelry-studio');
fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.mp4': 'video/mp4', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  // serve under /great-hall/ like GitHub Pages
  if (!p.startsWith('/great-hall/')) { res.writeHead(404); return res.end(); }
  p = p.slice('/great-hall'.length); if (p.endsWith('/')) p += 'index.html';
  let f = path.join(root, p);
  if (p.startsWith('/jewelry-studio/')) f = path.join(studioDir, p.slice('/jewelry-studio'.length));
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(0);
const phone = want.has('phone');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctxOpts = phone ? { viewport: { width: +W, height: +H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' } : { viewport: { width: +W, height: +H } };
const context = await b.newContext(ctxOpts);
const page = await context.newPage();
page.setDefaultTimeout(180000);
const errors = [], showcaseReqs = [], bad = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
page.on('request', (r) => { if (r.url().includes('/jewelry-studio/showcase/') && r.frame() === page.mainFrame()) showcaseReqs.push(r.url().split('/').pop()); });
page.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('favicon')) bad.push(r.status() + ' ' + r.url()); });
const base = `http://127.0.0.1:${server.address().port}/great-hall/`;
const tag = phone ? 'phone' : 'desktop';
const res = [];
const check = (ok, msg) => { res.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const shot = async (name) => { await page.screenshot({ path: path.join(out, name), timeout: 180000 }); console.log('shot', path.join(outDir, name)); };
const frames = async (n) => { const s = await page.evaluate(() => window.__hall.app.frame); await page.waitForFunction(({ s, n }) => window.__hall.app.frame >= s + n, { s, n }, { timeout: 120000, polling: 300 }); };
const ready = () => page.waitForFunction(() => window.__hall && document.getElementById('loader').classList.contains('gone'), null, { timeout: 150000 });
const view = async (pos, look) => page.evaluate(({ pos, look }) => {
  const h = window.__hall; h.endIntro(false); h.state.blend = null; h.state.glide = null; h.state.ignite = 3.6; h.ui.close(); h.ui.hush();
  h.state.pos.set(...pos);
  const dx = look[0] - pos[0], dy = look[1] - pos[1], dz = look[2] - pos[2], l = Math.hypot(dx, dy, dz);
  h.state.yaw = h.state.yawT = Math.atan2(-dx, -dz) * 180 / Math.PI; h.state.pitch = h.state.pitchT = Math.asin(dy / l) * 180 / Math.PI;
  h.khephra.place([pos[0] - 2, 2.4, pos[2] + 2]); h.khephra.follow();
}, { pos, look });
const isOpen = () => page.evaluate(() => window.__hall.studio.isOpen());
const waitOpen = (v = true) => page.waitForFunction((v) => window.__hall.studio.isOpen() === v, v, { timeout: 90000, polling: 200 });
const fastGlide = () => page.evaluate(() => { const g = window.__hall.state.glide; if (g) g.dur = Math.min(g.dur, 0.4); });
const studioLoaded = () => page.waitForFunction(() => { const f = window.__hall.studio.frame(); try { return f && f.contentDocument && f.contentDocument.readyState === 'complete' && /Jewelry Studio/.test(f.contentDocument.title); } catch { return false; } }, null, { timeout: 120000, polling: 300 });
const piecesDone = () => page.waitForFunction(() => { const J = window.__hall.JEWEL; return J.loaded && J.pending === 0 && J.pieces.every((p) => p.fade >= 1 || J.failed); }, null, { timeout: 120000, polling: 300 });
const doorScreen = () => page.evaluate(() => { const h = window.__hall; const o = h.PORTALS.find((p) => p.id === 'jewelry'); const pc = o.root.getPosition(); const v = pc.clone(); v.y = 2.6; v.x -= 0.2; const s = h.camera.camera.worldToScreen(v); return [s.x, s.y]; });
const tap = async (x, y) => { if (phone) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); };

const first = list.split(',').find((x) => x !== 'phone');
if (first === 'deeplink') {
  // ?room=jewelry opens straight to the studio overlay
  await page.goto(base + `?room=jewelry&q=${q}`, { timeout: 120000 });
  await page.waitForFunction(() => window.__hall && window.__hall.studio, null, { timeout: 150000 });
  await waitOpen(true);
  check(await isOpen(), '?room=jewelry opens the studio overlay at once');
  check(await page.evaluate(() => window.__hall.studio.src() === 'jewelry-studio/' && window.__hall.app.autoRender === false), 'deep link: iframe is jewelry-studio/ and the hall is paused');
  await studioLoaded();
  check(true, 'deep link: the Jewelry Studio page loaded in the overlay (' + await page.evaluate(() => window.__hall.studio.frame().contentDocument.title) + ')');
  await new Promise((r) => setTimeout(r, 2500));
  await shot(`jw-deeplink-${tag}.png`);
  await ready();
  await page.click('#studio-back');
  await waitOpen(false);
  await frames(4);
  const p = await page.evaluate(() => { const s = window.__hall.state.pos; return [s.x, s.z, window.__hall.room()]; });
  check(p[2] === 'hall' && Math.abs(p[1] + 22.5) < 0.6 && p[0] > 0.5, 'deep link: Back to the Hall leaves the visitor at the Jewelry Studio door (' + p.map((v) => typeof v === 'number' ? v.toFixed(1) : v).join(', ') + ')');
  await shot(`jw-deeplink-back-${tag}.png`);
} else {
  await page.goto(base + `?shot&q=${q}`, { timeout: 120000 });
  await ready();
  await frames(4);
}

if (want.has('checks')) {
  check(showcaseReqs.length === 0, 'hall first load fetched no jewelry pieces (' + showcaseReqs.length + ')');
  const c = await page.evaluate(() => {
    const h = window.__hall, o = h.PORTALS.find((p) => p.id === 'jewelry');
    return { door: !!o, x: o && o.root.getPosition().x, z: o && o.z, sign: !!(o && o.root.findByName('studioSign')), pieces: h.JEWEL.pieces.length, stands: h.JEWEL.stands.length,
      picks: h.pickables.filter((p) => p.kind === 'jewelpiece').length, tour: h.TOUR.slice(-3), menu: [...document.querySelectorAll('#room-list .room')].map((b) => b.textContent) };
  });
  check(c.door && c.x > 11.5 && c.z === -22.5, 'Jewelry Studio door on the east wall at z -22.5');
  check(c.sign, 'door carries the JEWELRY STUDIO sign');
  check(c.pieces === 3 && c.stands === 2 && c.picks === 3, 'three framed Forge pieces (two stands and the crest), all clickable');
  check(c.tour.join(',') === 'rotunda,jewelry,hangar', "Khephra's tour stops at the Jewelry Studio before the Hangar (" + c.tour.join(' > ') + ')');
  check(c.menu.includes('Jewelry Studio'), 'Rooms menu lists the Jewelry Studio');
}

if (want.has('door') || want.has('wide') || want.has('crest')) {
  await view([phone ? -4.5 : 3.0, 1.75, -22.5], [12, phone ? 4.2 : 3.6, -22.5]);
  await frames(3);
  await piecesDone();
  const J = await page.evaluate(() => ({ failed: window.__hall.JEWEL.failed, reqs: window.__hall.JEWEL.pieces.map((p) => p.item.src) }));
  check(J.failed === 0 && showcaseReqs.length === 3, 'pieces load near the door from the studio showcase (' + showcaseReqs.join(', ') + ')');
  await frames(4);
  if (want.has('door')) await shot(`jw-door-${tag}.png`);
  if (want.has('wide')) {
    await view([-3.5, 1.75, -13.0], [12, 5.5, -23.5]);
    await frames(4);
    await shot(`jw-door-wide-${tag}.png`);
  }
  if (want.has('crest')) {
    await view([1.0, 1.75, -22.5], [12, 9.0, -22.5]);
    await frames(4);
    await shot(`jw-door-crest-${tag}.png`);
  }
}

if (want.has('click')) {
  await view([2.0, 1.75, -22.5], [12, 3.2, -22.5]);
  await frames(4);
  const [x, y] = await doorScreen();
  await tap(x, y);
  await page.waitForFunction(() => window.__hall.state.glide || window.__hall.studio.isOpen(), null, { timeout: 30000, polling: 100 });
  await fastGlide();
  await waitOpen(true);
  const st = await page.evaluate(() => ({ src: window.__hall.studio.src(), auto: window.__hall.app.autoRender, iframe: !!document.querySelector('#studio iframe') }));
  check(st.iframe && st.src === 'jewelry-studio/', 'real click on the door opens the studio overlay (iframe ' + st.src + ')');
  check(st.auto === false, 'the hall stops drawing while the overlay is open');
  await studioLoaded();
  check(true, 'studio page loaded inside the overlay');
  await new Promise((r) => setTimeout(r, 2500));
  await shot(`jw-overlay-${tag}.png`);
  // the back button is large and in view
  const bb = await page.evaluate(() => { const r = document.getElementById('studio-back').getBoundingClientRect(); return [r.width, r.height, r.top, r.left]; });
  check(bb[1] >= 44 && bb[0] >= 140 && bb[2] >= 0 && bb[3] >= 0, `Back to the Hall button is large and on screen (${bb.map((v) => Math.round(v)).join(' x ')})`);
  await page.click('#studio-back');
  await waitOpen(false);
  check(await page.evaluate(() => window.__hall.app.autoRender === true && !document.querySelector('#studio iframe')), 'Back to the Hall closes it, the hall draws again and the studio is unloaded');
}

if (want.has('escape')) {
  await page.evaluate(() => window.__hall.openJewelry());
  await fastGlide();
  await waitOpen(true);
  await page.keyboard.press('Escape');
  await waitOpen(false);
  check(true, 'Escape in the hall closes the overlay');
  await page.evaluate(() => window.__hall.openJewelry());
  await waitOpen(true);
  await studioLoaded();
  // put focus inside the studio page, then press Escape there
  const fr = page.frames().find((f) => f.url().includes('jewelry-studio'));
  await fr.focus('body').catch(() => {});
  await fr.evaluate(() => { document.body.tabIndex = -1; document.body.focus(); });
  await fr.press('body', 'Escape');
  await waitOpen(false);
  check(true, 'Escape inside the studio page closes the overlay');
  check(await page.evaluate(() => window.__hall.app.autoRender), 'hall resumes after Escape');
}

if (want.has('walk')) {
  await view([7.6, 1.75, -22.5], [12, 1.75, -22.5]);
  await frames(3);
  await page.evaluate(() => { window.__hall.jewelTrig.armed = true; });
  await page.keyboard.down('KeyW');
  try { await waitOpen(true); } finally { await page.keyboard.up('KeyW'); }
  check(await isOpen(), 'walking into the door opens the studio');
  await page.keyboard.press('Escape');
  await waitOpen(false);
  await frames(6);
  check(!(await isOpen()), 'closing at the threshold does not reopen it until the visitor steps away');
}

if (want.has('piece')) {
  await view([4.0, 1.75, -24.0], [10.55, 2.0, -25.65]);
  await frames(4);
  const pt = await page.evaluate(() => { const h = window.__hall; const s = h.JEWEL.stands[0]; const v = s.root.getPosition().clone(); v.y = 2.2; const p = h.camera.camera.worldToScreen(v); return [p.x, p.y]; });
  await tap(pt[0], pt[1]);
  await page.waitForFunction(() => window.__hall.state.glide || window.__hall.studio.isOpen(), null, { timeout: 30000, polling: 100 });
  await fastGlide();
  await waitOpen(true);
  check(await page.evaluate(() => window.__hall.studio.src() === 'jewelry-studio/#showcase'), 'clicking a framed piece opens the studio at its Showcase');
  await page.click('#studio-back');
  await waitOpen(false);
}

if (want.has('menu')) {
  await view([0, 1.75, 10], [0, 3, -20]);
  await frames(2);
  await page.click('#rooms-btn');
  await page.click('#room-list .room:has-text("Jewelry Studio")');
  await page.waitForFunction(() => window.__hall.state.glide || window.__hall.studio.isOpen(), null, { timeout: 30000, polling: 100 });
  await fastGlide();
  await waitOpen(true);
  check(true, 'Rooms menu > Jewelry Studio glides to the door and opens the studio');
  await page.click('#studio-back');
  await waitOpen(false);
}

if (want.has('tour')) {
  await page.evaluate(() => { const h = window.__hall; h.tourState.on = true; h.tourState.i = h.TOUR.indexOf('jewelry') - 1; h.nextStop(); });
  await fastGlide();
  await page.evaluate(() => { const h = window.__hall; const s = [h.JEWEL.stands[1].x - 1.7, 2.7, -20.9]; h.khephra.place(s); });
  await page.waitForFunction(() => document.getElementById('tour-line').textContent.includes('Jewelry Studio, where'), null, { timeout: 90000 });
  const line = await page.textContent('#tour-line');
  check(!/Step in\.|Doors close\./.test(line), 'tour line: ' + line);
  check((await page.textContent('#tour-read')) === 'Open the studio', 'tour offers "Open the studio"');
  await page.evaluate(() => { const g = window.__hall.state.glide; if (g) g.dur = 0.2; });
  await page.waitForFunction(() => !window.__hall.state.glide, null, { timeout: 60000 });
  await page.click('#tour-read');
  await waitOpen(true);
  check(true, '"Open the studio" opens the overlay');
  await page.click('#studio-back');
  await waitOpen(false);
  check(await page.evaluate(() => document.getElementById('tour').classList.contains('open') && document.getElementById('tour-yes').textContent === 'Next room'), 'the tour picks up again after the studio (Next room)');
  await page.evaluate(() => window.__hall.endTour());
}

check(errors.length === 0, 'no console errors' + (errors.length ? ':\n  ' + errors.join('\n  ') : ''));
check(bad.length === 0, 'no failed requests' + (bad.length ? ':\n  ' + bad.join('\n  ') : ''));
console.log(res.every(Boolean) ? 'ALL PASS' : 'SOME FAILED', `(${res.filter(Boolean).length}/${res.length})`);
await b.close(); server.close();
