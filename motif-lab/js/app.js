/* ============================================================
   MOTIF LAB v2 · R.A.R.E. by DZYN / SmoknMirrorz A.C.T.
   300 parametric motifs × 12 repeats, layers, undo/redo,
   colorways, saved designs, photoreal WebGL preview.
   No network calls; all paths relative (IPFS-ready).
   ============================================================ */
import { REGISTRY, BY_ID, FAMILIES, LEGACY, REPEATS, familyDefaults, motifPrims, unitSVG, placements, drawThumb } from './motifs.js';

const AB = 800, SVG_NS = 'http://www.w3.org/2000/svg';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const uid = () => 'L' + Math.random().toString(36).slice(2, 8);
const LS_DESIGNS = 'motiflab.designs.v2', LS_FAVS = 'motiflab.favs.v2', LS_AUTOSAVE = 'motiflab.autosave.v2';

const PALETTE = ['#17233a', '#ffffff', '#1f4fd1', '#c4cad3', '#e0218a', '#111111', '#c1121f', '#2f7fd8', '#d9a930', '#1f7a4d', '#f4b400', '#e8711a'];
const COLORWAYS = [
  { name: 'R.A.R.E. Flagship · Blue / Silver / Fuchsia', colors: ['#1f4fd1', '#e0218a', '#9aa3af'], bg: '#f4f6fa', fabric: '#eef1f5' },
  { name: 'Sorcery · Black / White / Red', colors: ['#111111', '#c1121f', '#ffffff'], bg: '#ffffff', fabric: '#f6f6f4' },
  { name: 'Sky Studio · Light Blue / Gold', colors: ['#2f7fd8', '#d9a930', '#8cc4ff'], bg: '#f3f8ff', fabric: '#f5f9ff' },
  { name: 'Money Green & Gold', colors: ['#1f7a4d', '#d4a72c', '#9ed9b8'], bg: '#f6fbf7', fabric: '#f1f6ee' },
  { name: 'Saffron Sun · Saffron / Orange / Royal', colors: ['#f4b400', '#2348b5', '#e8711a'], bg: '#fffaf0', fabric: '#fff8ea' },
  { name: 'Powder & Pearl · Powder Blue / Silver / Gold', colors: ['#7fa7d9', '#d9c27a', '#b8c4d6'], bg: '#fbfcfe', fabric: '#f7f8fb' },
  { name: 'Royal & Orange · Royal Blue / Orange / White', colors: ['#2348b5', '#f28c28', '#ffffff'], bg: '#f7f9fd', fabric: '#eef2fb' },
  { name: 'Indigo Denim · Indigo / Sky / Ecru', colors: ['#243b6b', '#5b7bb3', '#e7e3d6'], bg: '#eef1f6', fabric: '#3a5687' },
];

/* ---------------- state ---------------- */
let state = null, selectedId = null, seq = 0;
const hist = { past: [], future: [], last: '' };
let favs = new Set(JSON.parse(localStorage.getItem(LS_FAVS) || '[]'));
const ui = { mode: 'design', search: '', family: 'all', favOnly: false };

function mkLayer(motifId, over = {}) {
  const m = BY_ID.get(motifId) || BY_ID.get(LEGACY[motifId]) || REGISTRY[0];
  const d = familyDefaults(m.fam);
  seq++;
  return {
    id: uid(), motif: m.id, name: `${m.name} ${seq}`, visible: true, color: '#17233a', accent: '#e0218a', opacity: 1,
    width: d.width, angle: 0, curvature: d.curvature, count: d.count, spacing: d.spacing, scale: d.scale, x: 0.5, y: 0.5,
    mirror: false, solid: false, repeat: d.repeat, detail: d.detail, density: d.density, ...over,
  };
}
const selected = () => state.layers.find((l) => l.id === selectedId) || null;
const motifOf = (l) => BY_ID.get(l.motif) || BY_ID.get(LEGACY[l.motif]) || REGISTRY[0];

/* ---------------- history ---------------- */
const snap = () => JSON.stringify({ s: state, sel: selectedId });
function commit() {
  const s = snap();
  if (s === hist.last) return;
  if (hist.last) hist.past.push(hist.last);
  if (hist.past.length > 120) hist.past.shift();
  hist.last = s; hist.future = [];
  updateHistBtns(); autosave(); schedulePhotoUpdate();
}
function restore(s) { const o = JSON.parse(s); state = o.s; selectedId = o.sel; hist.last = s; renderAll(); syncArtboardInputs(); updateHistBtns(); autosave(); schedulePhotoUpdate(); }
function undo() { if (!hist.past.length) return; hist.future.push(hist.last); restore(hist.past.pop()); toast('Undo'); }
function redo() { if (!hist.future.length) return; hist.past.push(hist.last); restore(hist.future.pop()); toast('Redo'); }
function updateHistBtns() { $('#btn-undo').disabled = !hist.past.length; $('#btn-redo').disabled = !hist.future.length; }
let autosaveT = 0;
function autosave() { clearTimeout(autosaveT); autosaveT = setTimeout(() => { try { localStorage.setItem(LS_AUTOSAVE, JSON.stringify(state)); } catch (e) { /* quota */ } }, 400); }

/* ---------------- rendering: artboard ---------------- */
const f2 = (v) => (+v).toFixed(2);
function layerParts(l, pfx = '') {
  if (!l.visible) return { def: '', body: '' };
  const m = motifOf(l);
  const prims = motifPrims(m.id, l);
  const uidU = `${pfx}u-${l.id}`, clipId = `${pfx}c-${l.id}`;
  const clip = m.kind === 'tile' ? `<clipPath id="${clipId}"><rect x="-100" y="-100" width="200" height="200"/></clipPath>` : '';
  const def = `${clip}<g id="${uidU}"${clip ? ` clip-path="url(#${clipId})"` : ''}>${unitSVG(prims, l)}</g>`;
  const uses = placements(l).map(([px, py, rot, fx, fy]) => {
    let t = `translate(${f2(px)} ${f2(py)})`;
    if (rot) t += ` rotate(${(+rot).toFixed(1)})`;
    if (fx || fy) t += ` scale(${fx ? -1 : 1} ${fy ? -1 : 1})`;
    return `<use href="#${uidU}" xlink:href="#${uidU}" transform="${t}"/>`;
  }).join('');
  const sx = l.scale * (l.mirror ? -1 : 1);
  const body = `<g transform="translate(${(l.x * AB).toFixed(1)} ${(l.y * AB).toFixed(1)}) rotate(${l.angle}) scale(${sx.toFixed(3)} ${(+l.scale).toFixed(3)})" opacity="${l.opacity}" data-layer="${l.id}">${uses}</g>`;
  return { def, body };
}

const GARMENTS = {
  tee: { body: 'M 320 215 C 345 248 455 248 480 215 L 555 248 L 665 308 L 618 412 L 545 372 L 545 615 Q 400 640 255 615 L 255 372 L 182 412 L 135 308 L 245 248 Z', detail: 'M 316 220 C 344 258 456 258 484 220' },
  crew: { body: 'M 320 215 C 345 248 455 248 480 215 L 555 248 L 662 306 L 645 690 L 548 690 L 545 380 L 545 618 Q 400 642 255 618 L 255 380 L 252 690 L 155 690 L 138 306 L 245 248 Z', detail: 'M 316 220 C 344 258 456 258 484 220' },
  bomber: { body: 'M 318 205 C 345 236 455 236 482 205 L 565 236 L 640 300 L 690 600 L 610 615 L 560 395 L 560 600 Q 400 618 240 600 L 240 395 L 190 615 L 110 600 L 160 300 L 235 236 Z', detail: 'M 314 210 C 344 246 456 246 486 210 M 400 228 L 400 610 M 240 580 Q 400 598 560 580' },
};
function garmentSVG(art) {
  const g = GARMENTS[art.garment];
  if (!g) return '';
  return `<path d="${g.body}" fill="${art.garmentColor}" stroke="rgba(23,35,58,0.28)" stroke-width="2"/><path d="${g.detail}" fill="none" stroke="rgba(23,35,58,0.2)" stroke-width="3"/>`;
}
function renderArtboard() {
  const parts = state.layers.map((l) => layerParts(l));
  $('#ab-defs').innerHTML = parts.map((p) => p.def).join('');
  $('#ab-bg').setAttribute('fill', state.artboard.bg);
  $('#g-garment').innerHTML = garmentSVG(state.artboard);
  $('#g-layers').innerHTML = parts.map((p) => p.body).join('');
  $('#g-print').innerHTML = state.artboard.showPrint ? `<rect x="255" y="270" width="290" height="300" fill="none" stroke="rgba(37,99,201,0.8)" stroke-width="2" stroke-dasharray="8 6"/>` : '';
  const l = selected();
  $('#chip-motif').textContent = l ? `${motifOf(l).name} · ${motifOf(l).familyName}` : 'No layer selected';
  markCurrentCard();
}
function buildSVG({ bg = true, garment = true, size = AB } = {}) {
  const art = state.artboard, parts = state.layers.map((l) => layerParts(l, 'x'));
  const inner = `<defs>${parts.map((p) => p.def).join('')}</defs>` + (bg ? `<rect x="0" y="0" width="${AB}" height="${AB}" fill="${art.bg}"/>` : '') + (garment ? garmentSVG(art) : '') + parts.map((p) => p.body).join('');
  return `<svg xmlns="${SVG_NS}" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${AB} ${AB}" width="${size}" height="${size}">${inner}</svg>`;
}

/* ---------------- layers list ---------------- */
function eyeIcon(on) {
  return on
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c7 0 11 7 11 7a17 17 0 0 1-3.2 4M6.6 6.6C3.4 8.6 1 12 1 12s4 7 11 7a10 10 0 0 0 5.4-1.6"/></svg>';
}
function renderLayers() {
  const ul = $('#layer-list');
  if (!state.layers.length) { ul.innerHTML = `<li class="empty-state">No layers yet. Pick any motif in the library to start.</li>`; }
  else ul.innerHTML = state.layers.map((l) => `
    <li class="layer-item${l.id === selectedId ? ' is-selected' : ''}${l.visible ? '' : ' is-hidden'}" data-layer="${l.id}" tabindex="0" role="button" aria-label="Select layer ${esc(l.name)}" data-testid="layer-item">
      <span class="layer-dot" style="background:${esc(l.color)}"></span>
      <span class="layer-name">${esc(l.name)}</span>
      <button class="layer-vis" data-act="vis" aria-label="${l.visible ? 'Hide' : 'Show'} layer ${esc(l.name)}">${eyeIcon(l.visible)}</button>
    </li>`).join('');
  $('#btn-del').disabled = $('#btn-dup').disabled = !state.layers.length;
  $('#btn-up').disabled = $('#btn-down').disabled = state.layers.length < 2;
}

/* ---------------- params panel ---------------- */
const CONTROLS = [
  { key: 'width', label: 'Width', min: 1, max: 60, step: 0.5, fmt: (v) => `${(+v).toFixed(1).replace('.0', '')}px` },
  { key: 'angle', label: 'Angle', min: 0, max: 360, step: 1, fmt: (v) => `${v | 0}°` },
  { key: 'curvature', label: 'Curvature', min: -1, max: 1, step: 0.05, fmt: (v) => (+v).toFixed(2) },
  { key: 'detail', label: 'Detail', min: 10, max: 80, step: 1, fmt: (v) => `${v | 0}` },
  { key: 'density', label: 'Density', min: 1, max: 9, step: 1, fmt: (v) => `${v | 0}` },
  { key: 'scale', label: 'Scale', min: 0.1, max: 3, step: 0.05, fmt: (v) => `${(+v).toFixed(2)}×` },
  { key: 'count', label: 'Count', min: 1, max: 24, step: 1, fmt: (v) => `${v | 0}` },
  { key: 'spacing', label: 'Spacing', min: 10, max: 400, step: 5, fmt: (v) => `${v | 0}px` },
  { key: 'x', label: 'Position X', min: 0, max: 1, step: 0.01, fmt: (v) => `${Math.round(v * 100)}%` },
  { key: 'y', label: 'Position Y', min: 0, max: 1, step: 0.01, fmt: (v) => `${Math.round(v * 100)}%` },
  { key: 'opacity', label: 'Opacity', min: 0.05, max: 1, step: 0.05, fmt: (v) => `${Math.round(v * 100)}%` },
];
function renderParams() {
  const l = selected(), body = $('#params-body');
  $('#params-title').textContent = l ? l.name : 'Layer';
  if (!l) { body.innerHTML = `<div class="empty-state">Select or add a layer to edit it.</div>`; return; }
  const m = motifOf(l);
  const rows = [];
  rows.push(`<div class="motif-pick"><img id="mp-img" alt="" width="64" height="64"/><div class="mp-text"><b>${esc(m.name)}</b><span>${esc(m.familyName)}</span></div>
    <div class="mp-nav"><button class="btn btn-icon" id="mp-prev" aria-label="Previous motif in family" data-testid="button-motif-prev">‹</button><button class="btn btn-icon" id="mp-next" aria-label="Next motif in family" data-testid="button-motif-next">›</button></div></div>`);
  rows.push(`<label class="ctrl"><span class="ctrl-label">Repeat</span><select id="sel-repeat" data-testid="select-repeat">${REPEATS.map(([v, t]) => `<option value="${v}" ${l.repeat === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`);
  const sw = (target) => PALETTE.map((c) => `<button class="swatch" data-target="${target}" data-color="${c}" style="background:${c}" aria-label="Set ${target} ${c}"></button>`).join('');
  rows.push(`<div class="ctrl"><span class="ctrl-label">Ink color</span><div class="color-row"><input type="color" id="inp-color" value="${esc(l.color)}" data-testid="input-color" aria-label="Ink color"/><div class="color-swatches">${sw('color')}</div></div></div>`);
  rows.push(`<div class="ctrl"><span class="ctrl-label">Accent color</span><div class="color-row"><input type="color" id="inp-accent" value="${esc(l.accent || l.color)}" data-testid="input-accent" aria-label="Accent color"/><div class="color-swatches">${sw('accent')}</div></div></div>`);
  rows.push(`<div class="ctrl-toggles"><button class="toggle-btn" id="tgl-mirror" aria-pressed="${!!l.mirror}" data-testid="button-mirror">Mirror</button><button class="toggle-btn" id="tgl-solid" aria-pressed="${!!l.solid}" data-testid="button-solid">Solid fill</button></div>`);
  rows.push(`<hr class="ctrl-divider"/>`);
  CONTROLS.forEach((c) => rows.push(`<div class="ctrl"><div class="ctrl-head"><label class="ctrl-label" for="inp-${c.key}">${c.label}</label><span class="ctrl-value" id="val-${c.key}">${c.fmt(l[c.key])}</span></div><input type="range" id="inp-${c.key}" data-key="${c.key}" data-testid="input-${c.key}" min="${c.min}" max="${c.max}" step="${c.step}" value="${l[c.key]}"/></div>`));
  body.innerHTML = rows.join('');
  thumbURL(m).then((u) => { const im = $('#mp-img'); if (im) im.src = u; });
}
function bindParams() {
  const body = $('#params-body');
  body.addEventListener('input', (e) => {
    const l = selected(); if (!l) return;
    const t = e.target;
    if (t.type === 'range') {
      const c = CONTROLS.find((q) => q.key === t.dataset.key);
      l[c.key] = parseFloat(t.value); $('#val-' + c.key).textContent = c.fmt(l[c.key]); scheduleRender();
    } else if (t.id === 'inp-color') { l.color = t.value; scheduleRender(); renderLayers(); }
    else if (t.id === 'inp-accent') { l.accent = t.value; scheduleRender(); }
  });
  body.addEventListener('change', (e) => {
    const l = selected(); if (!l) return;
    if (e.target.id === 'sel-repeat') { l.repeat = e.target.value; renderArtboard(); }
    commit();
  });
  body.addEventListener('click', (e) => {
    const l = selected(); if (!l) return;
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('swatch')) { l[b.dataset.target] = b.dataset.color; const inp = $(b.dataset.target === 'color' ? '#inp-color' : '#inp-accent'); if (inp) inp.value = b.dataset.color; renderArtboard(); renderLayers(); commit(); }
    else if (b.id === 'tgl-mirror') { l.mirror = !l.mirror; b.setAttribute('aria-pressed', l.mirror); renderArtboard(); commit(); }
    else if (b.id === 'tgl-solid') { l.solid = !l.solid; b.setAttribute('aria-pressed', l.solid); renderArtboard(); commit(); }
    else if (b.id === 'mp-prev') stepMotif(-1);
    else if (b.id === 'mp-next') stepMotif(1);
  });
}
let rafPending = 0;
function scheduleRender() { if (rafPending) return; rafPending = requestAnimationFrame(() => { rafPending = 0; renderArtboard(); }); }

/* ---------------- motif ops ---------------- */
function applyMotif(id, { asNew = false } = {}) {
  const m = BY_ID.get(id);
  let l = selected();
  if (!l || asNew) {
    l = mkLayer(id, { color: COLORS_NEXT(), accent: '#e0218a' });
    state.layers.push(l); selectedId = l.id;
  } else {
    const prevFam = motifOf(l).fam;
    l.motif = id; l.name = `${m.name} ${l.name.split(' ').pop()}`;
    if (prevFam !== m.fam) Object.assign(l, familyDefaults(m.fam));
  }
  renderAll(); commit();
}
function COLORS_NEXT() { return ['#17233a', '#1f4fd1', '#e0218a', '#d9a930', '#1f7a4d'][state.layers.length % 5]; }
function stepMotif(dir) {
  const l = selected(); if (!l) return;
  const m = motifOf(l), n = m.fam.variants.length;
  const next = REGISTRY.find((q) => q.family === m.family && q.index === (m.index + dir + n) % n);
  l.motif = next.id; l.name = `${next.name} ${l.name.split(' ').pop()}`;
  renderAll(); commit();
}
function randomFromFamily() {
  let l = selected();
  const famKey = ui.family !== 'all' && ui.family !== 'rare' ? ui.family : l ? motifOf(l).family : FAMILIES[Math.floor(Math.random() * FAMILIES.length)].key;
  const pool = REGISTRY.filter((q) => q.family === famKey);
  const m = pool[Math.floor(Math.random() * pool.length)];
  if (!l) { l = mkLayer(m.id); state.layers.push(l); selectedId = l.id; }
  const d = familyDefaults(m.fam);
  Object.assign(l, d, {
    motif: m.id, name: `${m.name} ${l.name.split(' ').pop()}`,
    detail: 10 + Math.floor(Math.random() * 70), density: 1 + Math.floor(Math.random() * 9),
    curvature: m.ownCurve ? +(Math.random() * 1.4 - 0.7).toFixed(2) : 0,
    angle: m.kind === 'tile' ? [0, 0, 45, 90][Math.floor(Math.random() * 4)] : Math.floor(Math.random() * 8) * 45,
    solid: Math.random() < 0.25,
  });
  if (m.kind !== 'tile') { l.repeat = ['single', 'row', 'grid', 'radial', 'halfdrop', 'brick', 'mirror', 'rotate4', 'scatter'][Math.floor(Math.random() * 9)]; l.count = l.repeat === 'single' ? 1 : 3 + Math.floor(Math.random() * 4); l.scale = l.repeat === 'single' ? 1.6 : 0.6 + Math.random() * 0.4; l.spacing = Math.round(160 * l.scale); }
  renderAll(); commit(); toast(`${m.familyName}: ${m.name}`);
}
function shuffleAll() {
  const n = 2 + Math.floor(Math.random() * 2), cw = COLORWAYS[Math.floor(Math.random() * COLORWAYS.length)];
  state.layers = [];
  for (let i = 0; i < n; i++) {
    const m = REGISTRY[Math.floor(Math.random() * REGISTRY.length)], d = familyDefaults(m.fam);
    const l = mkLayer(m.id, { color: cw.colors[i % cw.colors.length], accent: cw.colors[(i + 1) % cw.colors.length], detail: 15 + Math.floor(Math.random() * 60), density: 1 + Math.floor(Math.random() * 9) });
    if (i > 0 && m.kind === 'tile') { l.opacity = 0.75; l.repeat = 'single'; l.scale = 1.2; }
    if (m.kind !== 'tile') { l.repeat = ['single', 'radial', 'row', 'brick', 'scatter', 'border'][Math.floor(Math.random() * 6)]; l.count = l.repeat === 'single' ? 1 : 4 + Math.floor(Math.random() * 5); l.scale = l.repeat === 'single' ? 1.5 : 0.5; l.spacing = l.repeat === 'radial' ? 220 : 120; }
    state.layers.push(l);
  }
  state.artboard.bg = cw.bg; state.artboard.garmentColor = cw.fabric;
  selectedId = state.layers[0].id; syncArtboardInputs(); renderAll(); commit();
}

/* ---------------- library ---------------- */
const thumbCache = new Map();
let thumbCanvas = null;
function thumbURL(m) {
  if (thumbCache.has(m.id)) return thumbCache.get(m.id);
  const p = new Promise((res) => {
    thumbCanvas = thumbCanvas || Object.assign(document.createElement('canvas'), { width: 220, height: 220 });
    drawThumb(thumbCanvas, m, { ink: '#17233a', accent: '#e0218a', bg: '#fbfcfe' });
    thumbCanvas.toBlob((b) => res(URL.createObjectURL(b)), 'image/png');
  });
  thumbCache.set(m.id, p);
  return p;
}
let io = null;
function filteredMotifs() {
  const q = ui.search.trim().toLowerCase();
  return REGISTRY.filter((m) => {
    if (ui.family === 'rare' && !m.rare) return false;
    if (ui.family !== 'all' && ui.family !== 'rare' && m.family !== ui.family) return false;
    if (ui.favOnly && !favs.has(m.id)) return false;
    if (q && !(m.name.toLowerCase().includes(q) || m.familyName.toLowerCase().includes(q))) return false;
    return true;
  });
}
function renderLibrary() {
  const list = filteredMotifs(), grid = $('#lib-grid');
  $('#lib-count').textContent = `${list.length} of ${REGISTRY.length} motifs`;
  if (!list.length) { grid.innerHTML = `<li class="lib-empty">No motifs match. Try another word or family.</li>`; return; }
  grid.innerHTML = list.map((m) => `
    <li class="card" data-id="${m.id}" data-testid="card-motif">
      ${m.rare ? '<span class="rare-tag">R.A.R.E.</span>' : ''}
      <button class="card-main" data-act="apply" aria-label="Use ${esc(m.name)} on the selected layer">
        <img class="card-thumb" alt="" loading="lazy" width="220" height="220"/>
        <span class="card-meta"><span class="card-name">${esc(m.name)}</span><span class="card-fam">${esc(m.familyName)}</span></span>
      </button>
      <div class="card-acts">
        <button data-act="fav" class="${favs.has(m.id) ? 'is-fav' : ''}" aria-pressed="${favs.has(m.id)}" aria-label="Favorite ${esc(m.name)}">${favs.has(m.id) ? '★' : '☆'}</button>
        <button data-act="add" aria-label="Add ${esc(m.name)} as a new layer"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>
      </div>
    </li>`).join('');
  if (io) io.disconnect();
  io = new IntersectionObserver((ents) => {
    ents.forEach((en) => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      const m = BY_ID.get(en.target.dataset.id);
      thumbURL(m).then((u) => { const im = $('img', en.target); if (im) { im.src = u; en.target.dataset.rendered = '1'; } });
    });
  }, { root: null, rootMargin: '300px' });
  $$('.card', grid).forEach((c) => io.observe(c));
  markCurrentCard();
}
function markCurrentCard() {
  const l = selected(), id = l && motifOf(l).id;
  $$('.card.is-current').forEach((c) => c.classList.remove('is-current'));
  if (id) { const c = $(`.card[data-id="${id}"]`); if (c) c.classList.add('is-current'); }
}
function toggleFav(id) {
  if (favs.has(id)) favs.delete(id); else favs.add(id);
  localStorage.setItem(LS_FAVS, JSON.stringify([...favs]));
  const c = $(`.card[data-id="${id}"] [data-act="fav"]`);
  if (c) { const on = favs.has(id); c.textContent = on ? '★' : '☆'; c.classList.toggle('is-fav', on); c.setAttribute('aria-pressed', on); }
  if (ui.favOnly) renderLibrary();
}
function initLibrary() {
  const sel = $('#lib-family');
  sel.innerHTML = `<option value="all">All 30 families</option><option value="rare">R.A.R.E. families</option>` + FAMILIES.map((f) => `<option value="${f.key}">${esc(f.name)} (10)</option>`).join('');
  sel.addEventListener('change', () => { ui.family = sel.value; renderLibrary(); });
  let t = 0;
  $('#lib-search').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { ui.search = e.target.value; renderLibrary(); }, 120); });
  $('#lib-fav').addEventListener('click', (e) => { ui.favOnly = !ui.favOnly; e.currentTarget.setAttribute('aria-pressed', ui.favOnly); renderLibrary(); });
  $('#lib-grid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'), card = e.target.closest('.card'); if (!b || !card) return;
    const id = card.dataset.id;
    if (b.dataset.act === 'fav') toggleFav(id);
    else if (b.dataset.act === 'add') { applyMotif(id, { asNew: true }); toast(`Added ${BY_ID.get(id).name}`); }
    else { applyMotif(id); if (isMobile()) toast(BY_ID.get(id).name); }
  });
  renderLibrary();
}

/* ---------------- presets ---------------- */
const PRESETS = {
  'Stack': () => ({ layers: [0.42, 0.58, 0.74].map((y, i) => mkLayer('chevron--classic-v', { color: ['#17233a', '#e0218a', '#1f4fd1'][i], repeat: 'row', count: 3, spacing: 150, width: 26, detail: 42, y })), bg: '#f4f6fa', garment: 'none' }),
  'Burst': () => ({ layers: [mkLayer('arrow--classic-arrow', { color: '#17233a', repeat: 'radial', count: 8, spacing: 190, width: 7, detail: 30 }), mkLayer('spiral--archimedean', { color: '#e0218a', width: 12, density: 5, curvature: 0.3, scale: 0.85 })], bg: '#ffffff', garment: 'none' }),
  'Sleeve': () => ({ layers: [mkLayer('chevron--classic-v', { color: '#1f4fd1', repeat: 'column', count: 4, spacing: 95, width: 24, detail: 55, x: 0.24, scale: 0.72, angle: 8 }), mkLayer('chevron--classic-v', { color: '#e0218a', repeat: 'column', count: 4, spacing: 95, width: 24, detail: 55, x: 0.76, scale: 0.72, angle: 352 })], bg: '#f4f6fa', garment: 'crew' }),
  'All-over': () => ({ layers: [mkLayer('spiral--archimedean', { color: '#1f4fd1', repeat: 'halfdrop', count: 6, spacing: 150, width: 7, density: 3, curvature: 0.25, scale: 0.55 }), mkLayer('chevron--classic-v', { color: '#e0218a', repeat: 'brick', count: 4, spacing: 260, width: 16, detail: 40, scale: 0.6, opacity: 0.9 })], bg: '#fbfcfe', garment: 'none' }),
  'Mirrorz Grid': () => ({ layers: [mkLayer('mirrorz--beveled-mirror', { color: '#9aa3af', accent: '#e0218a' }), mkLayer('stars--sparkle', { color: '#1f4fd1', repeat: 'scatter', count: 4, spacing: 160, scale: 0.18, solid: true })], bg: '#f4f6fa', garment: 'none' }),
  'Circuit Kente': () => ({ layers: [mkLayer('circuit-kente--motherboard-mix', { color: '#1f7a4d', accent: '#d4a72c', count: 5, spacing: 160, scale: 0.8 })], bg: '#fffaf0', garment: 'none' }),
  'Restricted Camo': () => ({ layers: [mkLayer('camo--woodland-blobs', { color: '#2348b5', accent: '#9aa3af', count: 5, spacing: 160, scale: 0.8 })], bg: '#eef2fb', garment: 'tee' }),
  'Patch Field': () => ({ layers: [mkLayer('aero--mission-roundel', { color: '#1f4fd1', accent: '#e0218a', repeat: 'scatter', count: 3, spacing: 200, scale: 0.42, width: 4 }), mkLayer('aero--rocket', { color: '#d9a930', accent: '#e0218a', repeat: 'halfdrop', count: 3, spacing: 240, scale: 0.4, width: 4 })], bg: '#f3f8ff', garment: 'none' }),
  'Cipher Seal': () => ({ layers: [mkLayer('cipher--astrolabe', { color: '#17233a', scale: 2.6, width: 2.5 }), mkLayer('cipher--seal', { color: '#d9a930', scale: 1, width: 3 })], bg: '#fffaf0', garment: 'none' }),
  'Quilt Qollection': () => ({ layers: [mkLayer('quilt--sawtooth-star', { color: '#2348b5', accent: '#f28c28', count: 4, spacing: 200, scale: 1 })], bg: '#ffffff', garment: 'none' }),
};
function applyPreset(name) {
  const p = PRESETS[name]();
  state.layers = p.layers; state.artboard.bg = p.bg; state.artboard.garment = p.garment;
  selectedId = p.layers[0].id; syncArtboardInputs(); renderAll(); commit(); toast(`${name} loaded`);
}

/* ---------------- colorways & canvas ---------------- */
function initStyle() {
  $('#colorways').innerHTML = COLORWAYS.map((c, i) => `<button class="cw" data-cw="${i}" data-testid="button-colorway-${i}"><span class="cw-dots">${[...c.colors, c.bg].map((x) => `<i style="background:${x}"></i>`).join('')}</span><b>${esc(c.name)}</b></button>`).join('');
  $('#colorways').addEventListener('click', (e) => {
    const b = e.target.closest('.cw'); if (!b) return;
    const c = COLORWAYS[+b.dataset.cw];
    state.layers.forEach((l, i) => { l.color = c.colors[i % c.colors.length]; l.accent = c.colors[(i + 1) % c.colors.length]; });
    state.artboard.bg = c.bg; state.artboard.garmentColor = c.fabric;
    syncArtboardInputs(); renderAll(); commit(); toast(c.name.split('·')[0].trim() + ' applied');
  });
  $('#sel-garment').addEventListener('change', (e) => { state.artboard.garment = e.target.value; renderArtboard(); commit(); });
  $('#inp-garment-color').addEventListener('input', (e) => { state.artboard.garmentColor = e.target.value; scheduleRender(); });
  $('#inp-garment-color').addEventListener('change', commit);
  $('#inp-bg').addEventListener('input', (e) => { state.artboard.bg = e.target.value; scheduleRender(); });
  $('#inp-bg').addEventListener('change', commit);
  $('#chk-print').addEventListener('change', (e) => { state.artboard.showPrint = e.target.checked; renderArtboard(); commit(); });
  $('#preset-grid').innerHTML = Object.keys(PRESETS).map((k) => `<button class="btn" data-preset="${esc(k)}" data-testid="button-preset">${esc(k)}</button>`).join('');
  $('#preset-grid').addEventListener('click', (e) => { const b = e.target.closest('[data-preset]'); if (b) applyPreset(b.dataset.preset); });
}
function syncArtboardInputs() {
  $('#inp-bg').value = state.artboard.bg; $('#inp-garment-color').value = state.artboard.garmentColor;
  $('#sel-garment').value = state.artboard.garment; $('#chk-print').checked = !!state.artboard.showPrint;
}

/* ---------------- layer ops ---------------- */
function deleteSelected() {
  const i = state.layers.findIndex((l) => l.id === selectedId); if (i < 0) return;
  state.layers.splice(i, 1); selectedId = state.layers[Math.max(0, i - 1)]?.id ?? null; renderAll(); commit();
}
function dupSelected() {
  const l = selected(); if (!l) return;
  const c = { ...JSON.parse(JSON.stringify(l)), id: uid() }; seq++; c.name = `${motifOf(l).name} ${seq}`; c.x = clamp(l.x + 0.06, 0, 1);
  state.layers.splice(state.layers.indexOf(l) + 1, 0, c); selectedId = c.id; renderAll(); commit();
}
function moveSelected(dir) {
  const i = state.layers.findIndex((l) => l.id === selectedId), n = i + dir;
  if (i < 0 || n < 0 || n >= state.layers.length) return;
  [state.layers[i], state.layers[n]] = [state.layers[n], state.layers[i]]; renderLayers(); renderArtboard(); commit();
}
function selectLayer(id) { selectedId = id; renderLayers(); renderParams(); renderArtboard(); }

/* ---------------- drag on artboard ---------------- */
function bindDrag() {
  const svg = $('#artboard'); let drag = null;
  svg.addEventListener('pointerdown', (e) => {
    const l = selected(); if (!l) return;
    const r = svg.getBoundingClientRect();
    drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x0: l.x, y0: l.y, w: r.width };
    svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const l = selected(); if (!l) return;
    l.x = clamp(drag.x0 + (e.clientX - drag.sx) / drag.w, 0, 1); l.y = clamp(drag.y0 + (e.clientY - drag.sy) / drag.w, 0, 1);
    const xi = $('#inp-x'), yi = $('#inp-y');
    if (xi) { xi.value = l.x; $('#val-x').textContent = `${Math.round(l.x * 100)}%`; }
    if (yi) { yi.value = l.y; $('#val-y').textContent = `${Math.round(l.y * 100)}%`; }
    scheduleRender();
  });
  const end = () => { if (drag) { drag = null; commit(); } };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
}

/* ---------------- export ---------------- */
window.__downloads = [];
function download(url, name, size) {
  window.__downloads.push({ name, size: size || 0, at: Date.now() });
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
}
const fileBase = () => 'motif-lab-' + (selected() ? motifOf(selected()).id.split('--')[1] : 'design');
function exportSVG() {
  const svg = buildSVG(); const b = new Blob([svg], { type: 'image/svg+xml' }); const u = URL.createObjectURL(b);
  download(u, fileBase() + '.svg', b.size); setTimeout(() => URL.revokeObjectURL(u), 5000); toast('SVG exported');
}
function rasterize(svgStr, size, { bg } = {}) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(new Blob([svgStr], { type: 'image/svg+xml' })), img = new Image();
    img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, size, size); } x.drawImage(img, 0, 0, size, size); URL.revokeObjectURL(u); res(c); };
    img.onerror = (e) => { URL.revokeObjectURL(u); rej(new Error('SVG rasterize failed')); };
    img.src = u;
  });
}
async function exportPNG() {
  const c = await rasterize(buildSVG({ size: 2400 }), 2400, { bg: state.artboard.bg });
  c.toBlob((b) => { const u = URL.createObjectURL(b); download(u, fileBase() + '.png', b.size); setTimeout(() => URL.revokeObjectURL(u), 5000); toast('PNG exported (2400 px)'); }, 'image/png');
}
function exportJSON() {
  const b = new Blob([JSON.stringify({ app: 'motif-lab', version: 2, design: state }, null, 1)], { type: 'application/json' });
  const u = URL.createObjectURL(b); download(u, fileBase() + '.json', b.size); setTimeout(() => URL.revokeObjectURL(u), 5000); toast('Design file exported');
}
async function exportPhoto() {
  if (ui.mode !== 'photo') await setMode('photo');
  await photoReady;
  if (!preview) { toast('Photoreal needs WebGL, which this browser has turned off'); return; }
  await updatePhotoInk(true);
  const url = preview.exportPNG(2048);
  const size = Math.round((url.length - 22) * 0.75);
  download(url, fileBase() + '-photoreal.png', size); toast('Photoreal PNG exported (2048 px)');
}

/* ---------------- saved designs ---------------- */
const loadDesigns = () => JSON.parse(localStorage.getItem(LS_DESIGNS) || '[]');
function renderSaved() {
  const list = loadDesigns();
  $('#saved-list').innerHTML = list.length ? list.map((d, i) => `<li><span>${esc(d.name)}<small>${new Date(d.at).toLocaleString()}</small></span><button class="btn btn-soft" data-load="${i}">Open</button><button class="btn btn-icon btn-danger" data-del="${i}" aria-label="Delete ${esc(d.name)}">✕</button></li>`).join('') : `<li class="empty-state">Nothing saved yet.</li>`;
}
function saveDesign(name) {
  const list = loadDesigns(); name = (name || '').trim() || `Design ${list.length + 1}`;
  const i = list.findIndex((d) => d.name === name); const rec = { name, at: Date.now(), design: state };
  if (i >= 0) list[i] = rec; else list.unshift(rec);
  localStorage.setItem(LS_DESIGNS, JSON.stringify(list.slice(0, 60))); renderSaved(); toast(`Saved “${name}”`);
}
function loadDesign(d) {
  if (!d || !Array.isArray(d.layers)) throw new Error('Not a Motif Lab design');
  state = normalize(d); selectedId = state.layers[0]?.id ?? null; syncArtboardInputs(); renderAll(); commit();
}
function normalize(d) {
  const s = JSON.parse(JSON.stringify(d));
  s.artboard = { bg: '#f4f6fa', garment: 'none', garmentColor: '#eef1f5', showPrint: false, ...(s.artboard || {}) };
  s.render = { ...defaultRender(), ...(s.render || {}) };
  s.layers = s.layers.map((l) => {
    const id = l.motif || LEGACY[l.type] || 'chevron--classic-v';
    const base = mkLayer(id);
    const o = { ...base, ...l, motif: BY_ID.has(id) ? id : LEGACY[id] || base.motif };
    if (l.apex !== undefined && l.detail === undefined) o.detail = l.apex;
    if (l.turns !== undefined && l.density === undefined) o.density = l.turns;
    if (l.type && !l.motif && l.repeat === 'grid') o.count = Math.max(2, Math.round(Math.sqrt(l.count * 3)));
    delete o.type; delete o.apex; delete o.turns;
    return o;
  });
  return s;
}
function initFiles() {
  const dlg = $('#dlg-files');
  const open = () => { renderSaved(); $('#save-name').value = ''; dlg.showModal(); };
  $('#btn-files').addEventListener('click', open); $('#btn-files-m').addEventListener('click', () => { closeMenu(); open(); });
  $('#btn-save').addEventListener('click', () => saveDesign($('#save-name').value));
  $('#saved-list').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const list = loadDesigns();
    if (b.dataset.load) { loadDesign(list[+b.dataset.load].design); dlg.close(); toast(`Opened “${list[+b.dataset.load].name}”`); }
    if (b.dataset.del) { list.splice(+b.dataset.del, 1); localStorage.setItem(LS_DESIGNS, JSON.stringify(list)); renderSaved(); }
  });
  $('#inp-import').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { const j = JSON.parse(await f.text()); loadDesign(j.design || j); dlg.close(); toast('Design imported'); } catch (err) { toast('That file is not a Motif Lab design'); }
    e.target.value = '';
  });
}

/* ---------------- photoreal ---------------- */
let preview = null, photoMod = null, photoReady = Promise.resolve(), inkVer = 0, photoT = 0;
const defaultRender = () => ({ fabric: 'linen', print: 'screen', form: 'swatch', env: 'studio', quality: 'performance', light: 35, autoRotate: false });
const R_OPTS = [
  ['form', 'Form', { swatch: 'Flat swatch', folded: 'Folded cloth', drape: 'Draped cloth', tee: 'Tee', bomber: 'Bomber' }],
  ['fabric', 'Fabric', { linen: 'Linen', wool: 'Wool', silk: 'Silk satin', denim: 'Denim', leather: 'Leather' }],
  ['print', 'Print method', { screen: 'Screen print', embroidery: 'Embroidery', jacquard: 'Woven jacquard', foil: 'Foil' }],
  ['env', 'Lighting', { studio: 'Studio softbox', daylight: 'Daylight window', golden: 'Golden hour', gallery: 'Gallery cool' }],
  ['quality', 'Quality', { performance: 'Fast (iPhone)', high: 'High (2K maps + shadows)' }],
];
function renderRenderCtrls() {
  const r = state.render;
  $('#render-ctrls').innerHTML = R_OPTS.map(([k, label, opts]) => `<div class="ctrl"><span class="ctrl-label">${label}</span><div class="opts">${Object.entries(opts).map(([v, t]) => `<button class="opt" data-rk="${k}" data-rv="${v}" aria-pressed="${r[k] === v}" data-testid="button-render-${k}-${v}">${t}</button>`).join('')}</div></div>`).join('') +
    `<div class="ctrl"><div class="ctrl-head"><label class="ctrl-label" for="inp-light">Key light angle</label><span class="ctrl-value" id="val-light">${r.light}°</span></div><input type="range" id="inp-light" min="0" max="360" step="1" value="${r.light}" data-testid="input-light"/></div>
     <label class="tool-check"><input type="checkbox" id="chk-rotate" ${r.autoRotate ? 'checked' : ''} data-testid="input-autorotate"/><span>Turntable spin</span></label><div class="perf" id="perf"></div>`;
}
function initRenderCtrls() {
  renderRenderCtrls();
  const box = $('#render-ctrls');
  box.addEventListener('click', (e) => {
    const b = e.target.closest('.opt'); if (!b) return;
    state.render[b.dataset.rk] = b.dataset.rv;
    $$(`.opt[data-rk="${b.dataset.rk}"]`).forEach((x) => x.setAttribute('aria-pressed', x === b));
    if (preview) { setPhotoStatus(b.dataset.rk === 'form' && b.dataset.rv === 'drape' ? 'Draping cloth…' : 'Weaving fabric…'); requestAnimationFrame(() => setTimeout(() => { preview.set({ [b.dataset.rk]: b.dataset.rv }); setPhotoStatus(''); }, 30)); }
    else if (ui.mode !== 'photo') setMode('photo');
    commit();
  });
  box.addEventListener('input', (e) => {
    if (e.target.id === 'inp-light') { state.render.light = +e.target.value; $('#val-light').textContent = `${state.render.light}°`; preview && preview.set({ light: state.render.light }); }
  });
  box.addEventListener('change', (e) => {
    if (e.target.id === 'chk-rotate') { state.render.autoRotate = e.target.checked; preview && preview.set({ autoRotate: state.render.autoRotate }); }
    commit();
  });
  setInterval(() => { if (preview && ui.mode === 'photo') { const s = preview.state(); $('#perf').textContent = `${s.fps || '—'} fps while moving · ${s.texSize}px maps · bake ${window.__photorealBakeMs ?? '—'} ms`; } }, 1000);
}
function setPhotoStatus(t) { const s = $('#pr-status'); if (s) s.textContent = t; }
function webglOK() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
async function updatePhotoInk(force) {
  if (!preview) return;
  const size = state.render.quality === 'high' ? 2048 : 1024;
  const c = await rasterize(buildSVG({ bg: false, garment: false, size }), size);
  c.__ver = ++inkVer;
  const rib = state.layers[0]?.accent || '#1d2a3a';
  preview.setInk(c, state.artboard.garmentColor, rib);
}
function schedulePhotoUpdate() { if (!preview || ui.mode !== 'photo') return; clearTimeout(photoT); photoT = setTimeout(() => updatePhotoInk(), 350); }
async function setMode(mode) {
  ui.mode = mode;
  $$('.seg').forEach((s) => { const on = s.dataset.mode === mode; s.classList.toggle('is-active', on); s.setAttribute('aria-selected', on); });
  const photo = mode === 'photo';
  $('#artboard').toggleAttribute('hidden', photo); $('#pr-view').hidden = !photo;
  $('#render-hint').hidden = photo;
  if (isMobile() && photo) setTab('render');
  if (!photo) return;
  if (!preview) {
    photoReady = (async () => {
      if (!webglOK()) { setPhotoStatus('Photoreal preview needs WebGL. Turn it on in your browser settings, or keep designing in Design mode.'); return; }
      setPhotoStatus('Loading 3D studio…');
      try {
        photoMod = photoMod || (await import('./photoreal.bundle.js'));
        preview = photoMod.createPreview($('#pr-view'));
        window.__preview = preview;
        preview.set({ ...state.render });
        setPhotoStatus('Weaving fabric…');
        await updatePhotoInk(true);
        setPhotoStatus('');
      } catch (err) { console.error(err); setPhotoStatus('Photoreal preview could not start on this device.'); }
    })();
    await photoReady;
  } else { await updatePhotoInk(); }
}

/* ---------------- mobile sheet ---------------- */
const isMobile = () => matchMedia('(max-width: 1023.98px)').matches;
function setTab(tab) {
  const sh = $('#sheet'); sh.dataset.tab = tab;
  $$('.tab').forEach((t) => { const on = t.dataset.tab === tab; t.classList.toggle('is-active', on); t.setAttribute('aria-selected', on); });
  if (sh.dataset.state === 'peek') setSheet('half');
}
function setSheet(v) { $('#sheet').dataset.state = v; document.body.dataset.sheet = v; }
function initSheet() {
  setSheet('half');
  $$('.tab').forEach((t) => t.addEventListener('click', () => { if ($('#sheet').dataset.tab === t.dataset.tab) cycleSheet(); else setTab(t.dataset.tab); }));
  const order = ['peek', 'half', 'full'];
  function cycleSheet() { const sh = $('#sheet'); setSheet(order[(order.indexOf(sh.dataset.state) + 1) % 3]); }
  const h = $('#sheet-handle'); let y0 = null, st0;
  h.addEventListener('click', cycleSheet);
  h.addEventListener('pointerdown', (e) => { y0 = e.clientY; st0 = $('#sheet').dataset.state; });
  window.addEventListener('pointerup', (e) => {
    if (y0 === null) return; const dy = e.clientY - y0; y0 = null; if (Math.abs(dy) < 30) return;
    const i = order.indexOf(st0); setSheet(order[clamp(i + (dy < 0 ? 1 : -1), 0, 2)]);
  });
}

/* ---------------- menus, toast, keys ---------------- */
function closeMenu() { $('#menu-export').hidden = true; $('#btn-export').setAttribute('aria-expanded', 'false'); }
function initMenus() {
  $('#btn-export').addEventListener('click', (e) => { e.stopPropagation(); const m = $('#menu-export'); m.hidden = !m.hidden; $('#btn-export').setAttribute('aria-expanded', String(!m.hidden)); });
  document.addEventListener('click', (e) => { if (!e.target.closest('.menu-wrap')) closeMenu(); });
  $('#btn-export-svg').addEventListener('click', () => { closeMenu(); exportSVG(); });
  $('#btn-export-png').addEventListener('click', () => { closeMenu(); exportPNG(); });
  $('#btn-export-photo').addEventListener('click', () => { closeMenu(); exportPhoto(); });
  $('#btn-export-photo2').addEventListener('click', exportPhoto);
  $('#btn-export-json').addEventListener('click', () => { closeMenu(); exportJSON(); });
  $('#btn-help').addEventListener('click', () => $('#dlg-help').showModal());
}
let toastT = 0;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1800); }
function initKeys() {
  document.addEventListener('keydown', (e) => {
    const typing = e.target.closest('input[type=text], input[type=search], textarea, select') || (e.target.type === 'range' && e.key.startsWith('Arrow'));
    const mod = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
    if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
    if (mod && k === 'y') { e.preventDefault(); redo(); return; }
    if (mod && k === 's') { e.preventDefault(); saveDesign(selected() ? motifOf(selected()).name : ''); return; }
    if (mod && k === 'e') { e.preventDefault(); exportPNG(); return; }
    if (typing || mod || e.altKey) return;
    const l = selected();
    if (e.key === '/') { e.preventDefault(); if (isMobile()) setTab('library'); $('#lib-search').focus(); }
    else if (e.key === '?') $('#dlg-help').showModal();
    else if (k === 'r') e.shiftKey ? shuffleAll() : randomFromFamily();
    else if (k === 'p') setMode(ui.mode === 'photo' ? 'design' : 'photo');
    else if (k === 'd') dupSelected();
    else if (k === 'n' && l) applyMotif(l.motif, { asNew: true });
    else if (k === 'f' && l) { toggleFav(l.motif); toast(favs.has(l.motif) ? 'Added to favorites' : 'Removed from favorites'); }
    else if (k === 'h' && l) { l.visible = !l.visible; renderAll(); commit(); }
    else if (e.key === '[') stepMotif(-1);
    else if (e.key === ']') stepMotif(1);
    else if ((e.key === 'Delete' || e.key === 'Backspace') && l) { e.preventDefault(); deleteSelected(); }
    else if (e.key.startsWith('Arrow') && l && ui.mode === 'design') {
      e.preventDefault(); const st = e.shiftKey ? 0.05 : 0.01;
      if (e.key === 'ArrowLeft') l.x = clamp(l.x - st, 0, 1); if (e.key === 'ArrowRight') l.x = clamp(l.x + st, 0, 1);
      if (e.key === 'ArrowUp') l.y = clamp(l.y - st, 0, 1); if (e.key === 'ArrowDown') l.y = clamp(l.y + st, 0, 1);
      renderArtboard(); renderParams(); clearTimeout(initKeys.t); initKeys.t = setTimeout(commit, 300);
    }
  });
}

/* ---------------- init ---------------- */
function renderAll() { renderLayers(); renderParams(); renderArtboard(); }
function defaultState() {
  const p = PRESETS['Stack']();
  return { version: 2, layers: p.layers, artboard: { bg: p.bg, garment: 'none', garmentColor: '#eef1f5', showPrint: false }, render: defaultRender() };
}
function init() {
  try { const a = JSON.parse(localStorage.getItem(LS_AUTOSAVE) || 'null'); state = a && Array.isArray(a.layers) ? normalize(a) : defaultState(); } catch (e) { state = defaultState(); }
  selectedId = state.layers[0]?.id ?? null;
  initLibrary(); initStyle(); initFiles(); initMenus(); initKeys(); initSheet(); initRenderCtrls(); bindParams(); bindDrag();
  renderAll(); syncArtboardInputs(); commit();
  $('#btn-undo').addEventListener('click', undo); $('#btn-redo').addEventListener('click', redo);
  $('#btn-add').addEventListener('click', () => { const l = selected(); applyMotif(l ? l.motif : 'chevron--classic-v', { asNew: true }); });
  $('#btn-del').addEventListener('click', deleteSelected); $('#btn-dup').addEventListener('click', dupSelected);
  $('#btn-up').addEventListener('click', () => moveSelected(-1)); $('#btn-down').addEventListener('click', () => moveSelected(1));
  $('#btn-family-random').addEventListener('click', randomFromFamily); $('#btn-randomize').addEventListener('click', shuffleAll);
  $$('.seg').forEach((s) => s.addEventListener('click', () => setMode(s.dataset.mode)));
  $('#layer-list').addEventListener('click', (e) => {
    const item = e.target.closest('.layer-item'); if (!item) return;
    const l = state.layers.find((x) => x.id === item.dataset.layer); if (!l) return;
    if (e.target.closest('[data-act="vis"]')) { l.visible = !l.visible; renderLayers(); renderArtboard(); commit(); }
    else selectLayer(l.id);
  });
  $('#layer-list').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { const it = e.target.closest('.layer-item'); if (it) { e.preventDefault(); selectLayer(it.dataset.layer); } } });
}

/* test / automation hooks */
window.MotifLab = {
  REGISTRY, FAMILIES, REPEATS, get state() { return state; }, setMode, exportSVG, exportPNG, exportPhoto, exportJSON, applyMotif, applyPreset, undo, redo, saveDesign,
  selectLayer, buildSVG, loadDesign, renderAll,
  /* renders every motif through the real artboard pipeline; returns failures */
  testAll(repeats = ['grid']) {
    const fails = []; const keep = JSON.stringify(state); let n = 0;
    for (const m of REGISTRY) for (const r of repeats) {
      try {
        const l = mkLayer(m.id, { repeat: r, count: 3 });
        const { def, body } = layerParts(l);
        if (!def || !body || /NaN|undefined/.test(def + body)) throw new Error('bad svg');
        n++;
      } catch (e) { fails.push(`${m.id}/${r}: ${e.message}`); }
    }
    state = JSON.parse(keep);
    return { checked: n, fails };
  },
};
document.addEventListener('DOMContentLoaded', init);
