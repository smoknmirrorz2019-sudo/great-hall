// The Pilgrim Road (Wayfarer). Seven fictional shrines; the order you walk them changes the story. Stillness, Offering, Hospitality.
import { S, changed, addXP, addRep, addItem, tierOf, unlockLayer, journal } from '../state.js';
import { W, site, atSite, isFound, distTo } from '../world.js';
import { sheet, esc, dialogue, toast } from '../ui.js';
import { hub } from '../hub.js';
import { bearing, compassPoint, fmtDist, rng, shuffle } from '../geo.js';
import { stillness } from './common.js';
import { chime, thud } from '../audio.js';
import { REAGENTS } from './alchemy.js';

const GUIDE = 'Wren of the Long Road';
export const VIRTUES = ['Patience', 'Candor', 'Mercy', 'Wonder', 'Thrift', 'Courage', 'Rest'];
const VIRTUE_LINES = {
  Patience: 'the slow light that waits for the kettle',
  Candor: 'the plain word said kindly',
  Mercy: 'the hand held out first',
  Wonder: 'the upturned face at dusk',
  Thrift: 'the coat mended rather than replaced',
  Courage: 'the step taken while afraid',
  Rest: 'the bench that asks nothing',
};
const ENDINGS = {
  default: (a, b) => `You began with ${a} and ended with ${b}. The road does not judge the order; it only remembers it.`,
  'Patience>Courage': () => 'You began patient and ended brave: the long fuse and the bright spark. The Fellowship names you Lamplighter.',
  'Wonder>Rest': () => 'You began in wonder and ended at rest: the open eye that finally closes, satisfied. The Fellowship names you Stargazer.',
  'Courage>Mercy': () => 'You began brave and ended merciful: strength that learned to kneel. The Fellowship names you Shield-bearer.',
  'Candor>Thrift': () => 'You began honest and ended thrifty: nothing wasted, least of all words. The Fellowship names you Ledger-keeper.',
};
const q = () => S().q.pilgrim;
const shrineIdx = (id) => (W.A?.pilgrim || []).indexOf(id);

export function open() {
  const st = q(); const A = W.A.pilgrim;
  const html = `<p class="beat">“The road remembers every step; so should you.”</p>
    ${dialogue(GUIDE, 'Seven wayside shrines, each keeping one virtue. Visit them in any order: the order is the story. At each, keep stillness, leave an offering of attention, and help whoever needs it.')}
    ${A.map((id, i) => { const s = site(id); const pos = st.order.indexOf(id); return `<div class="obj"><div><b>Shrine of ${VIRTUES[i]}</b><br><small>${s ? (isFound(id) ? esc(s.name) : 'Undiscovered site') : '—'} · ${s ? fmtDist(distTo(s)) : ''}</small></div><div class="obj-r">${pos >= 0 ? `#${pos + 1} · ${st.visits[id]}×` : `<button class="btn small" data-act="site" data-arg="${id}">Show</button>`}</div></div>`; }).join('')}
    <h3>Blessings</h3><p>${st.blessings.length ? st.blessings.map((b) => ({ stillWater: 'Still Water (steadier sextant)', swiftFoot: 'Swift Foot (wider discovery radius)', longRoad: 'The Long Road (title)' }[b])).join(', ') : '<span class="hint">None yet: three shrines grant the first.</span>'}</p>
    <h3>Pilgrim journal</h3>${S().journal.filter((j) => j.title.startsWith('Shrine')).slice(0, 7).map((j) => `<p><b>${esc(j.title)}</b>: ${esc(j.text)}</p>`).join('') || '<p class="hint">Your entries will appear here.</p>'}
    <p class="hint">Walking as a party of four comes with multiplayer. These shrines and rites are fictional; they borrow from no real faith.</p>`;
  sheet('The Pilgrim Road', html, { site: (id) => hub.openSite(id) }, { img: './img/q-pilgrim.webp', rerender: open });
}

function rite(siteId) {
  const st = q(); const i = shrineIdx(siteId); const v = VIRTUES[i]; const s = site(siteId);
  const repeat = st.order.includes(siteId);
  let cleanup = null;
  const body = sheet(`Shrine of ${v}`, `${dialogue(GUIDE, `This is the shrine of ${v}: ${VIRTUE_LINES[v]}. ${repeat ? 'You return. The trail glows brighter for it.' : 'First, stillness.'}`)}<div class="still-host"></div>`, {}, { push: true, img: './img/q-pilgrim.webp' });
  cleanup = stillness(body.querySelector('.still-host'), tierOf('stillness') >= 1 ? 6 : 8, () => { addXP('stillness', 15); chime(); offering(); });
  body._cleanup = cleanup;
  function offering() {
    const inv = Object.entries(S().reagents).filter(([, n]) => n > 0).slice(0, 3);
    sheet(`Shrine of ${v}: offering`, `${dialogue(GUIDE, 'Leave something that costs you a little attention. Nothing physical is left behind in the real place.')}
      <div class="choices">
        <button class="btn choice" data-act="o" data-arg="word">Leave a word for ${v} (kept only in your journal)</button>
        ${inv.map(([k]) => `<button class="btn choice" data-act="o" data-arg="r:${k}">Offer one ${REAGENTS[k].name} (from your satchel)</button>`).join('')}
        <button class="btn choice" data-act="o" data-arg="silence">A minute of attention to the place itself</button>
      </div><input class="word" maxlength="24" placeholder="one word" aria-label="Your word">`,
    { o: (a) => {
      let note = 'a minute of attention';
      if (a === 'word') { const w = (document.querySelector('.word').value || '').replace(/[^\p{L}\p{N} '-]/gu, '').slice(0, 24); note = w ? `the word “${w}”` : 'an unspoken word'; }
      if (a.startsWith('r:')) { const k = a.slice(2); S().reagents[k]--; note = `a measure of ${REAGENTS[k].name}`; }
      addXP('offering', 12); hospitality(note);
    } }, { keepStack: true });
  }
  function hospitality(note) {
    const others = W.sites.filter((x) => x.id !== siteId && x.tags.name && distTo(x) < 1200);
    const r = rng(siteId + st.order.length);
    const dest = others.length ? others[Math.floor(r() * others.length)] : null;
    if (!dest) return finish(note, false);
    const b = bearing(s, dest); const right = compassPoint(b);
    const opts = shuffle(r, [right, compassPoint((b + 90) % 360), compassPoint((b + 180) % 360), compassPoint((b + 270) % 360)]);
    sheet(`Shrine of ${v}: hospitality`, `${dialogue('A tired traveller', `“Forgive me, which way to <b>${esc(dest.name)}</b>?”`)}<div class="choices">${opts.map((o) => `<button class="btn choice" data-act="h" data-arg="${o}">“That way: ${o}.”</button>`).join('')}</div>`,
      { h: (o) => { const ok = o === right; if (ok) { addXP('hospitality', 15); addXP('diplomacy', 15); chime(); } else { addXP('hospitality', 4); thud(); } finish(note, ok); } }, { keepStack: true });
  }
  function finish(note, helped) {
    const first = !st.order.includes(siteId);
    if (first) st.order.push(siteId);
    st.visits[siteId] = (st.visits[siteId] || 0) + 1;
    addRep('longRoad', first ? 8 : 2);
    const prev = st.order.length > 1 ? VIRTUES[shrineIdx(st.order[st.order.length - 2])] : null;
    const lantern = VIRTUES[shrineIdx(st.order[0])];
    let text = first
      ? (prev ? `Carrying ${prev} into ${v}, you left ${note}${helped ? ' and pointed a stranger true' : ''}. Your lantern is still ${lantern}.` : `You lit your lantern with ${v}, leaving ${note}${helped ? ', and pointed a stranger true' : ''}. Every shrine after will be seen by its light.`)
      : `You returned to ${v} (visit ${st.visits[siteId]}). The trail between shrines glows a little brighter.`;
    if (first) journal(`Shrine ${st.order.length}: ${v}`, text);
    const n = st.order.length;
    if (n >= 3 && !st.blessings.includes('stillWater')) { st.blessings.push('stillWater'); toast('Blessing: Still Water (your sextant horizon steadies)'); }
    if (n >= 5 && !st.blessings.includes('swiftFoot')) { st.blessings.push('swiftFoot'); toast('Blessing: Swift Foot (wider discovery radius)'); }
    if (n >= 1) { unlockLayer('trails'); S().overlays.trails = true; }
    let ending = '';
    if (n === 7 && !st.done) {
      st.done = true; st.blessings.push('longRoad');
      const a = VIRTUES[shrineIdx(st.order[0])], b = VIRTUES[shrineIdx(st.order[6])];
      ending = (ENDINGS[`${a}>${b}`] || ENDINGS.default)(a, b);
      journal('The Long Road walked', ending);
      S().title = S().title === 'Wanderer' ? 'Wayfarer of the Long Road' : S().title;
    }
    changed(); hub.refresh();
    sheet(`Shrine of ${v}`, `<p>${esc(text)}</p>${ending ? `<p class="reward">${esc(ending)}</p>` : ''}<button class="btn" data-act="b">Back to the road</button>`, { b: open }, { keepStack: true });
  }
}

export default {
  id: 'pilgrim', title: 'The Pilgrim Road', role: 'Wayfarer', img: './img/q-pilgrim.webp',
  beat: 'The road remembers every step; so should you.',
  summary: 'Seven fictional wayside shrines at real parks and markers. Keep stillness, make an offering of attention, help a traveller. The order you walk them writes your journal.',
  skills: ['stillness', 'offering', 'hospitality'],
  progress() { const n = q().order.length; return { frac: n / 7, text: q().done ? 'The Long Road walked' : `${n}/7 shrines` }; },
  tag(s) { return shrineIdx(s.id) >= 0 && !q().order.includes(s.id) ? '☼' : null; },
  actionsAt(s) { const i = shrineIdx(s.id); return i >= 0 ? [{ label: `Pilgrim Road: shrine of ${VIRTUES[i]}${q().order.includes(s.id) ? ' (return visit)' : ''}`, fn: () => rite(s.id) }] : []; },
  overlay({ line }) {
    const st = q(); const f = [];
    for (let k = 1; k < st.order.length; k++) { const a = site(st.order[k - 1]), b = site(st.order[k]); if (a && b) f.push(line([[a.lon, a.lat], [b.lon, b.lat]], { w: 2 + Math.min(8, (st.visits[a.id] + st.visits[b.id] - 2) * 1.5) })); }
    return { type: 'FeatureCollection', features: f };
  },
  open,
};
