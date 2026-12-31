// The Great Hall launch film on the front door.
// First visit: the poster fills the screen with "Play the Film" and "Enter the Hall". Play runs the film inline with
// sound (only after the tap, never autoplay with sound); when it ends or is skipped the overlay fades into the hall.
// localStorage remembers the visit, so returning visitors go straight in. "The Film" in the top bar replays it.
// The video is not fetched until Play (preload="none", src set on Play). Paths are relative (web3-safe).
// ?film=1 forces the overlay, ?film=0 hides it; ?room= deep links and ?shot screenshots never show it on load.
// Loaded as a small classic script before the hall's bundle, so the poster and Play work while the 3D still loads.
// main.js picks it up from window.__ghFilm and hooks the hall in with setHooks().
(function () {
var SRC = './film/great-hall-film.mp4';
var POSTER = './film/great-hall-film-poster.jpg';
var KEY = 'gh.filmSeen';

function filmWanted(params) {
  const q = params.get('film');
  if (q === '1') return true;
  if (q === '0' || params.has('shot') || params.get('room')) return false;
  try { if (localStorage.getItem(KEY)) return false; } catch (e) { /* private mode: show it */ }
  return true;
}

function createFilm({ onOpen = () => {}, onClose = () => {} } = {}) {
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const wrap = el('div'); wrap.id = 'film';
  wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.setAttribute('aria-label', 'The Great Hall launch film');
  wrap.setAttribute('aria-hidden', 'true');
  const stage = el('div', 'film-stage');
  const poster = el('img', 'film-poster'); poster.alt = 'The Great Hall, SmoknMirrorz A.C.T., Artist Co-operative Trust'; poster.decoding = 'async';
  const video = el('video', 'film-video');
  video.preload = 'none'; video.playsInline = true; video.controls = false;
  video.setAttribute('playsinline', ''); video.setAttribute('webkit-playsinline', ''); video.setAttribute('preload', 'none');
  const backdrop = el('img', 'film-backdrop'); backdrop.alt = ''; backdrop.setAttribute('aria-hidden', 'true'); backdrop.decoding = 'async';
  stage.append(backdrop, poster, video);
  const ui = el('div', 'film-ui');
  const play = el('button', 'film-play'); play.type = 'button';
  play.innerHTML = '<span class="film-tri" aria-hidden="true"></span><span>Play the Film</span>';
  const meta = el('div', 'film-meta', '32 seconds · sound on');
  const enter = el('button', 'film-enter', 'Enter the Hall'); enter.type = 'button';
  const row = el('div', 'film-row');
  row.append(play, enter);
  ui.append(row, meta);
  const skip = el('button', 'film-skip', 'Enter the Hall'); skip.type = 'button';
  const spin = el('div', 'film-spin'); spin.setAttribute('aria-hidden', 'true');
  wrap.append(stage, ui, spin, skip);

  let isOpen = false, hideTimer = 0;
  const remember = () => { try { localStorage.setItem(KEY, '1'); } catch (e) { /* ignore */ } };

  function open({ autoplay = false } = {}) {
    clearTimeout(hideTimer);
    if (!wrap.isConnected) document.body.appendChild(wrap);
    poster.src = POSTER; backdrop.src = POSTER;
    wrap.classList.remove('playing', 'gone', 'waiting');
    wrap.classList.add('on');
    wrap.setAttribute('aria-hidden', 'false');
    if (!isOpen) { isOpen = true; onOpen(); }
    // a replay from the top bar is already a tap, so the film can start with sound straight away
    if (autoplay) start(); else setTimeout(() => play.focus({ preventScroll: true }), 60);
  }
  function close() {
    if (!isOpen) return;
    isOpen = false;
    remember();
    video.pause();
    wrap.classList.add('gone');
    wrap.setAttribute('aria-hidden', 'true');
    hideTimer = setTimeout(() => {
      wrap.classList.remove('on', 'playing', 'gone', 'waiting');
      // release the file so a replay starts clean and nothing streams in the background
      video.removeAttribute('src'); video.load();
    }, 900);
    onClose();
  }
  function start() {
    remember();
    if (!video.getAttribute('src')) video.src = SRC;
    try { video.currentTime = 0; } catch (e) { /* not loaded yet */ }
    video.muted = false; video.volume = 1;
    wrap.classList.add('playing', 'waiting');
    const p = video.play();
    if (p && p.catch) p.catch((err) => {
      // sound blocked (should not happen after a tap): play muted rather than not at all
      if (err && err.name === 'NotAllowedError') { video.muted = true; video.play().catch(() => close()); } else { console.warn('film could not play', err); close(); }
    });
    skip.focus({ preventScroll: true });
  }
  video.addEventListener('playing', () => wrap.classList.remove('waiting'));
  video.addEventListener('waiting', () => wrap.classList.add('waiting'));
  video.addEventListener('ended', close);
  video.addEventListener('error', () => { if (isOpen && video.getAttribute('src')) { console.warn('film unavailable'); close(); } });
  play.addEventListener('click', (e) => { e.stopPropagation(); start(); });
  enter.addEventListener('click', (e) => { e.stopPropagation(); close(); });
  skip.addEventListener('click', (e) => { e.stopPropagation(); close(); });
  // tapping the playing film toggles pause; the overlay never passes clicks to the hall
  stage.addEventListener('click', (e) => { e.stopPropagation(); if (wrap.classList.contains('playing')) { if (video.paused) video.play().catch(() => {}); else video.pause(); } });
  wrap.addEventListener('pointerdown', (e) => e.stopPropagation());
  window.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
  }, true);

  return { open, close, isOpen: () => isOpen, video, el: wrap };
}

  var params = new URLSearchParams(location.search);
  var hooks = { open: function () {}, close: function () {} };
  var film = createFilm({ onOpen: function () { hooks.open(); }, onClose: function () { hooks.close(); } });
  film.firstShown = filmWanted(params);
  film.setHooks = function (h) { hooks = h; };
  window.__ghFilm = film;
  if (film.firstShown) film.open();
})();
