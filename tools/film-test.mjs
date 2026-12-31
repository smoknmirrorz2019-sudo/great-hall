// Launch film test: first-visit overlay, Play (currentTime advances), Enter the Hall skip, localStorage return visit,
// "The Film" replay button, no JS errors, no horizontal scroll. Usage: node tools/film-test.mjs [width] [height] [touch]
// Serves dist/ under /great-hall/ with HTTP range support. FILM_SRC_OVERRIDE swaps the mp4 for a local file (for
// headless Chromium builds without H.264).
process.env.PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = '1';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const W = +(process.argv[2] || 1366), H = +(process.argv[3] || 768), touch = process.argv[4] === 'touch';
// phases keep each run short: a = first visit, play, skip, arrival; b = replay from the top bar; c = Enter the Hall + return visit
const phase = process.argv[5] || 'adbc';
const root = process.env.DIST || path.resolve('dist');
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.mp4': 'video/mp4', '.webm': 'video/webm', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.json': 'application/json', '.png': 'image/png' };
let filmRequests = 0;
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (!p.startsWith('/great-hall/')) { res.writeHead(404); return res.end(); }
  p = p.slice('/great-hall'.length); if (p.endsWith('/')) p += 'index.html';
  let f = path.join(root, p);
  if (p.includes('/film/great-hall-film.mp4')) { filmRequests++; if (process.env.FILM_SRC_OVERRIDE) f = process.env.FILM_SRC_OVERRIDE; }
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { console.log('404 ' + p); res.writeHead(404); return res.end(); }
  const size = fs.statSync(f).size, type = types[path.extname(f)] || 'application/octet-stream';
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  if (m) {
    const s = m[1] ? +m[1] : 0, e = m[2] ? +m[2] : size - 1;
    res.writeHead(206, { 'content-type': type, 'content-range': `bytes ${s}-${e}/${size}`, 'accept-ranges': 'bytes', 'content-length': e - s + 1 });
    return fs.createReadStream(f, { start: s, end: e }).pipe(res);
  }
  res.writeHead(200, { 'content-type': type, 'accept-ranges': 'bytes', 'content-length': size }); fs.createReadStream(f).pipe(res);
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/great-hall/`;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=user-gesture-required'] });
const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 });
const page = await ctx.newPage();
const errors = []; page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource: net::ERR_FAILED/.test(m.text())) errors.push('console: ' + m.text()); });
const out = (k, v) => console.log(`${W}x${H}${touch ? ' touch' : ''} | ${k}: ${v}`);
const shot = (n) => page.screenshot({ path: `/workspace/work/film-web/shots/${W}-${n}.png` });
fs.mkdirSync('/workspace/work/film-web/shots', { recursive: true });
const hscroll = () => page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth);

// a and c test the overlay on its own (film.js is a standalone script): the hall's 2.5 MB bundle is held back so a slow
// headless box does not block the main thread for a minute; d and b load the full hall.
const blockHall = async (on) => { if (on) await page.route(/assets\/main-.*\.js$/, (r) => r.abort()); else await page.unroute(/assets\/main-.*\.js$/); };
const fv = () => page.evaluate(() => window.__ghFilm.video);
if (phase.includes('a')) {
await blockHall(true);
await page.goto(base + (touch ? '' : '?q=low'), { waitUntil: 'commit' });
await page.waitForFunction(() => document.getElementById('film')?.classList.contains('on'), null, { timeout: 90000, polling: 500 });
out('overlay on first visit', await page.isVisible('#film .film-play') && await page.isVisible('#film .film-enter'));
out('codec h264', await page.evaluate(() => document.createElement('video').canPlayType('video/mp4; codecs="avc1.640028, mp4a.40.2"') || 'no'));
out('film requests before Play', filmRequests);
out('video preload attr', await page.getAttribute('#film video', 'preload'));
await page.waitForFunction(() => { const i = document.querySelector('#film .film-poster'); return i.complete && i.naturalWidth > 0; }, null, { timeout: 15000, polling: 250 });
out('poster loaded', true);
await shot('1-poster');
out('h-scroll px (poster)', await hscroll());
// Play
if (touch) await page.tap('#film .film-play'); else await page.click('#film .film-play');
await page.waitForFunction(() => window.__ghFilm.video.currentTime > 1.5, null, { timeout: 30000, polling: 250 }).catch(() => {});
const playState = await page.evaluate(() => { const v = window.__ghFilm.video; return { t: +v.currentTime.toFixed(2), paused: v.paused, muted: v.muted, err: v.error && v.error.code }; });
out('after Play', JSON.stringify(playState) + ` (film requests ${filmRequests})`);
await shot('2-playing');
out('h-scroll px (playing)', await hscroll());
// Skip while playing
if (touch) await page.tap('#film .film-skip'); else await page.click('#film .film-skip');
await page.waitForFunction(() => !document.getElementById('film').classList.contains('on'), null, { timeout: 15000, polling: 250 });
out('skip closes overlay', true);
out('localStorage gh.filmSeen', await page.evaluate(() => localStorage.getItem('gh.filmSeen')));
await blockHall(false);
}
if (phase.includes('d')) {
await page.goto(base + '?film=1' + (touch ? '' : '&q=low'), { waitUntil: 'commit' });
const t0 = Date.now();
await page.waitForFunction(() => window.__hall && document.getElementById('loader').classList.contains('gone'), null, { timeout: 100000, polling: 500 });
out('hall loaded; intro flight t (held while film open, runs after)', await page.evaluate(() => window.__hall.state.t.toFixed(3)));
await new Promise(r => setTimeout(r, 2500));
out('flight still held 2.5 s later, t', await page.evaluate(() => window.__hall.state.t.toFixed(3)));
await shot('3a-poster-over-loaded-hall');
if (touch) await page.tap('#film .film-enter'); else await page.click('#film .film-enter');
await page.waitForFunction(() => window.__hall.state.t > 0.01, null, { timeout: 40000, polling: 500 });
out('arrival flight resumed after film closed, t', await page.evaluate(() => window.__hall.state.t.toFixed(3)));
out('seconds to hall ready + checks', ((Date.now() - t0) / 1000).toFixed(0));
}
if (phase.includes('b') || phase.includes('m')) {
// Replay
await page.goto(base + '?film=0' + (touch ? '' : '&q=low'), { waitUntil: 'commit' });
await page.waitForFunction(() => window.__hall && window.__hall.state.mode !== undefined, null, { timeout: 90000, polling: 500 });
await page.evaluate(() => window.__hall.endIntro(true));
await page.waitForFunction(() => document.getElementById('topbar').classList.contains('on'), null, { timeout: 90000, polling: 500 });
out('film overlay hidden with ?film=0', await page.evaluate(() => !window.__ghFilm.isOpen()));
out('topbar film button visible', await page.isVisible('#film-btn'));
out('h-scroll px (hall)', await hscroll());
const tb = await page.evaluate(() => { const a = document.querySelector('.mark').getBoundingClientRect(), t = document.getElementById('topbar').getBoundingClientRect(); return { markRight: Math.round(a.right), topbarLeft: Math.round(t.left), topbarRight: Math.round(t.right), overlap: a.right > t.left && a.bottom > t.top }; });
out('brand/topbar layout', JSON.stringify(tb));
await page.screenshot({ path: `/workspace/work/film-web/shots/${W}-3-topbar.png`, clip: { x: 0, y: 0, width: W, height: 90 } });
if (!phase.includes('m')) {
if (touch) await page.tap('#film-btn'); else await page.click('#film-btn');
await page.waitForFunction(() => window.__ghFilm.video.currentTime > 1.0, null, { timeout: 30000, polling: 250 }).catch(() => {});
out('replay', JSON.stringify(await page.evaluate(() => { const v = window.__ghFilm.video; return { open: window.__ghFilm.isOpen(), t: +v.currentTime.toFixed(2), paused: v.paused, hallRendering: window.__hall.app.autoRender }; })));

await page.keyboard.press('Escape');
await page.waitForFunction(() => !window.__ghFilm.isOpen(), null, { timeout: 15000, polling: 250 });
out('Escape closes replay; hall rendering again', await page.evaluate(() => window.__hall.app.autoRender));
}
if (phase.includes('m')) {
// replay from the Rooms menu entry
if (touch) await page.tap('#rooms-btn'); else await page.click('#rooms-btn');
await page.waitForFunction(() => document.getElementById('rooms').classList.contains('open'), null, { timeout: 15000, polling: 250 });
if (touch) await page.tap('#film-menu-btn'); else await page.click('#film-menu-btn');
await page.waitForFunction(() => window.__ghFilm.isOpen() && window.__ghFilm.video.currentTime > 0.5, null, { timeout: 30000, polling: 250 }).catch(() => {});
out('replay from Rooms menu', JSON.stringify(await page.evaluate(() => ({ open: window.__ghFilm.isOpen(), t: +window.__ghFilm.video.currentTime.toFixed(2), roomsClosed: !document.getElementById('rooms').classList.contains('open') }))));
if (touch) await page.tap('#film .film-skip'); else await page.click('#film .film-skip');
await page.waitForFunction(() => !window.__ghFilm.isOpen() && window.__hall.app.autoRender, null, { timeout: 15000, polling: 250 });
out('skip from replay returns to the hall', true);
}
}
if (phase.includes('e')) {
// the film ending on its own fades into the hall
await blockHall(true);
await page.goto(base + '?film=1&q=low', { waitUntil: 'commit' });
await page.waitForFunction(() => document.getElementById('film')?.classList.contains('on'), null, { timeout: 30000, polling: 250 });
await page.click('#film .film-play');
await page.waitForFunction(() => window.__ghFilm.video.currentTime > 0.5, null, { timeout: 20000, polling: 250 });
await page.evaluate(() => { window.__ghFilm.video.currentTime = 30.8; });
await page.waitForFunction(() => !window.__ghFilm.isOpen(), null, { timeout: 20000, polling: 250 });
out('film end closes overlay', true);
await blockHall(false);
}
if (phase.includes('c')) {
await blockHall(true);
// Enter the Hall from poster (force overlay), then return visit
await page.goto(base + '?film=1' + (touch ? '' : '&q=low'), { waitUntil: 'commit' });
await page.waitForFunction(() => document.getElementById('film')?.classList.contains('on'), null, { timeout: 90000, polling: 500 });
if (touch) await page.tap('#film .film-enter'); else await page.click('#film .film-enter');
await page.waitForFunction(() => !document.getElementById('film').classList.contains('on'), null, { timeout: 15000, polling: 250 });
out('Enter the Hall (poster) closes overlay', true);
await page.goto(base + (touch ? '' : '?q=low'), { waitUntil: 'commit' });
await page.waitForFunction(() => window.__ghFilm, null, { timeout: 30000, polling: 250 });
out('return visit shows overlay (want false)', await page.evaluate(() => window.__ghFilm.firstShown || window.__ghFilm.isOpen()));
await blockHall(false);
}
out('ERRORS', errors.length ? '\n  ' + errors.join('\n  ') : 'none');
await b.close(); server.close();
