// HTML overlay: loader, wordmark, hints, captions, reading panels, sound toggle, room menu, Khephra's tour bar.
import { PALETTE } from './content.js';

export function createUI({ isTouch, hints, brand, plaque }) {
  const $ = (id) => document.getElementById(id);
  const loader = $('loader'), hud = $('hud'), hint = $('hint'), skip = $('skip'), cap = $('caption');
  const panel = $('panel'), card = panel.querySelector('.card'), pDot = $('p-dot'), pKicker = $('p-kicker'), pTitle = $('p-title'), pBody = $('p-body'), pStatus = $('p-status'), pClose = $('p-close'), pSign = $('p-sign'), pChip = $('p-chip');
  const soundBtn = $('sound'), roomsBtn = $('rooms-btn'), rooms = $('rooms'), roomList = $('room-list'), minimap = $('minimap'), tourBtn = $('tour-btn');
  const tour = $('tour'), tourLine = $('tour-line'), tourStep = $('tour-step'), tourYes = $('tour-yes'), tourNo = $('tour-no'), tourRead = $('tour-read');
  $('brand-name').textContent = brand.name;
  $('brand-sub').textContent = brand.sub;
  hint.textContent = isTouch ? hints.touch : hints.desktop;
  skip.textContent = isTouch ? 'Tap to skip the flight' : 'Click to skip the flight';

  let open = false, closeCb = () => {}, skipCb = () => {}, capTimer = 0, actionCb = () => {};
  skip.addEventListener('click', (e) => { e.stopPropagation(); skipCb(); });
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  function show(o) {
    pDot.style.background = PALETTE[o.color] || PALETTE.saffron;
    pKicker.textContent = o.kicker;
    pTitle.textContent = o.title;
    pBody.innerHTML = '';
    pChip.innerHTML = '';
    card.classList.toggle('wide', !!o.wide);
    if (o.chip) { const c = el('span', 'chip', o.chip); pChip.appendChild(c); }
    if (o.lede) pBody.appendChild(el('p', 'lede', o.lede));
    if (o.video) {
      const v = el('video', 'art-view'); v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true; v.controls = true;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.poster = o.video.poster || '';
      for (const u of o.video.srcs) { const s = el('source'); s.src = u; s.type = u.endsWith('.webm') ? 'video/webm' : 'video/mp4'; v.appendChild(s); }
      pBody.appendChild(v); const p = v.play(); if (p && p.catch) p.catch(() => {});
    } else if (o.image) { const im = el('img', 'art-view'); im.src = o.image.src; im.alt = o.image.alt || ''; im.decoding = 'async'; pBody.appendChild(im); }
    if (o.action) {
      const b = el('button', 'action', o.action.label); b.type = 'button';
      b.addEventListener('click', (e) => { e.stopPropagation(); actionCb(o.action.href); });
      pBody.appendChild(b);
    }
    for (const para of o.body || []) pBody.appendChild(el('p', null, para));
    for (const s of o.sections || []) {
      const sec = el('section', 'sec');
      const h = el('h3', null, s.h); sec.appendChild(h);
      if (s.tag) sec.appendChild(el('span', 'tag', s.tag));
      for (const para of s.p || []) sec.appendChild(el('p', null, para));
      if (s.list) { const ul = el('ul'); for (const li of s.list) ul.appendChild(el('li', null, li)); sec.appendChild(ul); }
      if (s.steps) { const ol = el('ol'); for (const li of s.steps) ol.appendChild(el('li', null, li)); sec.appendChild(ol); }
      if (s.excerpt) { const q = el('blockquote', 'excerpt', s.excerpt); sec.appendChild(q); }
      pBody.appendChild(sec);
    }
    if (o.credit) pBody.appendChild(el('p', 'credit', o.credit));
    pStatus.textContent = o.status || '';
    pStatus.style.display = o.status ? '' : 'none';
    pSign.innerHTML = '';
    if (o.sign) {
      const s = el('div', 'sig', o.sign), r = el('div', 'role', o.role);
      pSign.append(s, r);
    }
    pClose.textContent = o.closeLabel || 'Back to the hall';
    card.scrollTop = 0;
    panel.classList.add('open');
    panel.setAttribute('aria-hidden', 'false');
    open = true;
    setTimeout(() => pClose.focus({ preventScroll: true }), 50);
  }
  function close() {
    if (!open) return;
    for (const v of pBody.querySelectorAll('video')) v.pause();
    panel.classList.remove('open');
    panel.setAttribute('aria-hidden', 'true');
    open = false;
    closeCb();
  }
  pClose.addEventListener('click', close);
  panel.addEventListener('click', (e) => { if (e.target === panel) close(); });

  // ------------------------------------------------------------ sound toggle
  let soundCb = () => {};
  soundBtn.addEventListener('click', (e) => { e.stopPropagation(); soundCb(); });
  function setSound({ muted, started }) {
    const on = started && !muted;
    soundBtn.classList.toggle('on', on);
    soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    soundBtn.querySelector('.lbl').textContent = muted ? 'Sound off' : 'Sound on';
    soundBtn.setAttribute('aria-label', muted ? 'Turn sound on' : 'Mute sound');
  }

  // ------------------------------------------------------------ rooms menu + minimap
  let roomsOpen = false, goCb = () => {}, tourCb = () => {}, mapData = null;
  function setRooms(v) {
    roomsOpen = v;
    rooms.classList.toggle('open', v);
    rooms.setAttribute('aria-hidden', v ? 'false' : 'true');
    roomsBtn.setAttribute('aria-expanded', v ? 'true' : 'false');
  }
  roomsBtn.addEventListener('click', (e) => { e.stopPropagation(); setRooms(!roomsOpen); });
  tourBtn.addEventListener('click', (e) => { e.stopPropagation(); setRooms(false); tourCb(); });
  function buildRooms(list, roomsGeo) {
    roomList.innerHTML = '';
    for (const r of list) {
      const b = el('button', 'room', r.label);
      b.type = 'button';
      b.style.setProperty('--dot', PALETTE[r.color] || PALETTE.white);
      b.addEventListener('click', (e) => { e.stopPropagation(); setRooms(false); goCb(r.id); });
      roomList.appendChild(b);
    }
    // map bounds
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const g of Object.values(roomsGeo)) { x0 = Math.min(x0, g.x0); x1 = Math.max(x1, g.x1); z0 = Math.min(z0, g.z0); z1 = Math.max(z1, g.z1); }
    mapData = { list, roomsGeo, x0, x1, z0, z1 };
    minimap.addEventListener('click', (e) => {
      e.stopPropagation();
      const rect = minimap.getBoundingClientRect();
      const px = (e.clientX - rect.left) * (minimap.width / rect.width), py = (e.clientY - rect.top) * (minimap.height / rect.height);
      const [wx, wz] = fromMap(px, py);
      for (const [id, g] of Object.entries(roomsGeo)) if (wx >= g.x0 && wx <= g.x1 && wz >= g.z0 && wz <= g.z1) { setRooms(false); goCb(id); return; }
    });
  }
  function mapXf() {
    const { x0, x1, z0, z1 } = mapData, W = minimap.width, Hh = minimap.height, m = 14;
    const s = Math.min((W - m * 2) / (x1 - x0), (Hh - m * 2) / (z1 - z0));
    const ox = (W - (x1 - x0) * s) / 2, oy = (Hh - (z1 - z0) * s) / 2;
    return { s, ox, oy };
  }
  // north (−z) is up on the map
  function toMap(x, z) { const { s, ox, oy } = mapXf(); return [ox + (x - mapData.x0) * s, oy + (z - mapData.z0) * s]; }
  function fromMap(px, py) { const { s, ox, oy } = mapXf(); return [mapData.x0 + (px - ox) / s, mapData.z0 + (py - oy) / s]; }
  function drawMap(pos, yawDeg, current) {
    if (!mapData || !roomsOpen) return;
    const ctx = minimap.getContext('2d');
    ctx.clearRect(0, 0, minimap.width, minimap.height);
    for (const r of mapData.list) {
      const g = mapData.roomsGeo[r.id]; if (!g) continue;
      const [ax, ay] = toMap(g.x0, g.z0), [bx, by] = toMap(g.x1, g.z1);
      ctx.fillStyle = r.id === current ? 'rgba(244,196,48,0.55)' : 'rgba(31,79,216,0.55)';
      ctx.fillRect(ax, ay, bx - ax, by - ay);
      ctx.fillStyle = PALETTE[r.color] || PALETTE.white;
      ctx.beginPath(); ctx.arc((ax + bx) / 2, (ay + by) / 2, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    const [px, py] = toMap(pos.x, pos.z), yr = yawDeg * Math.PI / 180;
    const fx = -Math.sin(yr), fz = -Math.cos(yr);
    ctx.save(); ctx.translate(px, py); ctx.rotate(Math.atan2(fx, -fz));
    ctx.fillStyle = PALETTE.white; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 6); ctx.lineTo(0, 3); ctx.lineTo(-6, 6); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // ------------------------------------------------------------ Khephra's tour bar
  let tourOpen = false, yesCb = () => {}, noCb = () => {}, readCb = null;
  tourYes.addEventListener('click', (e) => { e.stopPropagation(); yesCb(); });
  tourNo.addEventListener('click', (e) => { e.stopPropagation(); noCb(); });
  tourRead.addEventListener('click', (e) => { e.stopPropagation(); if (readCb) readCb(); });
  function say({ line, step = '', yes = null, no = null, read = null, onYes, onNo, onRead }) {
    tourLine.textContent = line;
    tourStep.textContent = step;
    tourYes.textContent = yes || ''; tourYes.style.display = yes ? '' : 'none';
    tourNo.textContent = no || ''; tourNo.style.display = no ? '' : 'none';
    tourRead.textContent = read || ''; tourRead.style.display = read ? '' : 'none';
    yesCb = onYes || (() => {}); noCb = onNo || (() => {}); readCb = onRead || null;
    tour.classList.add('open'); tour.setAttribute('aria-hidden', 'false'); tourOpen = true;
    hint.classList.add('dim');
  }
  function hush() { tour.classList.remove('open'); tour.setAttribute('aria-hidden', 'true'); tourOpen = false; }

  return {
    ready() {
      loader.classList.add('gone'); hud.classList.add('on'); $('topbar').classList.add('on');
      // keep the plain HTML links reachable after the 3D hall is up, so navigation never depends on the canvas
      var nav = document.getElementById('site-nav'); if (nav) nav.classList.add('on');
      // tell the boot guard the hall is up: it stops its stall timers and clears any loading note
      if (typeof window.__hallMarkReady === 'function') window.__hallMarkReady();
    },
    introDone() { skip.classList.add('gone'); hint.classList.add('on'); setTimeout(() => hint.classList.add('dim'), 9000); },
    setSub(text) { $('brand-sub').textContent = text; },
    caption(text, ms = 3000) {
      cap.textContent = text; cap.classList.add('on');
      clearTimeout(capTimer); capTimer = setTimeout(() => cap.classList.remove('on'), ms);
    },
    openPortal(o) { show({ color: o.color, kicker: o.kicker, title: o.name, body: [o.body], status: o.status }); },
    openPlaque() { show({ color: 'saffron', kicker: plaque.kicker, title: plaque.title, body: plaque.body, sign: plaque.sign, role: plaque.role }); },
    openOffice(o) {
      show({ wide: true, color: o.color, kicker: o.kicker, title: o.title, lede: o.lede, chip: o.status, sections: o.sections, credit: o.credit, sign: o.sign, role: o.role, action: o.action, closeLabel: 'Back to the room' });
    },
    openArt(a) {
      show({ wide: true, color: 'saffron', kicker: a.kicker, title: a.title, image: { src: a.full || a.src, alt: a.title }, video: a.video ? { srcs: a.video, poster: a.src } : null, credit: a.credit, closeLabel: 'Back to the room' });
    },
    isOpen: () => open,
    close,
    onClose(cb) { closeCb = cb; },
    onSkip(cb) { skipCb = cb; },
    onAction(cb) { actionCb = cb; },
    onSound(cb) { soundCb = cb; },
    setSound,
    buildRooms,
    onGo(cb) { goCb = cb; },
    onTour(cb) { tourCb = cb; },
    roomsOpen: () => roomsOpen,
    closeRooms: () => setRooms(false),
    drawMap,
    say, hush,
    tourOpen: () => tourOpen,
    fatal(msg) { loader.querySelector('.l-text').textContent = msg; loader.classList.add('fatal'); }
  };
}
