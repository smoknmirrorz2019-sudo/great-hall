// Local test for the Menfinity Suits wing (Menfinity Suits — Quantum Fusion).
// Serves dist/ under /ipfs/hash/ so every relative URL is exercised from an IPFS-style subpath.
// Checks, in headless Chromium at desktop 1440x900 and phone 390x844:
//   - the hall still loads with zero console errors; the Menfinity portal, sign and Rooms entry exist
//   - the Menfinity page loads directly and inside the hall overlay (through the Rooms menu, through the door
//     function and through ?room=menfinity), and Back to the Hall / Escape close it again
//   - the page carries the exact 25 proposed design names, 5 collections + taglines, and the F-01 sheet sections;
//     the collection filter works; no banned copy, no prices/cart/wallet, no external requests, no horizontal overflow
//   - the no-WebGL fallback still offers a route into the Menfinity wing
// Usage: node tools/menfinity-test.mjs [outdir] [mode: full|page]
process.env.PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = '1';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const out = path.resolve(process.argv[2] || 'menfinity-shots');
const mode = process.argv[3] || 'full';
const root = path.resolve('dist');
fs.mkdirSync(out, { recursive: true });

const EXPECTED = [
  ['F-01', 'The Sovereign'], ['F-02', 'The Quantum Double'], ['F-03', 'The Ivory Standard'], ['F-04', 'The Afterdark'], ['F-05', 'The Ascendant'],
  ['NF-01', 'The Weekender'], ['NF-02', 'The Modernist'], ['NF-03', 'The Connoisseur'], ['NF-04', 'The Architect'], ['NF-05', 'The Socialite'],
  ['L-01', 'The Residence'], ['L-02', 'The Nomad'], ['L-03', 'The Cloud Nine'], ['L-04', 'The Retreat'], ['L-05', 'The Velocity'],
  ['S-01', 'The Velocity Pro'], ['S-02', 'The Gentleman Golfer'], ['S-03', 'The Sprint'], ['S-04', 'The Court'], ['S-05', 'The Apex'],
  ['B-01', 'The Midnight'], ['B-02', 'The Marquis'], ['B-03', 'The Afterglow'], ['B-04', 'The Sanctuary'], ['B-05', 'The Private Reserve']
];
const EXPECTED_COLLECTIONS = [
  ['FORMAL', 'The Art of Distinction'], ['NON-FORMAL', 'Refined Everyday Dressing'], ['LEISURE', 'Elevated Comfort'],
  ['SPORTS', 'Performance Meets Elegance'], ['BOUDOIR', 'The Private Art of Dressing']
];
const SHEET_HEADS = ['Design vision', 'A · Sovereign Jacket', 'B · Sovereign Waistcoat', 'C · Sovereign Cargo Trouser', 'Signature construction', 'Fabric direction', 'Colourways (proposed)', 'Hardware & details', 'Fit architecture', 'Styling & campaign direction', '3D development brief', 'Prototype QC checklist', 'Approval record'];

const results = [];
function check(name, pass, detail = '') {
  results.push({ name, pass: !!pass, detail: String(detail).slice(0, 400) });
  console.log((pass ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + String(detail).slice(0, 240) : ''));
}

const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp4': 'video/mp4', '.webm': 'video/webm', '.wasm': 'application/wasm', '.hdr': 'application/octet-stream' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (!p.startsWith('/ipfs/hash/')) { res.writeHead(404); return res.end('nf'); }
  p = p.slice('/ipfs/hash'.length); if (p === '/' || p === '') p = '/index.html';
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(0);
const port = server.address().port;
const base = `http://127.0.0.1:${port}/ipfs/hash/`;
console.log('serving', root, 'at', base);

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog', '--disable-features=GpuWatchdog'] });

function watch(page, label) {
  const w = { label, errors: [], failed: [], external: [] };
  page.on('console', (m) => { if (m.type() === 'error') w.errors.push(m.text().slice(0, 300)); });
  page.on('pageerror', (e) => w.errors.push('[pageerror] ' + String(e.message).slice(0, 300)));
  page.on('requestfailed', (r) => w.failed.push(r.url()));
  page.on('response', (r) => { if (r.status() >= 400) w.failed.push(r.status() + ' ' + r.url()); });
  page.on('request', (r) => { if (!r.url().startsWith(`http://127.0.0.1:${port}/`) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) w.external.push(r.url()); });
  return w;
}

async function readPage(page) {
  return page.evaluate(() => ({
    title: document.title,
    h1: (document.querySelector('h1') ? document.querySelector('h1').innerText : '').replace(/\s+/g, ' ').trim(),
    embedded: document.documentElement.classList.contains('embedded'),
    scrollW: document.documentElement.scrollWidth,
    innerW: window.innerWidth,
    bodyText: document.body.innerText,
    codes: Array.from(document.querySelectorAll('.design .d-code')).map((n) => n.textContent.trim()),
    names: Array.from(document.querySelectorAll('.design .d-name')).map((n) => n.textContent.trim()),
    collections: Array.from(document.querySelectorAll('.collection .col-name')).map((n) => n.textContent.trim()),
    tags: Array.from(document.querySelectorAll('.collection .col-tag')).map((n) => n.textContent.trim()),
    heroes: Array.from(document.querySelectorAll('.design.is-hero .d-code')).map((n) => n.textContent.trim()),
    sheetHeads: Array.from(document.querySelectorAll('.sheet-sec h4')).map((n) => n.textContent.replace(/\s+/g, ' ').replace(/^\d+\s+/, '').trim()),
    checkCount: document.querySelectorAll('.checklist li').length,
    recordRows: document.querySelectorAll('.record tbody tr').length,
    wmRect: (() => { const r = document.querySelector('.wm-main').getBoundingClientRect(); return { left: r.left, right: r.right }; })(),
    links: Array.from(document.querySelectorAll('a[href]')).map((a) => a.getAttribute('href')),
    toHallDisplay: (() => { const a = document.querySelector('.foot .to-hall'); return a ? getComputedStyle(a).display : 'missing'; })()
  }));
}

function checkPageInfo(info, label) {
  check(`${label}: title + h1`, /Menfinity Suits/.test(info.title) && /MENFINITY SUITS/.test(info.h1) && /QUANTUM FUSION/.test(info.h1), info.title + ' | ' + info.h1);
  check(`${label}: tagline + status`, info.bodyText.includes('Heritage Reimagined. Future Redefined.') && /PROPOSED/.test(info.bodyText) && /awaiting Marshall/.test(info.bodyText), '');
  const codesOk = EXPECTED.every(([c], i) => info.codes[i] === c);
  const namesOk = EXPECTED.every(([, n], i) => info.names[i] === n);
  check(`${label}: 25 designs with exact codes`, info.codes.length === 25 && codesOk, info.codes.length + ' codes');
  check(`${label}: 25 designs with exact names`, info.names.length === 25 && namesOk, info.names.length + ' names' + (namesOk ? '' : ' | ' + info.names.join(' / ')));
  const colOk = EXPECTED_COLLECTIONS.every(([n, t], i) => info.collections[i] === n && info.tags[i] === t);
  check(`${label}: 5 collections + taglines`, info.collections.length === 5 && colOk, info.collections.join(' / ') + ' | ' + info.tags.join(' / '));
  check(`${label}: 5 proposed hero concepts`, info.heroes.join(',') === 'F-01,NF-02,L-01,S-01,B-01', info.heroes.join(','));
  const headsOk = SHEET_HEADS.every((h, i) => (info.sheetHeads[i] || '').includes(h));
  check(`${label}: F-01 sheet sections (13)`, headsOk && info.sheetHeads.length === 13, info.sheetHeads.length + ': ' + info.sheetHeads.join(' | '));
  check(`${label}: F-01 QC checklist 10 items, approval record 10 rows`, info.checkCount === 10 && info.recordRows === 10, info.checkCount + '/' + info.recordRows);
  check(`${label}: no banned copy, no shop/wallet/prices`, !/SMOK-O-MITE/i.test(info.bodyText) && !/\bStep in\./i.test(info.bodyText) && !/Doors close\./i.test(info.bodyText) && !/\$\s?\d/.test(info.bodyText) && !/add to cart|buy now|connect wallet|checkout/i.test(info.bodyText), '');
  check(`${label}: no horizontal overflow`, info.scrollW <= info.innerW, `scrollWidth ${info.scrollW} vs ${info.innerW}`);
  check(`${label}: wordmark fits viewport`, info.wmRect.left >= 0 && info.wmRect.right <= info.innerW + 1, `${Math.round(info.wmRect.left)}..${Math.round(info.wmRect.right)} of ${info.innerW}`);
  const badExt = info.links.filter((h) => /^(https?:)?\/\//i.test(h));
  check(`${label}: all links relative`, badExt.length === 0, badExt.join(','));
}

async function waitHall(page, timeout = 240000) {
  await page.waitForFunction(() => window.__hall && document.getElementById('loader') && document.getElementById('loader').classList.contains('gone'), null, { timeout, polling: 500 });
}

// full-page screenshots on a very tall page (the phone layout is ~20,700 px) can exceed Chromium's capture limit:
// fall back to viewport-sized parts that scroll down the page, then scroll back to the top
async function safeFull(page, file) {
  try { await page.screenshot({ path: file, fullPage: true, animations: 'disabled', timeout: 90000 }); return 'full'; }
  catch (e) {
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    const vh = await page.evaluate(() => window.innerHeight);
    let i = 0;
    for (let y = 0; y < h && i < 14; y += vh) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y);
      await page.waitForTimeout(200);
      await page.screenshot({ path: file.replace(/\.png$/, `-part${String(++i).padStart(2, '0')}.png`) });
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    return 'parts:' + i + ' (fullPage capture failed: ' + String(e.message || e).slice(0, 80) + ')';
  }
}
async function shotAt(page, selector, file) {
  await page.evaluate((sel) => { const el = document.querySelector(sel); if (el) el.scrollIntoView({ block: 'start', behavior: 'instant' }); }, selector);
  await page.waitForTimeout(350);
  await page.screenshot({ path: file });
}

// ============================================================ A. direct page, desktop
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.setDefaultTimeout(120000);
  const w = watch(page, 'direct-desktop');
  const resp = await page.goto(base + 'menfinity/', { waitUntil: 'load' });
  await page.waitForSelector('h1.wordmark');
  check('direct desktop: HTTP 200', resp && resp.status() === 200, resp && resp.status());
  const info = await readPage(page);
  checkPageInfo(info, 'direct desktop');
  check('direct desktop: not embedded, Back to the Great Hall visible', !info.embedded && info.toHallDisplay !== 'none', `embedded=${info.embedded} display=${info.toHallDisplay}`);
  const wmSize = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.wm-main')).fontSize));
  check('direct desktop: wordmark display size', wmSize >= 80, wmSize + 'px');
  await page.screenshot({ path: path.join(out, 'after-menfinity-desktop-hero.png') });
  await shotAt(page, '#collections', path.join(out, 'after-menfinity-desktop-collections.png'));
  await shotAt(page, '#sovereign', path.join(out, 'after-menfinity-desktop-sovereign-top.png'));
  await page.evaluate(() => { document.querySelector('[aria-labelledby="s-qc"]').scrollIntoView({ block: 'start', behavior: 'instant' }); });
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(out, 'after-menfinity-desktop-sovereign-qc.png') });
  await shotAt(page, '#roadmap', path.join(out, 'after-menfinity-desktop-roadmap.png'));
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  const fullMode = await safeFull(page, path.join(out, 'after-menfinity-desktop-full.png'));
  console.log('desktop full-page capture:', fullMode);

  // filter works + keyboard
  const before = await page.evaluate(() => ({ vis: document.querySelectorAll('.collection:not([hidden]) .design').length }));
  await page.click('.filter .chip[data-filter="sports"]');
  const sports = await page.evaluate(() => ({
    visibleCols: Array.from(document.querySelectorAll('.collection:not([hidden])')).map((c) => c.dataset.collection),
    visibleDesigns: document.querySelectorAll('.collection:not([hidden]) .design').length,
    pressed: Array.from(document.querySelectorAll('.chip[aria-pressed="true"]')).map((c) => c.dataset.filter),
    status: document.getElementById('filter-status').textContent
  }));
  check('direct desktop: filter Sports → 1 collection / 5 designs', sports.visibleCols.join(',') === 'sports' && sports.visibleDesigns === 5 && sports.pressed.join(',') === 'sports', JSON.stringify(sports));
  await page.focus('.chip[data-filter="sports"]');
  await page.keyboard.press('ArrowRight');
  const focused = await page.evaluate(() => document.activeElement && document.activeElement.dataset.filter);
  check('direct desktop: arrow keys move between filter chips', focused === 'boudoir', focused);
  await page.keyboard.press('Home');
  await page.keyboard.press('Enter');
  const allBack = await page.evaluate(() => ({ vis: document.querySelectorAll('.collection:not([hidden]) .design').length, pressed: document.querySelectorAll('.chip[aria-pressed="true"]').length }));
  check('direct desktop: filter All restores 25 designs', allBack.vis === 25 && allBack.pressed === 1, JSON.stringify(allBack));
  check('direct desktop: all 25 visible initially', before.vis === 25, before.vis);

  // skip link + anchor nav
  const skip = await page.evaluate(() => { const a = document.querySelector('.skip'); return a ? a.getAttribute('href') : null; });
  check('direct desktop: skip link to #main', skip === '#main', skip);

  // in/out: Back to the Great Hall link → hall
  await page.click('.foot .to-hall');
  await waitHall(page);
  const onHall = await page.evaluate(() => ({ url: location.href, hall: !!window.__hall, canvas: !!document.getElementById('app') }));
  check('out navigation: Back to the Great Hall opens the hall', onHall.hall && /\/ipfs\/hash\/$/.test(onHall.url), onHall.url);
  await page.screenshot({ path: path.join(out, 'after-hall-desktop.png') });
  check('direct desktop: no console errors', w.errors.length === 0, w.errors.join(' | '));
  check('direct desktop: no failed requests / 404s', w.failed.length === 0, w.failed.join(' | '));
  check('direct desktop: no external requests', w.external.length === 0, w.external.join(' | '));
  await page.close();
}

if (mode !== 'page') {
  // ============================================================ B. hall → menfinity → hall, desktop
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.setDefaultTimeout(240000);
    const w = watch(page, 'hall-desktop');
    const t0 = Date.now();
    await page.goto(base + '?q=low', { waitUntil: 'domcontentloaded' });
    await waitHall(page);
    console.log('hall ready after', ((Date.now() - t0) / 1000).toFixed(1), 's');
    await page.evaluate(() => { window.__hall.endIntro(false); });
    const portal = await page.evaluate(() => {
      const h = window.__hall;
      const p = h.PORTALS.find((o) => o.id === 'menfinity');
      return p ? { side: p.side, z: p.z, name: p.name, href: p.href, hasSign: !!p.root.findByName('menfinitySign'), count: h.PORTALS.length } : null;
    });
    check('hall desktop: Menfinity portal exists on the west wall (z -15.5) with its sign', !!portal && portal.side === -1 && portal.z === -15.5 && portal.hasSign, JSON.stringify(portal));
    await new Promise((r) => setTimeout(r, 1500));

    // Rooms menu entry
    await page.click('#rooms-btn');
    await page.waitForSelector('#rooms.open');
    const rooms = await page.evaluate(() => Array.from(document.querySelectorAll('#room-list button')).map((b) => b.textContent.trim()));
    check('hall desktop: Rooms menu lists Menfinity Suites', rooms.includes('Menfinity Suites — Quantum Fusion'), rooms.join(' / '));
    await page.screenshot({ path: path.join(out, 'after-hall-rooms-menu-desktop.png') });
    await page.click('#room-list button:has-text("Menfinity Suites")');
    await page.waitForSelector('#studio.open', { timeout: 60000 });
    const frameEl = await page.waitForSelector('#studio iframe');
    const frame = await frameEl.contentFrame();
    await frame.waitForSelector('h1.wordmark', { timeout: 60000 });
    check('hall desktop: overlay iframe points at menfinity/ (relative)', /\/ipfs\/hash\/menfinity\/$/.test(frame.url()), frame.url());
    const overlayInfo = await frame.evaluate(() => ({
      h1: document.querySelector('h1').innerText.replace(/\s+/g, ' ').trim(),
      designs: document.querySelectorAll('.design').length,
      embedded: document.documentElement.classList.contains('embedded'),
      toHall: getComputedStyle(document.querySelector('.foot .to-hall')).display,
      embeddedNote: getComputedStyle(document.querySelector('.embedded-note')).display
    }));
    check('hall desktop: overlay loads the Menfinity page inside the iframe', /MENFINITY SUITS/.test(overlayInfo.h1) && overlayInfo.designs === 25, JSON.stringify(overlayInfo));
    check('hall desktop: embedded mode hides the in-frame hall link and shows the bar hint', overlayInfo.embedded && overlayInfo.toHall === 'none' && overlayInfo.embeddedNote !== 'none', JSON.stringify(overlayInfo));
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(out, 'after-hall-menfinity-overlay-desktop.png') });
    // Escape closes the overlay
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.getElementById('studio').classList.contains('open'), null, { timeout: 15000 });
    const closed = await page.evaluate(() => ({ open: document.getElementById('studio').classList.contains('open'), iframe: !!document.querySelector('#studio iframe') }));
    check('hall desktop: Escape closes the overlay and unloads the iframe', !closed.open && !closed.iframe, JSON.stringify(closed));

    // door function (same path as clicking the portal / walking in) then the overlay's Back to the Hall button
    await page.waitForTimeout(1200);
    await page.evaluate(() => { window.__hall.openMenfinity(); });
    await page.waitForSelector('#studio.open', { timeout: 60000 });
    const frameEl2 = await page.waitForSelector('#studio iframe');
    const frame2 = await frameEl2.contentFrame();
    await frame2.waitForSelector('h1.wordmark', { timeout: 60000 });
    check('hall desktop: door path openMenfinity() opens the overlay', true, 'opened');
    await page.click('#studio-back');
    await page.waitForFunction(() => !document.getElementById('studio').classList.contains('open'), null, { timeout: 15000 });
    const framesBefore = await page.evaluate(() => window.__hall.app.frame);
    await page.waitForFunction((f) => window.__hall.app.frame > f + 2, framesBefore, { timeout: 60000, polling: 500 });
    check('hall desktop: Back to the Hall button closes the overlay and the hall renders again', true, 'frames continue');

    // deep link ?room=menfinity
    const deep = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    deep.setDefaultTimeout(240000);
    const wd = watch(deep, 'hall-deeplink');
    await deep.goto(base + '?q=low&room=menfinity', { waitUntil: 'domcontentloaded' });
    await deep.waitForSelector('#studio.open', { timeout: 120000 });
    const deepFrameEl = await deep.waitForSelector('#studio iframe');
    const deepFrame = await deepFrameEl.contentFrame();
    await deepFrame.waitForSelector('h1.wordmark', { timeout: 60000 });
    check('hall desktop: ?room=menfinity deep link opens the wing directly', /\/menfinity\/$/.test(deepFrame.url()), deepFrame.url());
    await deep.close().catch(() => {});

    check('hall desktop: zero console errors across hall routes', w.errors.length === 0, w.errors.join(' | '));
    check('hall desktop: no failed requests / 404s', w.failed.length === 0, w.failed.join(' | '));
    check('hall desktop: no external requests', w.external.length === 0, w.external.join(' | '));
    await page.close();
  }

  // ============================================================ C. phone 390x844
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
    page.setDefaultTimeout(240000);
    const w = watch(page, 'phone');
    await page.goto(base + '?q=low', { waitUntil: 'domcontentloaded' });
    await waitHall(page);
    await page.evaluate(() => { window.__hall.endIntro(false); });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(out, 'after-hall-phone.png') });
    await page.tap('#rooms-btn');
    await page.waitForSelector('#rooms.open');
    await page.screenshot({ path: path.join(out, 'after-hall-rooms-menu-phone.png') });
    const rooms = await page.evaluate(() => Array.from(document.querySelectorAll('#room-list button')).map((b) => b.textContent.trim()));
    check('hall phone: Rooms menu lists Menfinity Suites', rooms.includes('Menfinity Suites — Quantum Fusion'), rooms.join(' / '));
    await page.tap('#room-list button:has-text("Menfinity Suites")');
    await page.waitForSelector('#studio.open', { timeout: 60000 });
    const frameEl = await page.waitForSelector('#studio iframe');
    const frame = await frameEl.contentFrame();
    await frame.waitForSelector('h1.wordmark', { timeout: 60000 });
    const pinfo = await frame.evaluate(() => ({ h1: document.querySelector('h1').innerText.replace(/\s+/g, ' ').trim(), designs: document.querySelectorAll('.design').length, scrollW: document.documentElement.scrollWidth, innerW: innerWidth }));
    check('hall phone: Menfinity opens in the overlay iframe', /MENFINITY SUITS/.test(pinfo.h1) && pinfo.designs === 25, JSON.stringify(pinfo));
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(out, 'after-hall-menfinity-overlay-phone.png') });
    await page.tap('#studio-back');
    await page.waitForFunction(() => !document.getElementById('studio').classList.contains('open'), null, { timeout: 15000 });
    check('hall phone: Back to the Hall button closes the overlay', true, '');

    // direct phone page
    const p2 = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
    p2.setDefaultTimeout(120000);
    const w2 = watch(p2, 'phone-direct');
    await p2.goto(base + 'menfinity/', { waitUntil: 'load' });
    await p2.waitForSelector('h1.wordmark');
    const info = await readPage(p2);
    checkPageInfo(info, 'phone direct');
    check('phone direct: not embedded, Back to the Great Hall visible', !info.embedded && info.toHallDisplay !== 'none', `display=${info.toHallDisplay}`);
    const wmSize = await p2.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.wm-main')).fontSize));
    check('phone direct: wordmark size scaled for 390px', wmSize >= 24 && wmSize <= 56, wmSize + 'px');
    const chipsFit = await p2.evaluate(() => Array.from(document.querySelectorAll('.chip')).every((c) => c.getBoundingClientRect().right <= innerWidth));
    check('phone direct: filter chips fit the viewport', chipsFit, '');
    await p2.screenshot({ path: path.join(out, 'after-menfinity-phone-hero.png') });
    await p2.screenshot({ path: path.join(out, 'after-menfinity-phone-full.png'), fullPage: true });
    // filter works with touch
    await p2.tap('.chip[data-filter="boudoir"]');
    const b = await p2.evaluate(() => document.querySelectorAll('.collection:not([hidden]) .design').length);
    check('phone direct: filter works on touch', b === 5, b);
    check('phone direct: zero console errors', w2.errors.length === 0, w2.errors.join(' | '));
    check('phone direct: no failed requests', w2.failed.length === 0, w2.failed.join(' | '));
    check('phone direct: no external requests', w2.external.length === 0, w2.external.join(' | '));
    check('hall phone: zero console errors', w.errors.length === 0, w.errors.join(' | '));
    await p2.close();
    await page.close();
  }

  // ============================================================ D. no-WebGL fallback still routes into Menfinity
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.setDefaultTimeout(60000);
    await page.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        if (typeof type === 'string' && type.toLowerCase().includes('webgl')) return null;
        return orig.call(this, type, ...rest);
      };
    });
    await page.goto(base + '?q=low', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#loader .fatal-link', { timeout: 30000 });
    const fb = await page.evaluate(() => ({ text: (document.querySelector('#loader .fatal-link') || {}).textContent, href: (document.querySelector('#loader .fatal-link') || {}).getAttribute('href'), msg: document.querySelector('#loader .l-text').textContent }));
    check('no-WebGL fallback: fatal state offers the Menfinity route', /Menfinity/.test(fb.text || '') && fb.href === 'menfinity/', JSON.stringify(fb));
    await page.screenshot({ path: path.join(out, 'after-hall-nowebgl-fallback.png') });
    await page.click('#loader .fatal-link');
    await page.waitForSelector('h1.wordmark', { timeout: 30000 });
    const info = await readPage(page);
    check('no-WebGL fallback: link lands on the full Menfinity page', info.names.length === 25 && /\/menfinity\/$/.test(page.url()), page.url());
    await page.close();
  }
}

await browser.close();
server.close();
const passed = results.filter((r) => r.pass).length;
const failed = results.filter((r) => !r.pass);
fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify({ when: new Date().toISOString(), passed, failed: failed.length, results }, null, 2));
console.log(`\n${passed}/${results.length} checks passed` + (failed.length ? ` — FAILED: ${failed.map((f) => f.name).join('; ')}` : ''));
process.exit(failed.length ? 1 : 0);
