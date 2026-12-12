// Optional hyperspace intro: a 5 second muted clip from Marshall's OpenArt, played once per browser session before
// the arrival flight. Desktop high tier only (phones and ?q=low skip it), never with ?room= deep links or ?shot.
// ?intro=0 turns it off, ?intro=1 forces it. Any click, tap or key skips it; a missing or blocked video skips itself.
const SRC = new URL('./intro/hyperspace.mp4', import.meta.url).href;

export function createIntro({ enabled, onDone }) {
  const st = { active: false, done: !enabled };
  if (!enabled) return { get active() { return false; }, play() { onDone(); }, skip() {}, cancel() {} };
  const wrap = document.createElement('div');
  wrap.id = 'intro-video';
  wrap.setAttribute('aria-hidden', 'true');
  const v = document.createElement('video');
  v.muted = true; v.defaultMuted = true; v.playsInline = true; v.preload = 'auto';
  v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
  v.src = SRC;
  const btn = document.createElement('button');
  btn.type = 'button'; btn.id = 'intro-skip'; btn.textContent = 'Skip intro';
  wrap.append(v, btn);
  document.body.appendChild(wrap);
  let timer = 0;
  function finish() {
    if (st.done) return;
    st.done = true; st.active = false;
    clearTimeout(timer);
    try { sessionStorage.setItem('gh.introSeen', '1'); } catch (e) { /* private mode */ }
    wrap.classList.add('gone');
    setTimeout(() => { v.pause(); v.removeAttribute('src'); v.load(); wrap.remove(); }, 700);
    onDone();
  }
  v.addEventListener('ended', finish);
  v.addEventListener('error', () => { console.warn('intro video unavailable, skipping'); finish(); });
  wrap.addEventListener('pointerdown', (e) => { e.preventDefault(); finish(); });
  return {
    get active() { return st.active; },
    play() {
      if (st.done) { onDone(); return; }
      st.active = true;
      wrap.classList.add('on');
      const p = v.play();
      if (p && p.catch) p.catch(() => { console.warn('intro video could not autoplay, skipping'); finish(); });
      // never hold the visitor longer than the clip plus a little buffering
      timer = setTimeout(finish, 9000);
    },
    skip: finish,
    cancel() { if (!st.done) finish(); }
  };
}

export function introWanted({ params, high, isTouch, shot }) {
  const q = params.get('intro');
  if (shot || params.get('room')) return false;
  if (q === '1') return true;
  if (q === '0' || !high || isTouch) return false;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try { if (sessionStorage.getItem('gh.introSeen')) return false; } catch (e) { /* ignore */ }
  return true;
}
