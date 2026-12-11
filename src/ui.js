// HTML overlay: loader, wordmark, hints, captions and the small info panels.
import { PALETTE } from './content.js';

export function createUI({ isTouch, hints, brand, plaque }) {
  const $ = (id) => document.getElementById(id);
  const loader = $('loader'), hud = $('hud'), hint = $('hint'), skip = $('skip'), cap = $('caption');
  const panel = $('panel'), pDot = $('p-dot'), pKicker = $('p-kicker'), pTitle = $('p-title'), pBody = $('p-body'), pStatus = $('p-status'), pClose = $('p-close'), pSign = $('p-sign');
  $('brand-name').textContent = brand.name;
  $('brand-sub').textContent = brand.sub;
  hint.textContent = isTouch ? hints.touch : hints.desktop;
  skip.textContent = isTouch ? 'Tap to skip the flight' : 'Click to skip the flight';

  let open = false, closeCb = () => {}, skipCb = () => {}, capTimer = 0;
  skip.addEventListener('click', (e) => { e.stopPropagation(); skipCb(); });

  function show(o) {
    pDot.style.background = PALETTE[o.color] || PALETTE.saffron;
    pKicker.textContent = o.kicker;
    pTitle.textContent = o.title;
    pBody.innerHTML = '';
    for (const para of o.body) { const p = document.createElement('p'); p.textContent = para; pBody.appendChild(p); }
    pStatus.textContent = o.status || '';
    pStatus.style.display = o.status ? '' : 'none';
    pSign.innerHTML = '';
    if (o.sign) {
      const s = document.createElement('div'); s.className = 'sig'; s.textContent = o.sign;
      const r = document.createElement('div'); r.className = 'role'; r.textContent = o.role;
      pSign.append(s, r);
    }
    panel.classList.add('open');
    panel.setAttribute('aria-hidden', 'false');
    open = true;
    setTimeout(() => pClose.focus(), 50);
  }
  function close() {
    panel.classList.remove('open');
    panel.setAttribute('aria-hidden', 'true');
    open = false;
    closeCb();
  }
  pClose.addEventListener('click', close);
  panel.addEventListener('click', (e) => { if (e.target === panel) close(); });

  return {
    ready() { loader.classList.add('gone'); hud.classList.add('on'); },
    introDone() { skip.classList.add('gone'); hint.classList.add('on'); setTimeout(() => hint.classList.add('dim'), 9000); },
    caption(text, ms = 3000) {
      cap.textContent = text; cap.classList.add('on');
      clearTimeout(capTimer); capTimer = setTimeout(() => cap.classList.remove('on'), ms);
    },
    openPortal(o) { show({ color: o.color, kicker: o.kicker, title: o.name, body: [o.body], status: o.status }); },
    openPlaque() { show({ color: 'saffron', kicker: plaque.kicker, title: plaque.title, body: plaque.body, sign: plaque.sign, role: plaque.role }); },
    isOpen: () => open,
    close,
    onClose(cb) { closeCb = cb; },
    onSkip(cb) { skipCb = cb; },
    fatal(msg) { loader.querySelector('.l-text').textContent = msg; loader.classList.add('fatal'); }
  };
}
