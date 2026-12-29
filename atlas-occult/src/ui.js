// Small UI kit: bottom sheet, modal, toast, escaping.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const $ = (sel) => document.querySelector(sel);
let sheetStack = [];

function bind(root, acts) {
  root.querySelectorAll('[data-act]').forEach((el) => {
    const fn = acts[el.dataset.act];
    if (fn) el.addEventListener('click', (ev) => { ev.preventDefault(); fn(el.dataset.arg, el, ev); });
  });
}

// Opens the bottom sheet with html. acts maps data-act names to handlers.
// opts: {push, img, onMount, rerender}. rerender (fn) is used when the user goes Back to this view.
let current = null;
export function sheet(title, html, acts = {}, opts = {}) {
  const el = $('#sheet');
  const body = $('#sheet-body');
  if (body._cleanup) { body._cleanup(); body._cleanup = null; }
  if (opts.push && el.classList.contains('open') && current) sheetStack.push(current);
  else if (!opts.keepStack) sheetStack = [];
  current = { title, html, acts, opts: { ...opts, push: false, keepStack: false } };
  $('#sheet-title').textContent = title;
  body.innerHTML = (opts.img ? `<img class="sheet-hero" src="${opts.img}" alt="" loading="lazy">` : '') + html;
  bind(body, acts);
  el.classList.add('open');
  el.setAttribute('aria-hidden', 'false');
  $('#sheet-back').hidden = sheetStack.length === 0;
  body.scrollTop = 0;
  if (opts.onMount) opts.onMount(body);
  return body;
}
export function sheetBack() {
  const prev = sheetStack.pop();
  if (!prev) return closeSheet();
  const keep = sheetStack.slice();
  if (prev.opts.rerender) { prev.opts.rerender(); sheetStack = keep; $('#sheet-back').hidden = sheetStack.length === 0; return; }
  sheet(prev.title, prev.html, prev.acts, { ...prev.opts, keepStack: true });
}
export function closeSheet() {
  const el = $('#sheet');
  el.classList.remove('open');
  el.setAttribute('aria-hidden', 'true');
  sheetStack = []; current = null;
  const b = $('#sheet-body'); if (b._cleanup) { b._cleanup(); b._cleanup = null; }
}
export function sheetOpen() { return $('#sheet').classList.contains('open'); }

export function modal(html, acts = {}, onMount) {
  const m = $('#modal');
  const inner = $('#modal-inner');
  inner.innerHTML = html;
  bind(inner, acts);
  m.hidden = false;
  if (onMount) onMount(inner);
  return inner;
}
export function closeModal() {
  const inner = $('#modal-inner');
  if (inner._cleanup) { inner._cleanup(); inner._cleanup = null; }
  $('#modal').hidden = true; inner.innerHTML = '';
}

let toastTimer;
export function toast(msg) {
  const t = $('#toast');
  const d = document.createElement('div');
  d.className = 'toast-item';
  d.textContent = msg;
  t.appendChild(d);
  setTimeout(() => d.classList.add('out'), 3600);
  setTimeout(() => d.remove(), 4200);
}

export function bar(frac, label) {
  const p = Math.max(0, Math.min(1, frac));
  return `<div class="bar" role="progressbar" aria-valuenow="${Math.round(p * 100)}" aria-valuemin="0" aria-valuemax="100"><span style="width:${p * 100}%"></span></div>${label ? `<div class="bar-label">${esc(label)}</div>` : ''}`;
}

export function dialogue(speaker, line, role = '') {
  return `<div class="dlg ${role}"><div class="dlg-who">${esc(speaker)}</div><p>${line}</p></div>`;
}
