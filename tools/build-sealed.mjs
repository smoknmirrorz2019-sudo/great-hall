// Package the complete deployed twin, including the separately built Jewelry Studio.
// Never modifies source media. The pinned deployment keeps the edition reproducible.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
sharp.concurrency(1);
const deployment = '4a7c9bd1befa21622f47fbff24abc762b165dada';
const root = path.resolve('dist-sealed');
// A globally configured hybrid origin must never leak into the sealed edition.
execFileSync('npm', ['run', 'build'], { stdio: 'inherit', env: { ...process.env, GH_MEDIA_ORIGIN: '' } });
await fs.rm(root, { recursive: true, force: true });
await fs.cp('dist', root, { recursive: true });
const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'great-hall-sealed-'));
try {
  execFileSync('curl', ['--fail', '--location', '--silent', '--show-error', `https://codeload.github.com/smoknmirrorz2019-sudo/great-hall/tar.gz/${deployment}`, '-o', `${tmp}/pages.tar.gz`]);
  execFileSync('tar', ['xzf', `${tmp}/pages.tar.gz`, '-C', tmp, '--strip-components=1']);
  await fs.cp(`${tmp}/jewelry-studio`, `${root}/jewelry-studio`, { recursive: true });
} finally { await fs.rm(tmp, { recursive: true, force: true }); }
const changes = [];
async function webp(data, { animated = false, texture = false } = {}) {
  let image = sharp(data, { animated });
  const meta = await image.metadata();
  // Keep artwork resolution and every animation frame/timestamp. Only 3D texture
  // atlases larger than 1024px are resized; normal maps are excluded by the caller.
  if (texture && Math.max(meta.width, meta.height) > 1024) image = image.resize({ width: 1024, height: 1024, fit: 'inside', withoutEnlargement: true });
  const result = await image.webp({ quality: 75, alphaQuality: 100, effort: 4, loop: meta.loop, delay: meta.delay }).toBuffer();
  return result.length < data.length ? result : data;
}
async function glb(data) {
  if (data.readUInt32LE(0) !== 0x46546c67 || data.readUInt32LE(4) !== 2) throw Error('Expected GLB v2');
  const length = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + length).toString());
  const start = 20 + length + 8;
  const bin = data.subarray(start);
  const edits = [];
  for (const img of json.images || []) {
    if (img.mimeType !== 'image/webp' || /normal/i.test(img.name || '')) continue;
    const v = json.bufferViews[img.bufferView];
    if (v.buffer !== 0) throw Error('Image outside embedded buffer');
    const offset = v.byteOffset || 0;
    const original = bin.subarray(offset, offset + v.byteLength);
    const replacement = await webp(original, { texture: true });
    if (replacement.length < original.length) edits.push({ offset, oldLength: v.byteLength, replacement, view: v });
  }
  if (!edits.length) return data;
  edits.sort((a, b) => a.offset - b.offset);
  const parts = []; let cursor = 0;
  for (const e of edits) {
    if (e.offset < cursor) throw Error('Overlapping image buffers');
    // Replace padded image regions, keeping every subsequent view 4-byte aligned.
    const oldEnd = Math.ceil((e.offset + e.oldLength) / 4) * 4;
    const padding = (4 - e.replacement.length % 4) % 4;
    parts.push(bin.subarray(cursor, e.offset), e.replacement, Buffer.alloc(padding));
    e.delta = e.replacement.length + padding - (oldEnd - e.offset);
    cursor = oldEnd;
  }
  parts.push(bin.subarray(cursor));
  const output = Buffer.concat(parts);
  function relocate(v) {
    if (v.buffer !== 0) return;
    const old = v.byteOffset || 0;
    v.byteOffset = old + edits.filter(e => e.offset < old).reduce((s, e) => s + e.delta, 0);
  }
  for (const v of json.bufferViews) {
    relocate(v);
    const ext = v.extensions?.EXT_meshopt_compression;
    if (ext) relocate(ext);
  }
  for (const e of edits) e.view.byteLength = e.replacement.length;
  json.buffers[0].byteLength = output.length;
  const text = Buffer.from(JSON.stringify(json));
  const padded = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)]);
  const header = Buffer.alloc(20); header.writeUInt32LE(0x46546c67, 0); header.writeUInt32LE(2, 4);
  header.writeUInt32LE(28 + padded.length + output.length, 8); header.writeUInt32LE(padded.length, 12); header.writeUInt32LE(0x4e4f534a, 16);
  const bh = Buffer.alloc(8); bh.writeUInt32LE(output.length, 0); bh.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([header, padded, bh, output]);
}
async function walk(dir) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) { await walk(file); continue; }
    const before = await fs.readFile(file);
    let after = before;
    if (file.endsWith('.webp')) after = await webp(before, { animated: true });
    if (file.endsWith('.glb')) after = await glb(before);
    if (after.length < before.length) await fs.writeFile(file, after);
    changes.push({ file: path.relative(root, file), before: before.length, after: after.length });
  }
}
await walk(root);
await fs.mkdir('docs/size-audit', { recursive: true });
await fs.writeFile('docs/size-audit/optimization.json', JSON.stringify({ deployment, settings: { webpQuality: 75, alphaQuality: 100, effort: 4, max3DTexture: 1024, normalMaps: 'unchanged', geometry: 'unchanged', artworkDimensions: 'unchanged', animationFrames: 'unchanged' }, files: changes }, null, 2) + '\n');
console.log('Complete edition bytes:', changes.reduce((s, x) => s + x.before, 0), '->', changes.reduce((s, x) => s + x.after, 0));
