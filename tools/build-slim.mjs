// Build the Slim ("Split Ship") edition: the Great Hall core rooms are sealed in the package and the
// heavy wings stream at runtime from the web2 twin (or another HTTP(S) media origin).
// Streamed: Hangar vehicle GLBs, Organ Loft animated loops, the arrival intro video and the separately
// built Jewelry Studio app. Streamed URLs are absolute, so the origin must serve the same asset paths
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
