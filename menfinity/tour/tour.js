/* Showroom walkthrough engine. Plain JS, no libraries, relative paths only.
   Reads window.TOUR (rooms.js). Drag / swipe / arrow keys pan a wide photoreal room.
   No gyro (off by design), no sound. Deep link: ?room=<id> (gateway safe, no routes). */
(function () {
  'use strict';
  var T = window.TOUR;
  if (!T || !T.rooms || !T.rooms.length) return;
  if (window.self !== window.top) document.documentElement.classList.add('embedded');

  var $ = function (s) { return document.querySelector(s); };
  var stage = $('#stage'), pan = $('#pan'), img = $('#roomImg'), hsLayer = $('#hotspots');
  var tagN = $('#tagN'), tagT = $('#tagT'), tagS = $('#tagS'), loading = $('#loading');
  var dots = $('#dots'), hint = $('#hint');
  var prevB = $('#prev'), nextB = $('#next'), mapB = $('#mapBtn'), motionB = $('#motionBtn');
  var bg = $('#sheetBg'), sheet = $('#sheet'), sheetBody = $('#sheetBody');
  var movie = $('#movie'), video = $('#movieVideo'), movieCap = $('#movieCap');
  var RATIO = T.ratio || (1584 / 672);
  var idx = 0, scale = 1, W = 0, H = 0, x = 0, y = 0, vx = 0, raf = 0;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ----- layout and panning -----
  function layout(keepCenter) {
    var sw = stage.clientWidth, sh = stage.clientHeight;
    var cx = W ? (sw / 2 - x) / W : (T.rooms[idx].start || 0.5);
    var cy = H ? (sh / 2 - y) / H : 0.5;
    H = Math.max(sh, sw / RATIO); W = H * RATIO;
    pan.style.width = W + 'px'; pan.style.height = H + 'px';
    if (!keepCenter) { cx = T.rooms[idx].start || 0.5; cy = 0.5; }
    x = sw / 2 - cx * W; y = sh / 2 - cy * H; clamp(); apply();
  }
  function clamp() {
    var sw = stage.clientWidth, sh = stage.clientHeight;
    x = Math.min(0, Math.max(sw - W, x)); y = Math.min(0, Math.max(sh - H, y));
  }
  function apply() { pan.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)'; }

  var drag = null, moved = false;
  stage.addEventListener('pointerdown', function (e) {
    if (e.target.closest('.hs')) return;
    cancelAnimationFrame(raf); drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x0: x, y0: y, lx: e.clientX, lt: performance.now() };
    moved = false; vx = 0; stage.classList.add('dragging');
    try { stage.setPointerCapture(e.pointerId); } catch (_) {}
  });
  stage.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (Math.abs(dx) + Math.abs(dy) > 4) { moved = true; dismissHint(); }
    x = drag.x0 + dx; y = drag.y0 + dy; clamp(); apply();
    var now = performance.now(), dt = Math.max(1, now - drag.lt);
    vx = (e.clientX - drag.lx) / dt * 16; drag.lx = e.clientX; drag.lt = now;
  });
  function endDrag(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    drag = null; stage.classList.remove('dragging');
    if (Math.abs(vx) > 1) glide();
  }
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  function glide() {
    vx *= 0.94; x += vx; clamp(); apply();
    if (Math.abs(vx) > 0.3) raf = requestAnimationFrame(glide);
  }
  stage.addEventListener('wheel', function (e) {
    var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    x -= d; clamp(); apply(); dismissHint(); e.preventDefault();
  }, { passive: false });
  function nudge(dir) {
    cancelAnimationFrame(raf); var target = x - dir * stage.clientWidth * 0.6, start = x, t0 = performance.now();
    (function step(t) { var k = Math.min(1, (t - t0) / 380); k = 1 - Math.pow(1 - k, 3); x = start + (target - start) * k; clamp(); apply(); if (k < 1) raf = requestAnimationFrame(step); })(t0);
  }
  document.addEventListener('keydown', function (e) {
    if (movie.classList.contains('open') || sheet.classList.contains('open')) { if (e.key === 'Escape') { closeSheet(); closeMovie(); } return; }
    if (e.key === 'ArrowLeft') nudge(-1); else if (e.key === 'ArrowRight') nudge(1);
    else if (e.key === 'PageDown' || e.key === ']') go(idx + 1); else if (e.key === 'PageUp' || e.key === '[') go(idx - 1);
  });
  window.addEventListener('resize', function () { layout(true); });
  function dismissHint() { if (hint) hint.classList.add('gone'); }
  setTimeout(dismissHint, 6000);

  // ----- rooms -----
  function go(i, first) {
    if (i < 0 || i >= T.rooms.length) return;
    idx = i; var r = T.rooms[i];
    img.classList.remove('ready'); loading.hidden = false;
    img.onload = function () { img.classList.add('ready'); loading.hidden = true; preload(i + 1); };
    img.onerror = function () { loading.textContent = 'This room did not load. Try the next room.'; };
    img.src = T.dir + r.img; img.alt = r.title + ': ' + r.alt;
    tagN.textContent = 'Room ' + (i + 1) + ' of ' + T.rooms.length; tagT.textContent = r.title; tagS.textContent = r.sub;
    document.title = r.title + ' \u00b7 ' + T.name;
    hsLayer.innerHTML = '';
    (r.hotspots || []).forEach(function (h, k) {
      var b = document.createElement('button');
      b.className = 'hs' + (h.href ? ' link' : ''); b.type = 'button';
      b.style.left = (h.x * 100) + '%'; b.style.top = (h.y * 100) + '%';
      b.setAttribute('aria-label', h.title);
      b.innerHTML = '<span class="lbl">' + esc(h.label || h.title) + '</span>';
      b.addEventListener('click', function (e) { e.stopPropagation(); openHotspot(h); });
      hsLayer.appendChild(b);
    });
    prevB.disabled = i === 0; nextB.disabled = i === T.rooms.length - 1;
    Array.prototype.forEach.call(dots.children, function (d, k) { d.setAttribute('aria-current', k === i ? 'true' : 'false'); });
    motionB.hidden = !r.mp4;
    W = 0; layout(false);
    if (!first) { try { var u = new URL(location.href); u.searchParams.set('room', r.id); history.replaceState(null, '', u.search + u.hash); } catch (_) {} }
  }
  var pre = {};
  function preload(i) { if (i < T.rooms.length && !pre[i]) { pre[i] = new Image(); pre[i].src = T.dir + T.rooms[i].img; } }
  T.rooms.forEach(function (r, k) {
    var d = document.createElement('button'); d.type = 'button'; d.setAttribute('aria-label', 'Go to ' + r.title);
    d.addEventListener('click', function () { go(k); }); dots.appendChild(d);
  });
  prevB.addEventListener('click', function () { go(idx - 1); });
  nextB.addEventListener('click', function () { go(idx + 1); });

  // ----- sheets -----
  function openSheet(html) { sheetBody.innerHTML = html; bg.classList.add('open'); sheet.classList.add('open'); sheet.setAttribute('aria-hidden', 'false'); var c = sheet.querySelector('.close'); if (c) c.focus(); }
  function closeSheet() { bg.classList.remove('open'); sheet.classList.remove('open'); sheet.setAttribute('aria-hidden', 'true'); }
  bg.addEventListener('click', closeSheet);
  sheet.addEventListener('click', function (e) {
    if (e.target.closest('.close')) closeSheet();
    var g = e.target.closest('[data-go]'); if (g) { closeSheet(); go(+g.getAttribute('data-go')); }
  });
  function openHotspot(h) {
    var r = T.rooms[idx];
    openSheet('<button class="close" type="button" aria-label="Close">\u00d7</button>' +
      '<div class="kick">' + esc(r.title) + '</div><h2>' + esc(h.title) + '</h2><p>' + esc(h.text) + '</p>' +
      '<div class="row">' + (h.href ? '<a class="dbtn gold" href="' + esc(h.href) + '">' + esc(h.hrefLabel || 'Open') + ' \u2192</a>' : '') +
      (T.note ? '</div><p class="foot-note">' + esc(T.note) + '</p>' : '</div>'));
  }
  mapB.addEventListener('click', function () {
    var html = '<button class="close" type="button" aria-label="Close">\u00d7</button><div class="kick">' + esc(T.name) + '</div><h2>Floor plan</h2>' +
      '<div class="planmap">' + esc(T.planNote || 'Tap a room to walk in.') + '</div><div class="plan">';
    T.rooms.forEach(function (r, k) {
      html += '<button type="button" data-go="' + k + '" aria-current="' + (k === idx) + '"><img loading="lazy" src="' + T.dir + r.thumb + '" alt=""><span><small>Room ' + (k + 1) + '</small>' + esc(r.title) + '</span></button>';
    });
    html += '</div>' + (T.links ? '<div class="row">' + T.links.map(function (l) { return '<a class="dbtn' + (l.gold ? ' gold' : '') + '" href="' + esc(l.href) + '">' + esc(l.label) + '</a>'; }).join('') + '</div>' : '') +
      (T.note ? '<p class="foot-note">' + esc(T.note) + '</p>' : '');
    openSheet(html);
  });

  // ----- motion moments: free ffmpeg loops made from the stills, muted, tap to play -----
  motionB.addEventListener('click', function () {
    var r = T.rooms[idx]; if (!r.mp4) return;
    video.src = T.dir + r.mp4; video.poster = T.dir + r.img;
    movieCap.textContent = r.motion || r.title;
    movie.classList.add('open'); movie.setAttribute('aria-hidden', 'false');
    var p = video.play(); if (p && p.catch) p.catch(function () {});
  });
  function closeMovie() { video.pause(); video.removeAttribute('src'); video.load(); movie.classList.remove('open'); movie.setAttribute('aria-hidden', 'true'); }
  $('#movieClose').addEventListener('click', closeMovie);
  video.addEventListener('click', function () { if (video.paused) video.play(); else video.pause(); });

  // ----- start -----
  var start = 0;
  try { var q = new URLSearchParams(location.search).get('room'); T.rooms.forEach(function (r, k) { if (r.id === q) start = k; }); } catch (_) {}
  go(start, true);
})();
