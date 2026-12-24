// Browser check for the Slim edition, served locally from dist-slim/ with a headless Chromium.
// Run `python3 -m http.server 4173 --bind 127.0.0.1` from the repo root first.
// Two passes: (online) the web2 twin is reachable, so streamed rooms fill in; (blocked) every request to
// the twin is aborted, so only the sealed core can load. It records requested local/remote files, page
// errors, console errors and the observed room/fleet/organ state, and writes docs/size-audit/slim-routes.json.
import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

const ORIGIN_HOST = 'smoknmirrorz2019-sudo.github.io';
const root = 'dist-slim';
const base = 'http://127.0.0.1:4173';
const routes = ['hall', 'corridor', 'dynasty', 'radio', 'terminal', 'tokenlab', 'founder', 'casbah', 'rotunda', 'organ', 'tech', 'hangar', 'studio-alley', 'stage', 'newsroom'];
const shotRoutes = ['hall', 'casbah', 'founder', 'organ', 'hangar'];
await fs.mkdir('shots', { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(), headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const out = { edition: 'slim', root, origin: `https://${ORIGIN_HOST}/great-hall/`, generatedAt: new Date().toISOString(), modes: {} };

async function guard(context, mode) {
  if (mode === 'blocked') await context.route(`https://${ORIGIN_HOST}/**`, (r) => r.abort('blockedbyclient'));
}

async function visit(mode, route) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await guard(context, mode);
  const page = await context.newPage();
  const local = new Map(), remote = new Map(), remoteFailed = [], errors = [], consoleErrors = [];
  page.on('response', async (res) => {
    const url = new URL(res.url());
    if (url.pathname.startsWith(`/${root}/`)) {
      const rel = decodeURIComponent(url.pathname.slice(root.length + 2)) || 'index.html';
      const file = rel.endsWith('/') ? rel + 'index.html' : rel;
      const st = await fs.stat(path.join(root, file)).catch(() => null);
      if (res.status() >= 400) errors.push(`${res.status()} ${rel}`);
      else if (st?.isFile()) local.set(file, st.size);
    } else if (url.hostname === ORIGIN_HOST) {
      if (res.status() >= 400) remoteFailed.push(`${res.status()} ${url.pathname}`);
      else remote.set(url.pathname, (remote.get(url.pathname) || 0) + 1);
    }
  });
  page.on('requestfailed', (r) => { try { const u = new URL(r.url()); if (u.hostname === ORIGIN_HOST) remoteFailed.push(`${u.pathname} ${r.failure()?.errorText || 'failed'}`); } catch {} });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text().slice(0, 300)); });
  const url = route === 'newsroom' ? 'newsroom/' : route === 'stage' ? 'studio-alley/?stage=1' : `?room=${route}&q=${route === 'organ' ? 'high' : 'low'}&intro=0`;
  await page.goto(`${base}/${root}/${url}`, { waitUntil: 'load', timeout: 120000 });
  const simple = ['stage', 'newsroom'].includes(route);
  if (!simple) await page.waitForFunction(() => !!window.__hall, null, { timeout: 180000, polling: 100 });
  if (!simple) await page.evaluate(() => { window.__hall.app.autoRender = false; });
  await page.waitForTimeout(route === 'hangar' ? 12000 : route === 'organ' ? 9000 : 3000);
  if (!simple) {
    await page.waitForFunction(() => { const h = window.__hall; return h.hq.art.pending() + h.casbah.art.pending() + h.organ.art.pending() + h.hangar.fleet.pending() === 0; }, null, { timeout: 180000, polling: 300 });
    await page.evaluate(() => { window.__hall.app.renderNextFrame = true; });
    await page.waitForTimeout(1500);
  }
  if (shotRoutes.includes(route)) await page.screenshot({ path: `shots/slim-${mode}-${route}.png`, timeout: 120000 });
  const state = await page.evaluate(() => {
    const h = window.__hall; if (!h) return {};
    return {
      room: h.room(),
      fleet: h.hangar?.fleet ? { total: h.hangar.fleet.total, loaded: h.hangar.fleet.loaded(), failed: h.hangar.fleet.failed() } : null,
      organ: { live: h.organ.art.live(), loaded: h.organ.art.loaded(), pending: h.organ.art.pending(), failed: h.organ.art.failed() },
      hqArt: { failed: h.hq.art.failed() }, casbahArt: { failed: h.casbah.art.failed() },
      jewelry: h.JEWEL ? { loaded: h.JEWEL.loaded, failed: h.JEWEL.failed, pending: h.JEWEL.pending } : null,
    };
  });
  const row = {
    mode, route, localBytes: [...local.values()].reduce((a, b) => a + b, 0), localRequests: [...local.keys()].sort(),
    remoteRequests: [...remote.keys()].sort(), remoteFailed: [...new Set(remoteFailed)].sort(), errors, consoleErrors, state,
  };
  console.log(mode, route, row.localBytes, 'remote', row.remoteRequests.length, 'remoteFailed', row.remoteFailed.length, 'errors', row.errors.length, 'consoleErr', row.consoleErrors.length, JSON.stringify(state));
  await context.close();
  return row;
}

async function jewelryProbe(mode) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await guard(context, mode);
  const page = await context.newPage();
  const errors = [], consoleErrors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text().slice(0, 300)); });
  await page.goto(`${base}/${root}/?room=jewelry&q=high&intro=0`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => !!window.__hall, null, { timeout: 180000, polling: 100 });
  await page.evaluate(() => { window.__hall.app.autoRender = false; });
  await page.waitForFunction(() => !!document.querySelector('#studio iframe'), null, { timeout: 60000, polling: 200 }).catch(() => {});
  const read = () => page.evaluate(() => {
    const f = document.querySelector('#studio iframe');
    try {
      const d = f.contentDocument;
      const l = d.getElementById('loading');
      const c = d.getElementById('c3d');
      return { iframe: !!f, loadingText: l ? l.textContent.trim().slice(0, 160) : null, loadingHidden: l ? (l.hidden || l.classList.contains('gone') || getComputedStyle(l).display === 'none') : null, canvasWidth: c ? c.width : null, base: d.baseURI };
    } catch (e) { return { iframe: !!f, error: String(e) }; }
  });
  let state;
  if (mode === 'online') {
    await page.waitForFunction(() => { try { const d = document.querySelector('#studio iframe')?.contentDocument; const l = d?.getElementById('loading'); return !l || l.hidden || l.classList.contains('gone') || getComputedStyle(l).display === 'none'; } catch { return false; } }, null, { timeout: 90000, polling: 500 }).catch(() => {});
    state = await read();
  } else {
    await page.waitForTimeout(11000);
    state = await read();
  }
  const row = { mode, probe: 'jewelry-studio iframe', errors, consoleErrors, state };
  console.log('jewelry', mode, JSON.stringify(state), 'errors', errors.length);
  await context.close();
  return row;
}

for (const mode of ['online', 'blocked']) {
  const rows = [];
  for (const route of routes) rows.push(await visit(mode, route));
  const jewelry = await jewelryProbe(mode);
  out.modes[mode] = { routes: rows, jewelry };
}
await browser.close();
await fs.writeFile('docs/size-audit/slim-routes.json', JSON.stringify(out, null, 2) + '\n');
let failed = false;
for (const mode of ['online', 'blocked']) {
  for (const row of [...out.modes[mode].routes, out.modes[mode].jewelry]) {
    if (row.errors?.length) { failed = true; console.log('FAIL', mode, row.route || row.probe, row.errors); }
  }
}
if (failed) process.exitCode = 1;
else console.log('DONE: slim route check recorded docs/size-audit/slim-routes.json');
