// Headless check of DIRTTT NAP RADIO. Usage: node test-radio.mjs <url> <shotsDir> [tag]
import { createRequire } from 'node:module';
import { readdirSync, mkdirSync } from 'node:fs';
const require = createRequire('/workspace/work/gev/package.json');
const puppeteer = require('puppeteer-core');
const url = process.argv[2] || 'http://localhost:8790/index.html';
const shots = process.argv[3] || '/workspace/work/dnr-radio/shots';
const tag = process.argv[4] || 'after';
const mode = process.argv[5] || 'new'; // 'orig' = screenshot only
mkdirSync(shots, { recursive: true });
const base = '/workspace/work/chrome-hs/chrome-headless-shell';
const ver = readdirSync(base).find((d) => d.startsWith('linux'));
const exe = `${base}/${ver}/chrome-headless-shell-linux-arm64/chrome-headless-shell`;
let fails = 0;
const ok = (n, p, d = '') => { if (!p) fails++; console.log(`${p ? 'PASS' : 'FAIL'} ${n}${d ? ' - ' + d : ''}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: exe, args: ['--no-sandbox', '--disable-gpu'] });
const views = [
  { t: '390', vp: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true } },
  { t: '1280', vp: { width: 1280, height: 860 } },
];
for (const v of views) {
  const page = await browser.newPage();
  await page.setViewport(v.vp);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('requestfailed', (r) => { if (!r.url().includes('newsroom')) errors.push('reqfail ' + r.url()); });
  await page.goto(url, { waitUntil: 'networkidle0' });
  await sleep(600);
  await page.screenshot({ path: `${shots}/${tag}-${v.t}-top.png` });
  await page.evaluate(async () => { document.querySelectorAll('img').forEach((i) => i.loading = 'eager'); await new Promise((r) => setTimeout(r, 1500)); });
  await page.screenshot({ path: `${shots}/${tag}-${v.t}-full.png`, fullPage: true });
  if (mode === 'orig') { await page.close(); continue; }
  const P = `[${v.t}] `;
  const sw = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  ok(P + 'no horizontal scroll', sw[0] <= sw[1], sw.join(' vs '));
  // wide elements
  const wide = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1) && getComputedStyle(e).position !== 'fixed' && !e.closest('.overlay,.drawer'); }).slice(0, 5).map((e) => e.className || e.tagName));
  ok(P + 'no element past right edge', wide.length === 0, wide.join(','));
  // images loaded
  const imgs = await page.evaluate(async () => { const im = [...document.images]; im.forEach((i) => i.loading = 'eager'); await new Promise((r) => setTimeout(r, 1500)); return im.map((i) => [i.currentSrc.split('/').pop(), i.naturalWidth]); });
  ok(P + 'all images load', imgs.every((i) => i[1] > 0), JSON.stringify(imgs));
  // min font size of visible text
  const small = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && e.offsetParent !== null && parseFloat(getComputedStyle(e).fontSize) < 11).map((e) => e.textContent.trim().slice(0, 20) + ':' + getComputedStyle(e).fontSize));
  ok(P + 'no visible text under 11px', small.length === 0, small.slice(0, 5).join(' | '));
  // tap targets
  const tiny = await page.evaluate(() => [...document.querySelectorAll('main a, main button, header a, header button, footer a, input')].filter((e) => e.offsetParent !== null).map((e) => { const r = e.getBoundingClientRect(); return [e.textContent.trim().slice(0, 18) || e.getAttribute('aria-label'), Math.round(r.width), Math.round(r.height)]; }).filter((x) => x[1] < 44 || x[2] < 44));
  ok(P + 'tap targets >= 44px', tiny.length === 0, JSON.stringify(tiny));
  // links
  const links = await page.evaluate(() => [...document.querySelectorAll('a')].map((a) => a.getAttribute('href')));
  ok(P + 'no href="#" dead links', !links.includes('#') && links.every((h) => h && h !== ''), [...new Set(links)].join(' '));
  const anchors = await page.evaluate(() => [...document.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute('href')).filter((h) => !document.querySelector(h)));
  ok(P + 'every #anchor has a target', anchors.length === 0, anchors.join(','));
  // sticky header after scroll
  await page.evaluate(() => window.scrollTo(0, document.querySelector('#archive').offsetTop));
  await sleep(500);
  const hdr = await page.evaluate(() => { const r = document.querySelector('#siteHeader').getBoundingClientRect(); return [r.top, getComputedStyle(document.querySelector('#siteHeader')).position]; });
  ok(P + 'header sticks on scroll', hdr[0] === 0 && hdr[1] === 'sticky', JSON.stringify(hdr));
  if (v.t === '390') await page.screenshot({ path: `${shots}/${tag}-390-archive.png` });
  // menu
  await page.click('#menuBtn'); await sleep(500);
  let st = await page.evaluate(() => ({ open: document.querySelector('#deckOverlay').classList.contains('open'), exp: document.querySelector('#menuBtn').getAttribute('aria-expanded'), focus: document.activeElement.id, inert: document.querySelector('#main').hasAttribute('inert'), vis: getComputedStyle(document.querySelector('.slot')).opacity }));
  ok(P + 'menu opens, focus in, background inert', st.open && st.exp === 'true' && st.focus === 'closeBtn' && st.inert && st.vis === '1', JSON.stringify(st));
  await page.screenshot({ path: `${shots}/${tag}-${v.t}-menu.png` });
  // focus trap: tab many times
  for (let i = 0; i < 9; i++) await page.keyboard.press('Tab');
  const inMenu = await page.evaluate(() => !!document.activeElement.closest('#deckOverlay'));
  ok(P + 'focus trapped in menu', inMenu);
  await page.keyboard.press('Escape'); await sleep(400);
  st = await page.evaluate(() => ({ open: document.querySelector('#deckOverlay').classList.contains('open'), focus: document.activeElement.id, inert: document.querySelector('#main').hasAttribute('inert') }));
  ok(P + 'Esc closes menu and returns focus', !st.open && st.focus === 'menuBtn' && !st.inert, JSON.stringify(st));
  // menu links
  for (const h of ['#home', '#news', '#listen', '#archive']) {
    await page.click('#menuBtn'); await sleep(450);
    await page.click(`#deckOverlay a[href="${h}"]`); await sleep(900);
    const r = await page.evaluate((h) => ({ open: document.querySelector('#deckOverlay').classList.contains('open'), top: Math.round(document.querySelector(h).getBoundingClientRect().top), hash: location.hash }), h);
    ok(P + `menu link ${h} closes and scrolls`, !r.open && r.top < 140 && r.top > -40, JSON.stringify(r));
  }
  // archive drawer
  const cards = await page.$$('.archive-grid .tape-card');
  for (let i = 0; i < cards.length; i++) {
    await cards[i].evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await cards[i].click(); await sleep(500);
    const d = await page.evaluate(() => ({ open: document.querySelector('#drawer').classList.contains('open'), title: document.querySelector('#drawerTitle').textContent, soon: !document.querySelector('#drawerSoon').hidden, focus: document.activeElement.id }));
    ok(P + `tape ${i + 1} opens drawer`, d.open && d.title && d.soon && d.focus === 'drawerClose', JSON.stringify(d));
    if (i === 0) await page.screenshot({ path: `${shots}/${tag}-${v.t}-drawer.png` });
    if (i % 2) { await page.keyboard.press('Escape'); } else { await page.click('#drawerClose'); }
    await sleep(450);
    const c = await page.evaluate(() => ({ open: document.querySelector('#drawer').classList.contains('open'), focusCard: document.activeElement.classList.contains('tape-card') }));
    ok(P + `tape ${i + 1} drawer closes, focus back`, !c.open && c.focusCard, JSON.stringify(c));
  }
  // player no-stream state
  await page.evaluate(() => document.querySelector('#listen').scrollIntoView());
  await sleep(300);
  await page.click('#playButton'); await sleep(300);
  const p = await page.evaluate(() => ({ badge: document.querySelector('#statusBadge').dataset.state, text: document.querySelector('#statusText').textContent, msg: document.querySelector('#playerMsg').textContent, pressed: document.querySelector('#playButton').getAttribute('aria-pressed'), spinning: document.querySelector('#deck').classList.contains('is-playing') }));
  ok(P + 'no-stream: honest coming-soon state, no fake playing', p.badge === 'soon' && /coming soon/i.test(p.msg) && p.pressed === 'false' && !p.spinning, JSON.stringify(p));
  await page.click('#muteButton');
  const m = await page.evaluate(() => document.querySelector('#muteButton').getAttribute('aria-label'));
  ok(P + 'mute toggles', m === 'Unmute', m);
  await page.screenshot({ path: `${shots}/${tag}-${v.t}-player.png` });
  // header links (desktop) and hero buttons
  for (const sel of ['.hero-actions a[href="#listen"]', '.hero-actions a[href="#news"]', 'a.text-link[href="#archive"]', '.brand']) {
    const el = await page.$(sel); await el.evaluate((e) => e.scrollIntoView({ block: 'center' })); await el.click(); await sleep(900);
    const h = await el.evaluate((e) => e.getAttribute('href'));
    const top = await page.evaluate((h) => Math.round(document.querySelector(h).getBoundingClientRect().top), h);
    ok(P + `link ${h} lands`, top < 140 && top > -40, String(top));
  }
  ok(P + 'no console errors', errors.length === 0, errors.join(' | '));
  await page.close();
}
// reduced motion
const page = await browser.newPage();
await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
await page.goto(url, { waitUntil: 'networkidle0' });
const an = await page.evaluate(() => getComputedStyle(document.querySelector('.meter i')).animationName);
ok('reduced motion stops meter animation', an === 'none', an);
await browser.close();
console.log(fails ? `${fails} FAIL` : 'ALL PASS');
