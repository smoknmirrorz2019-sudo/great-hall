// Build the Slim ("Split Ship") edition: the Great Hall core rooms are sealed in the package and the
// heavy wings stream at runtime from the web2 twin (or another HTTP(S) media origin).
// Streamed: Hangar vehicle GLBs, Organ Loft animated loops, the arrival intro video, the separately
// built Jewelry Studio app (with its R.A.R.E. By DZYN showroom), the Menfinity house walkthrough + Magazine
// + House Book, and the launch film's mp4 (its poster and player stay sealed so the first-visit card works). Streamed URLs are absolute, so the origin must serve the same asset paths
// with CORS. The sealed core stays usable when the origin is blocked: missing art/loops/vehicles only
// leave their frames dark or empty (console warnings), never a blank shell or an uncaught error.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { streamsInSlim } from '../vite.config.js';
sharp.concurrency(1);

const origin = new URL(process.env.GH_MEDIA_ORIGIN || 'https://smoknmirrorz2019-sudo.github.io/great-hall/');
if (!origin.pathname.endsWith('/')) throw Error('GH_MEDIA_ORIGIN must end in /');
if (!['https:', 'http:'].includes(origin.protocol)) throw Error('Use an HTTP(S) gateway URL');
const deployment = '4a7c9bd1befa21622f47fbff24abc762b165dada';
const root = path.resolve('dist-slim');
const BUDGET = 14_000_000;

// 1. Vite build: streamed media become absolute origin URLs, the core stays relative/local.
execFileSync('npx', ['vite', 'build', '--outDir', 'dist-slim'], {
  stdio: 'inherit', env: { ...process.env, GH_MEDIA_ORIGIN: origin.href, SLIM_STREAM: '1' },
});

const rel = (f) => path.relative(root, f).split(path.sep).join('/');
async function walk(dir) { let out = []; for (const e of await fs.readdir(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); out.push(...(e.isDirectory() ? await walk(p) : [p])); } return out; }

// 2. Drop the streamed media from the package; they are served by the origin.
const streamed = [];
for (const file of await walk(root)) {
  if (!streamsInSlim(path.basename(file))) continue;
  streamed.push({ file: rel(file), bytes: (await fs.stat(file)).size });
  await fs.unlink(file);
}

// 2b. Wings added to main after the Split Ship first shipped (Dec 24) are streamed from the same origin,
//     so the package stays under the budget without dropping anything from the web2 twin:
//     - Menfinity house walkthrough, Magazine Issue No. 1 and the House Book (public/menfinity, ~28 MB of
//       photos and clips): only the 8 KB house shell stays, re-based on the origin, so the Hall's Menfinity
//       door still opens inside the overlay; the walkthrough, magazine and book load from the twin.
//     - The launch film mp4 (~4.9 MB): film.js and the poster stay sealed (the first-visit poster and its
//       buttons work offline); Play streams the mp4 from the origin, and a blocked origin closes the film
//       into the hall as film.js already does for any missing video.
//     - The R.A.R.E. By DZYN showroom clips inside public/jewelry-studio: the Jewelry Studio app already streams from
//       the twin, so its showroom does too.
const bytesOf = async (p) => {
  const st = await fs.stat(p);
  if (!st.isDirectory()) return st.size;
  let n = 0; for (const f of await walk(p)) n += (await fs.stat(f)).size;
  return n;
};
const streamExtra = async (file, why) => {
  const st = await fs.stat(file).catch(() => null);
  if (!st) return;
  streamed.push({ file: rel(file), bytes: await bytesOf(file), reason: why });
  await fs.rm(file, { recursive: true, force: true });
};
const menfinityBase = new URL('menfinity/', origin).href;
for (const part of ['tour', 'magazine', 'book']) await streamExtra(`${root}/menfinity/${part}`, 'menfinity wing streams from the twin');
const houseShell = `${root}/menfinity/index.html`;
if (await fs.stat(houseShell).catch(() => null)) {
  const html = await fs.readFile(houseShell, 'utf8');
  const notice = `<script>window.addEventListener('DOMContentLoaded',function(){var l=document.querySelector('link[href=\"./tour/tour.css\"]');var n=document.getElementById('slim-twin-note');if(!n)return;var show=function(){n.style.display='block';};if(l){l.addEventListener('error',show);}setTimeout(function(){if(l&&!l.sheet)show();},8000);});</script>`;
  const banner = `<div id=\"slim-twin-note\" style=\"display:none;position:relative;z-index:99;margin:0;padding:12px 16px;background:#070708;color:#f3efe6;font:600 14px/1.45 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;text-align:center\">The Menfinity house walkthrough streams from the web2 twin and is unreachable right now. Every sealed room of the Great Hall still works.</div>`;
  await fs.writeFile(houseShell, html.replace('<head>', `<head>\n<base href=\"${menfinityBase}\">${notice}`).replace(/<body([^>]*)>/, `<body$1>${banner}`));
}
for (const f of await walk(`${root}/assets`)) {
  if (/^menfinity-.*\.(js|css)$/.test(path.basename(f))) await streamExtra(f, 'House Book bundle streams with the menfinity wing');
}
await streamExtra(`${root}/film/great-hall-film.mp4`, 'launch film mp4 streams from the twin');
const filmJs = `${root}/film/film.js`;
if (await fs.stat(filmJs).catch(() => null)) {
  const js = await fs.readFile(filmJs, 'utf8');
  const before = "var SRC = './film/great-hall-film.mp4';";
  if (!js.includes(before)) throw Error('film.js no longer has the expected SRC line; update build-slim.mjs');
  await fs.writeFile(filmJs, js.replace(before, `var SRC = '${new URL('film/great-hall-film.mp4', origin).href}';`));
}
await streamExtra(`${root}/jewelry-studio/showroom`, 'showroom clips stream inside the streamed Jewelry Studio app');
// The Network and Radio pages live on gh-pages only (not in a Vite build); point their doors at the twin.
for (const page of [`${root}/index.html`, `${root}/fallback/index.html`]) {
  if (!(await fs.stat(page).catch(() => null))) continue;
  let html = await fs.readFile(page, 'utf8');
  const prefix = page.endsWith('fallback/index.html') ? '../' : './';
  for (const wing of ['network', 'radio']) {
    html = html.replaceAll(`href=\"${prefix}${wing}/\"`, `href=\"${new URL(`${wing}/`, origin).href}\"`);
  }
  await fs.writeFile(page, html);
}

// 3. Jewelry Studio (separate Three.js app, no source in main): keep only its HTML shell with a <base>
//    on the origin app, plus the three wall pieces the hall itself frames (added before optimization).
const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'great-hall-slim-'));
try {
  execFileSync('curl', ['--fail', '--location', '--silent', '--show-error', `https://codeload.github.com/smoknmirrorz2019-sudo/great-hall/tar.gz/${deployment}`, '-o', `${tmp}/pages.tar.gz`]);
  execFileSync('tar', ['xzf', `${tmp}/pages.tar.gz`, '-C', tmp, '--strip-components=1']);
  await fs.mkdir(`${root}/jewelry-studio/showcase`, { recursive: true });
  const html = await fs.readFile(`${tmp}/jewelry-studio/index.html`, 'utf8');
  const base = new URL('jewelry-studio/', origin).href.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
  const notice = `<script>setTimeout(function(){var l=document.getElementById('loading');if(l&&/loading/i.test(l.textContent))l.textContent='The Jewelry Studio wing streams from the web2 twin and is unreachable right now. Every room of the Great Hall still works.';},9000);</script>`;
  await fs.writeFile(`${root}/jewelry-studio/index.html`, html.replace('<head>', `<head>\n  <base href="${base}">`).replace('</body>', `  ${notice}\n</body>`));
  for (const name of ['03-winged-brooch-pearl-drop-photo-800.webp', '07-tassel-pendant-photo-800.webp', '08-coral-silver-panel-bracelet-photo-800.webp']) {
    await fs.copyFile(`${tmp}/jewelry-studio/showcase/${name}`, `${root}/jewelry-studio/showcase/${name}`);
  }
} finally { await fs.rm(tmp, { recursive: true, force: true }); }

// 4. Same lossy WebP settings as the sealed edition (originals kept whenever re-encoding is not smaller).
const changes = [];
for (const file of await walk(root)) {
  const before = await fs.readFile(file);
  let after = before;
  if (file.endsWith('.webp')) {
    const image = sharp(before, { animated: true });
    const meta = await image.metadata();
    const out = await image.webp({ quality: 75, alphaQuality: 100, effort: 4, loop: meta.loop, delay: meta.delay }).toBuffer();
    if (out.length < before.length) after = out;
  }
  if (after.length < before.length) await fs.writeFile(file, after);
  changes.push({ file: rel(file), before: before.length, after: after.length });
}

const local = [];
for (const file of await walk(root)) local.push({ file: rel(file), bytes: (await fs.stat(file)).size });
local.sort((a, b) => b.bytes - a.bytes);
const total = local.reduce((s, f) => s + f.bytes, 0);
const streamedBytes = streamed.reduce((s, f) => s + f.bytes, 0);
if (total > BUDGET) throw Error(`dist-slim is ${total} bytes, over the ${BUDGET} byte budget`);

await fs.mkdir('docs/size-audit', { recursive: true });
await fs.writeFile('docs/size-audit/slim.json', execFileSync('node', ['tools/audit-size.mjs', 'dist-slim']).toString());
await fs.writeFile('docs/size-audit/slim-manifest.json', JSON.stringify({
  edition: 'slim', generatedBy: 'npm run build:slim', origin: origin.href, pinnedJewelryStudioDeployment: deployment,
  budgetBytes: BUDGET, localBytes: total, localFiles: local.length,
  streamedBytes, streamedFiles: streamed.length, streamed: streamed.sort((a, b) => b.bytes - a.bytes),
  optimization: { webpQuality: 75, alphaQuality: 100, effort: 4, artworkDimensions: 'unchanged', animationFrames: 'unchanged', originalsKeptWhenSmaller: true },
  changes,
}, null, 2) + '\n');
console.log(`Slim edition: ${total} local bytes in ${local.length} files (+${streamedBytes} streamed bytes in ${streamed.length} files from ${origin.href}); budget ${BUDGET}.`);
