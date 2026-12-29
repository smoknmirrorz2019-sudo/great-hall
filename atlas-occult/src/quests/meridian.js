// The Meridian Oath (Oathkeeper). Three bearing tests, a cipher at each, a discretion test, then swear or report.
import { S, changed, addXP, addRep, addItem, tierOf, unlockLayer, journal } from '../state.js';
import { W, site, atSite, isFound, distTo, bearingTo } from '../world.js';
import { sheet, esc, dialogue, toast } from '../ui.js';
import { hub } from '../hub.js';
import { bearing, fmtDist, distance } from '../geo.js';
import { bearingTaker, bearingError } from './common.js';
import { chime, thud } from '../audio.js';

const WARDEN = 'Warden Alder Quince';
const SCOUT = 'A friendly stranger with a lantern pin';
const PHRASES = ['TRUE NORTH LIES', 'FACE THE STONE', 'COUNT THE STEPS'];
const TOL = [15, 10, 5];

const q = () => S().q.meridian;
const caesar = (s, k) => s.replace(/[A-Z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 65 + k + 26) % 26) + 65));

function testIndex(siteId) { return (W.A?.meridian || []).findIndex((t) => t.site === siteId); }

export function open() {
  const st = q(); const tests = W.A.meridian;
  const html = `<p class="beat">“The needle does not point north. It points to what you owe.”</p>
    ${dialogue(WARDEN, 'The Lodge of the True Meridian takes no one on faith. Three stones, three bearings, three small secrets. Pass them, and decide where your loyalty lies.')}
    ${tests.map((t, i) => { const s = site(t.site); const done = st.tests[i]; return `<div class="obj"><div><b>Test ${i + 1}</b><br><small>${s ? (isFound(s.id) ? esc(s.name) : 'Undiscovered site') : '—'} · ${s ? fmtDist(distTo(s)) : ''}</small></div><div class="obj-r">${done ? `✓ ${done.err.toFixed(0)}°` : `<button class="btn small" data-act="site" data-arg="${t.site}">Show</button>`}</div></div>`; }).join('')}
    ${st.tests.filter(Boolean).length === 3 && !st.choice ? '<button class="btn" data-act="oath">Stand before the Lodge</button>' : ''}
    ${st.choice ? `<p class="reward">✦ ${st.choice === 'swear' ? 'You swore the Meridian Oath. Lodge sigil earned.' : 'You reported to the Lantern Lodge. Lantern token earned.'}</p>` : ''}
    <p class="hint">Pass mark for a bearing at your tier: within ${TOL[tierOf('bearing')]}°.</p>`;
  sheet('The Meridian Oath', html, { site: (id) => hub.openSite(id), oath }, { img: './img/q-meridian.webp', rerender: open });
}

function testAt(siteId) {
  const st = q(); const i = testIndex(siteId); const t = W.A.meridian[i];
  const s = site(siteId), target = site(t.target);
  if (st.tests[i]) return toast('You have already passed this test.');
  const shift = i * 3 + 2;
  const plain = PHRASES[i];
  const cipher = caesar(plain, shift);
  let guess = 0;
  const cipherView = () => {
    const html = `${dialogue(WARDEN, `Carved under the plaque, a line only members read: <b class="mono">${cipher}</b>. Turn the cipher wheel until it speaks.`)}
      <div class="wheel"><button class="btn ghost" data-act="dec">−</button><div class="mono big">${caesar(cipher, -guess)}</div><button class="btn ghost" data-act="inc">+</button></div>
      <p class="hint">Shift: ${guess}</p>
      <button class="btn" data-act="read">It reads true</button>`;
    sheet(`Test ${i + 1}: the cipher`, html, {
      inc: () => { guess = (guess + 1) % 26; cipherView(); },
      dec: () => { guess = (guess + 25) % 26; cipherView(); },
      read: () => { if (caesar(cipher, -guess) === plain) { addXP('cipher', 15); chime(); bearingView(); } else { thud(); toast('Gibberish still. Keep turning.'); } },
    }, { keepStack: true });
  };
  const bearingView = () => {
    const body = sheet(`Test ${i + 1}: the bearing`, '<div class="bt-host"></div>', {}, { keepStack: true });
    bearingTaker(body.querySelector('.bt-host'), {
      prompt: `“${plain.charAt(0) + plain.slice(1).toLowerCase()}.” Take the bearing from here to <b>${esc(target?.name || 'the far landmark')}</b>${target ? `, ${fmtDist(distance(s, target))} away` : ''}. Look for it on the map, or face it if your compass is live.`,
      onMark: (h) => {
        const truth = target ? bearingTo(target) : 0;
        const err = bearingError(h, truth);
        const tol = TOL[tierOf('bearing')];
        if (err <= tol) { addXP('bearing', 20); chime(); discretionView(err, truth, h); }
        else { addXP('bearing', 5); thud(); toast(`Off by ${err.toFixed(0)}°. The Lodge wants ${tol}° or better. Try again.`); }
      },
    });
  };
  const discretionView = (err, truth, h) => {
    const html = `<p class="reward">Bearing ${Math.round(h)}° against a true ${Math.round(truth)}°: within tolerance.</p>
      ${dialogue(SCOUT, '“Lovely evening for it. You were pointing at something, weren’t you? What are you looking for?”')}
      <div class="choices">
        <button class="btn choice" data-act="d" data-arg="deflect">“Just admiring the old plaque.”</button>
        <button class="btn choice" data-act="d" data-arg="truth">“A secret lodge test. Want to see?”</button>
        <button class="btn choice" data-act="d" data-arg="tale">“I’m a surveyor from out of town, measuring for a… fountain.”</button>
      </div>`;
    sheet(`Test ${i + 1}: discretion`, html, {
      d: (c) => {
        if (c === 'deflect') { addXP('discretion', 20); addRep('meridianLodge', 8); }
        else if (c === 'tale') { addXP('discretion', 8); addRep('meridianLodge', 3); }
        else { addXP('discretion', 2); addRep('lanternLodge', 5); addRep('meridianLodge', -3); }
        st.tests[i] = { err, discretion: c, t: Date.now() };
        changed(); hub.refresh();
        const left = 3 - st.tests.filter(Boolean).length;
        sheet(`Test ${i + 1} complete`, `${dialogue(c === 'truth' ? WARDEN : WARDEN, c === 'truth' ? 'You told a Lantern scout our business. Noted. The test still counts.' : 'Quietly done.')}<p>${left ? `${left} test${left > 1 ? 's' : ''} remain.` : 'All three tests passed. Stand before the Lodge.'}</p><button class="btn" data-act="b">Back to the Oath</button>`, { b: open }, { keepStack: true });
      },
    }, { keepStack: true });
  };
  sheet(`Test ${i + 1} at ${s.name}`, `${dialogue(WARDEN, 'First, the cipher. Then the bearing. Then we watch how you keep a secret.')}<button class="btn" data-act="go">Begin</button>`, { go: cipherView }, { push: true, img: './img/q-meridian.webp' });
}

function oath() {
  const st = q();
  const html = `${dialogue(WARDEN, 'You have read our stones. Now swear the Meridian Oath: to keep the true line, and the Lodge’s counsel.')}
    ${dialogue('Lantern Lodge envoy', 'Or bring what you learned to us. Lanterns, not locks. Knowledge should be shared.', 'circle')}
    <div class="choices"><button class="btn choice" data-act="c" data-arg="swear">Swear the Oath</button><button class="btn choice" data-act="c" data-arg="report">Report to the Lantern Lodge</button></div>`;
  sheet('The Oath', html, {
    c: (c) => {
      st.choice = c; st.done = true;
      if (c === 'swear') { addRep('meridianLodge', 30); addItem('lodgeSigil'); addXP('discretion', 20); journal('The Meridian Oath', 'You swore to keep the true line. A brass sigil, warm as a coin from a pocket.'); }
      else { addRep('lanternLodge', 30); addRep('meridianLodge', -10); addItem('lanternToken'); addXP('diplomacy', 25); journal('The Lantern Report', 'You carried the Lodge’s secrets to the Lantern Lodge. Lanterns, not locks.'); }
      unlockLayer('lodge'); S().overlays.lodge = true;
      changed(); hub.refresh(); open();
    },
  }, { push: true });
}

export default {
  id: 'meridian', title: 'The Meridian Oath', role: 'Oathkeeper', img: './img/q-meridian.webp',
  beat: 'The needle does not point north. It points to what you owe.',
  summary: 'A lodge of navigators tests you at three real landmarks: decode a cipher, take a true bearing to a far landmark, keep your secret. Then swear the oath, or report to their rivals.',
  skills: ['bearing', 'cipher', 'discretion'],
  progress() { const n = q().tests.filter(Boolean).length; return { frac: q().done ? 1 : n / 4, text: q().done ? (q().choice === 'swear' ? 'Oath sworn' : 'Reported to the Lantern Lodge') : `${n}/3 bearing tests` }; },
  tag(s) { const i = testIndex(s.id); return i >= 0 && !q().tests[i] ? '⊕' : null; },
  actionsAt(s) { const i = testIndex(s.id); return i >= 0 && !q().tests[i] ? [{ label: `Meridian Oath: bearing test ${i + 1}`, fn: () => testAt(s.id) }] : []; },
  overlay({ line }) {
    const f = []; const ts = (W.A?.meridian || []).map((t) => [site(t.site), site(t.target)]);
    ts.forEach(([a, b]) => { if (a && b) f.push(line([[a.lon, a.lat], [b.lon, b.lat]])); });
    if (W.player) W.sites.filter((s) => isFound(s.id) && distTo(s) < 400).forEach((s) => f.push(line([[W.player.lon, W.player.lat], [s.lon, s.lat]])));
    return { type: 'FeatureCollection', features: f };
  },
  open,
};
