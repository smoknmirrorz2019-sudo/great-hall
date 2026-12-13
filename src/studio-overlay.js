// Full-screen in-world overlay that opens another page of the Mothership (the Jewelry Studio, Studio Alley) in an iframe,
// with a large "Back to the Hall" button and Escape to close. The host pauses the hall while it is open.
export function createStudioOverlay({ title, back, onOpen = () => {}, onClose = () => {} }) {
  const root = document.createElement('div');
  root.id = 'studio';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-hidden', 'true');
  root.setAttribute('aria-label', title);
  root.innerHTML = `
    <div class="studio-bar">
      <button id="studio-back" type="button"><span class="studio-arrow" aria-hidden="true">\u2190</span><span>${back}</span></button>
      <div class="studio-title"><span class="studio-gem" aria-hidden="true">\u25C6</span><span>${title}</span></div>
    </div>
    <div class="studio-frame">
      <div class="studio-wait" role="status">Opening the ${title}</div>
    </div>`;
  document.body.appendChild(root);
  const btn = root.querySelector('#studio-back');
  const holder = root.querySelector('.studio-frame');
  const wait = root.querySelector('.studio-wait');
  let frame = null, open = false, lastFocus = null, current = '';

  // Escape inside the studio: let the studio's own lightbox close first, then close the overlay
  function hookFrameKeys() {
    try {
      const w = frame.contentWindow, d = w.document;
      w.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || !open) return;
        const busy = d.body && (d.body.classList.contains('sc-locked') || d.querySelector('dialog[open]'));
        if (busy) return;
        e.preventDefault();
        close();
      }, true);
    } catch { /* another origin: the Back button and the parent's Escape still work */ }
  }

  const titleEl = root.querySelector('.studio-title span:last-child');
  function show(href, opts = {}) {
    const t = opts.title || title;
    titleEl.textContent = t; root.setAttribute('aria-label', t); wait.textContent = 'Opening the ' + t;
    lastFocus = document.activeElement;
    if (!frame || current !== href) {
      if (frame) frame.remove();
      frame = document.createElement('iframe');
      frame.title = t;
      frame.allow = 'fullscreen; clipboard-write; accelerometer; gyroscope; magnetometer';
      frame.setAttribute('allowfullscreen', '');
      frame.addEventListener('load', () => { wait.classList.add('gone'); hookFrameKeys(); });
      wait.classList.remove('gone');
      frame.src = href;
      holder.appendChild(frame);
      current = href;
    }
    root.classList.add('open');
    root.setAttribute('aria-hidden', 'false');
    open = true;
    onOpen();
    setTimeout(() => btn.focus({ preventScroll: true }), 60);
  }
  function close() {
    if (!open) return;
    root.classList.remove('open');
    root.setAttribute('aria-hidden', 'true');
    open = false;
    // unload the studio so its own 3D view stops drawing behind the hall
    if (frame) { frame.remove(); frame = null; current = ''; }
    onClose();
    const c = document.getElementById('app');
    try { (lastFocus && lastFocus !== document.body ? lastFocus : c).focus({ preventScroll: true }); } catch {}
  }
  btn.addEventListener('click', (e) => { e.stopPropagation(); close(); });
  window.addEventListener('keydown', (e) => { if (open && e.key === 'Escape') { e.stopImmediatePropagation(); close(); } }, true);

  return { open: show, close, isOpen: () => open, frame: () => frame, src: () => current, root };
}
