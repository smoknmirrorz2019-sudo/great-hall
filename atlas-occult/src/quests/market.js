// The Midnight Gem Market (Appraiser). Dusk-to-midnight geofenced market, Vesna, toolkit, haggling, accusations, provenance arcs.
import { S, changed, addXP, addRep, addItem, hasItem, tierOf, rankOf, journal, unlockLayer } from '../state.js';
import { W, site, atSite, isFound, distTo } from '../world.js';
import { sheet, esc, dialogue, bar, toast, modal, closeModal } from '../ui.js';
import { hub } from '../hub.js';
import { rng, pick, shuffle, sunsetToday, dayKey, fmtDist } from '../geo.js';
import { tone, chime, thud, MODE, NOTE_NAMES } from '../audio.js';

export const GEMS = {
  Sapphire: { ri: [1.76, 1.78], sg: 4.0, fl: 'none to weak orange', inc: 'fine silk needles crossing at angles', hz: 523.25, value: 420 },
  Ruby: { ri: [1.76, 1.78], sg: 4.0, fl: 'strong red glow', inc: 'short silk and fingerprint feathers', hz: 293.66, value: 480 },
  Emerald: { ri: [1.57, 1.59], sg: 2.72, fl: 'inert', inc: 'a mossy “garden” of inclusions', hz: 392.0, value: 360 },
  Amethyst: { ri: [1.54, 1.55], sg: 2.65, fl: 'inert', inc: 'tiger-stripe colour zoning', hz: 440.0, value: 90 },
  Garnet: { ri: [1.76, 1.80], sg: 3.9, fl: 'inert', inc: 'tiny rounded crystals', hz: 293.66, value: 110 },
  Moonstone: { ri: [1.52, 1.53], sg: 2.57, fl: 'weak blue', inc: 'centipede-like stress cracks; blue sheen rolls across', hz: 523.25, value: 140 },
  Peridot: { ri: [1.65, 1.69], sg: 3.34, fl: 'inert', inc: 'lily-pad discs', hz: 392.0, value: 130 },
  Topaz: { ri: [1.61, 1.63], sg: 3.53, fl: 'weak', inc: 'teardrop cavities with two liquids', hz: 440.0, value: 160 },
};
const FAKES = {
  glass: { label: 'Glass imitation', ri: () => 1.5 + Math.random() * 0.12, sg: () => 2.5 + Math.random() * 0.4, fl: 'chalky green or none', inc: 'round gas bubbles and swirl lines', hz: 196.0 },
  synthetic: { label: 'Lab synthetic sold as natural', inc: 'curved growth lines, too clean otherwise' },
  doublet: { label: 'Doublet (glued layers)', inc: 'a flat glue plane with flattened bubbles at the girdle' },
  dyed: { label: 'Dyed stone', inc: 'colour pooled in surface cracks' },
};

export const VESNA = 'Vesna, the lantern-trader';
export const APPRENTICE = 'Pim, Vesna’s apprentice';

export const ARCS = [
  { id: 'lakeside', name: 'The Lakeside Sapphire', gem: 'Sapphire', chapters: [
    { owners: [['Harbourmaster’s widow', 1911, 'the lighthouse cottage'], ['A Guild surveyor', 1931, 'the breakwater office'], ['Collector “J.M.”', 1928, 'a lakeside auction']], forged: 2, why: 'The collector “bought” it in 1928, three years before the surveyor who sold it to him had it.' },
    { owners: [['Collector “J.M.”', 1931, 'a lakeside auction'], ['A jeweller on the river', 1950, 'a riverside shop'], ['A Guild survey office', 1949, 'an official seizure']], forged: 2, why: 'A survey office does not seize jewellery, and its stamp is dated before the sale it claims to undo.' },
    { owners: [['A riverside jeweller', 1950, 'a riverside shop'], ['A forged survey record', 1953, 'the Guild archive'], ['Vesna', 2026, 'this market']], forged: 1, why: 'The “survey record” describes a benchmark that cannot exist. It is the forgery that started the trail.', forgedRecord: true },
  ] },
  { id: 'miller', name: 'The Miller’s Garnets', gem: 'Garnet', chapters: [
    { owners: [['The mill’s founder', 1868, 'the millrace'], ['His daughter', 1890, 'the mill house'], ['A ferrywoman', 1885, 'the ford']], forged: 2, why: 'The ferrywoman’s receipt predates the daughter inheriting the stones.' },
    { owners: [['A ferrywoman', 1895, 'the ford'], ['A travelling choir', 1910, 'a summer fair'], ['A pawnbroker', 1910, 'the same summer fair, two hours earlier']], forged: 2, why: 'The pawnbroker’s ticket is timed before the choir arrived with the stones.' },
    { owners: [['A pawnbroker', 1912, 'a shop by the bridge'], ['An honest buyer', 1960, 'the bridge market'], ['A dealer with no name', 1960, 'a sealed letter']], forged: 2, why: 'No name, no place, same year: a provenance gap papered over.' },
  ] },
  { id: 'lamp', name: 'The Lamp-Keeper’s Moonstone', gem: 'Moonstone', chapters: [
    { owners: [['A lamp-keeper', 1902, 'the harbour lamp'], ['His apprentice', 1930, 'the harbour lamp'], ['A museum', 1925, 'a gallery loan']], forged: 2, why: 'The museum loan record predates the apprentice inheriting the stone.' },
    { owners: [['His apprentice', 1931, 'the harbour lamp'], ['A schoolteacher', 1955, 'the almanac school'], ['A collector', 1956, 'a private sale']], forged: -1, why: 'Every link holds. This chapter is clean; trust is earned too.' },
    { owners: [['A collector', 1956, 'a private sale'], ['A society treasurer', 1999, 'a lodge vault'], ['A “recovered goods” notice', 1998, 'an unknown office']], forged: 2, why: 'The recovery notice is dated a year before the theft it claims to recover from.' },
  ] },
];

const q = () => S().q.market;

export function marketWindow(now = new Date()) {
  const p = W.player || W.center || { lat: 43, lon: -88 };
  const ss = sunsetToday(now, p.lat, p.lon) || new Date(new Date(now).setHours(18, 0, 0, 0));
  const end = new Date(now); end.setHours(23, 59, 59, 999);
  return { open: now >= ss && now <= end, opens: ss, closes: end };
}

function marks() { return S().items.marks ?? 300; }
function setMarks(v) { S().items.marks = Math.max(0, Math.round(v)); }

function makeStone(seed, { practice, arc }) {
  const r = rng(seed);
  const gemName = arc ? arc.gem : pick(r, Object.keys(GEMS));
  const g = GEMS[gemName];
  let truth = 'genuine';
  if (!arc) { const roll = r(); truth = roll < 0.45 ? 'genuine' : roll < 0.65 ? 'glass' : roll < 0.8 ? 'synthetic' : roll < 0.9 ? 'doublet' : 'dyed'; }
  const carats = +(0.8 + r() * 2.4).toFixed(2);
  const value = truth === 'genuine' ? g.value * carats : truth === 'synthetic' ? g.value * carats * 0.15 : g.value * carats * 0.05;
  const ask = Math.round(g.value * carats * (1.15 + r() * 0.35));
  const reserve = Math.round(Math.max(value * (0.8 + r() * 0.15), ask * 0.55));
  return { seed, gem: gemName, truth, carats, value: Math.round(value), ask, reserve, practice: !!practice, arc: arc?.id || null, tests: [], patience: 3 };
}

function testReading(stone, test) {
  const g = GEMS[stone.gem]; const r = rng(stone.seed + test);
  const noise = [0.02, 0.01, 0.005][tierOf('appraisal')];
  const fake = FAKES[stone.truth];
  if (test === 'loupe') return `Under the loupe: ${stone.truth === 'genuine' ? g.inc : fake.inc}.`;
  if (test === 'light') {
    const ri = stone.truth === 'glass' ? fake.ri() : g.ri[0] + r() * (g.ri[1] - g.ri[0]);
    const fl = stone.truth === 'glass' ? fake.fl : stone.truth === 'dyed' ? 'patchy, strongest along cracks' : g.fl;
    return `Light test: refractive index reads ${(ri + (r() - 0.5) * noise).toFixed(3)}; under the lantern’s blue lamp it shows ${fl}.`;
  }
  if (test === 'weight') {
    const sg = stone.truth === 'glass' ? fake.sg() : stone.truth === 'doublet' ? g.sg * 0.82 : g.sg;
    return `Weight test: specific gravity about ${(sg + (r() - 0.5) * noise * 10).toFixed(2)}.`;
  }
  if (test === 'resonance') {
    const hz = stone.truth === 'glass' ? fake.hz : stone.truth === 'doublet' ? g.hz * 0.94 : g.hz;
    tone(hz, { dur: 1.4 });
    const ni = MODE.findIndex((f) => Math.abs(f - hz) < 2);
    const named = hasItem('tunedGem') && ni >= 0 ? ` Your tuned gem hums along: that is ${NOTE_NAMES[ni]} of the Lakeshore mode.` : hasItem('tunedGem') ? ' Your tuned gem stays silent: the note sits outside the mode.' : '';
    return `Resonance test: the stone rings at about ${Math.round(hz)} Hz.${named}`;
  }
}

const TESTS = { loupe: 'Loupe', light: 'Light test', resonance: 'Resonance test', weight: 'Weight' };

function maxTests() { return 3 + (tierOf('appraisal') >= 1 ? 1 : 0) + (hasItem('lanternOil') ? 1 : 0); }

function lore() {
  return `<details class="lore"><summary>Gem lore card</summary><table><tr><th>Gem</th><th>RI</th><th>SG</th><th>Rings</th></tr>${Object.entries(GEMS).map(([n, g]) => `<tr><td>${n}</td><td>${g.ri[0]}–${g.ri[1]}</td><td>${g.sg}</td><td>${Math.round(g.hz)} Hz</td></tr>`).join('')}<tr><td>Glass</td><td>1.50–1.62</td><td>2.5–2.9</td><td>~196 Hz</td></tr></table><p class="hint">Synthetics match the numbers but show curved growth lines. Doublets weigh light and show a glue plane. Dyed stones pool colour in cracks.</p></details>`;
}

function stoneSheet(stone) {
  const who = stone.practice ? APPRENTICE : VESNA;
  const left = maxTests() - stone.tests.length;
  const html = `${dialogue(who, stone.practice ? `Practice stone, friend. ${stone.gem}, ${stone.carats} ct. I’d ask ${stone.ask} marks if it were real business.` : `Ah, a careful one. ${stone.gem}, ${stone.carats} carats. For you, ${stone.ask} marks. Every stone has a story.`)}
    <p class="hint">Your purse: ${marks()} marks · tests left: ${left}</p>
    <div class="row wrap">${Object.entries(TESTS).map(([k, v]) => `<button class="btn small" data-act="test" data-arg="${k}" ${stone.tests.find((t) => t.k === k) || left <= 0 ? 'disabled' : ''}>${v}</button>`).join('')}</div>
    <div class="readings">${stone.tests.map((t) => `<p>• ${esc(t.text)}</p>`).join('') || '<p class="hint">No tests yet.</p>'}</div>
    ${lore()}
    <h3>Your verdict</h3>
    <div class="choices">
      <button class="btn choice" data-act="verdict" data-arg="genuine">Genuine ${esc(stone.gem)}</button>
      <button class="btn choice" data-act="verdict" data-arg="glass">Glass imitation</button>
      <button class="btn choice" data-act="verdict" data-arg="synthetic">Lab synthetic</button>
      <button class="btn choice" data-act="verdict" data-arg="doublet">Doublet</button>
      <button class="btn choice" data-act="verdict" data-arg="dyed">Dyed</button>
    </div>`;
  sheet(stone.practice ? 'Practice stall' : 'The Midnight Gem Market', html, {
    test: (k) => { stone.tests.push({ k, text: testReading(stone, k) }); addXP('gemlore', 3); stoneSheet(stone); },
    verdict: (v) => actSheet(stone, v),
  }, { img: './img/q-market.webp', keepStack: true });
}

function actSheet(stone, verdict) {
  stone.verdict = verdict;
  const correct = verdict === stone.truth;
  addXP('appraisal', (correct ? 18 : 5) * (stone.practice ? 0.5 : 1));
  const html = `<p>You judge it: <b>${verdict === 'genuine' ? 'genuine ' + esc(stone.gem) : esc(FAKES[verdict].label)}</b>.</p>
    <div class="choices">
      <button class="btn choice" data-act="buy">Haggle to buy</button>
      <button class="btn choice" data-act="accuse">Accuse: “This is not what you say it is.” <small>Right: reputation and a reward. Wrong: lose face and the night.</small></button>
      <button class="btn choice ghost" data-act="pass">Pass politely</button>
    </div>`;
  sheet('Decide', html, { buy: () => haggle(stone), accuse: () => accuse(stone), pass: () => settle(stone, 'pass') }, { keepStack: true });
}

function haggle(stone) {
  const who = stone.practice ? APPRENTICE : VESNA;
  const html = `${dialogue(who, `${stone.ask} marks. ${stone.patience < 3 ? 'My patience is a candle, not a lamp.' : 'Make me an offer.'}`)}
    <label class="offer">Your offer <output class="of-v">${Math.round(stone.ask * 0.7)}</output> marks
      <input type="range" class="of" min="${Math.round(stone.ask * 0.3)}" max="${stone.ask}" value="${Math.round(stone.ask * 0.7)}" step="1" aria-label="Offer"></label>
    <div class="row"><button class="btn" data-act="offer">Offer</button><button class="btn ghost" data-act="walk">Walk away</button></div>`;
  sheet('Haggle', html, {
    offer: () => {
      const v = Number(document.querySelector('.of').value);
      if (v > marks()) return toast('Your purse is lighter than that.');
      const repBonus = (rankOf('guild') >= 3 || rankOf('circle') >= 3 ? 0.03 : 0) + (hasItem('mentorBadge') ? 0.03 : 0);
      const reserve = stone.reserve * (1 - repBonus);
      addXP('haggling', 6);
      if (v >= reserve) { setMarks(marks() - v); stone.paid = v; settle(stone, 'buy'); return; }
      if (v < stone.ask * 0.45) { stone.patience = 0; } else stone.patience--;
      if (stone.patience <= 0) { thud(); toast(`${who.split(',')[0]} wraps the stone away. Offer refused.`); settle(stone, 'refused'); return; }
      stone.ask = Math.round((stone.ask + Math.max(v, reserve)) / 2);
      haggle(stone);
    },
    walk: () => settle(stone, 'pass'),
  }, { keepStack: true, onMount: (root) => { const s = root.querySelector('.of'); s.addEventListener('input', () => (root.querySelector('.of-v').textContent = s.value)); } });
}

function accuse(stone) {
  const right = stone.truth !== 'genuine';
  if (stone.practice) { toast(right ? 'Pim grins: “Caught me. Good eye.”' : 'Pim laughs: “Wrong, but better to learn it here.”'); addXP('appraisal', right ? 8 : 2); return settle(stone, 'accused'); }
  if (right) { addRep('market', 12); setMarks(marks() + 60); addXP('appraisal', 15); toast('Vesna bows, a little stiffly. The market hall murmurs approval. +60 marks'); }
  else { addRep('market', -15); const t = new Date(); t.setHours(23, 59, 59, 999); q().bannedUntil = t.getTime(); toast('The stone was genuine. Vesna asks you to leave for the night.'); }
  settle(stone, 'accused');
}

function settle(stone, action) {
  const st = q();
  let outcome = '';
  if (action === 'buy') {
    const profit = stone.value - stone.paid;
    outcome = profit >= 0 ? `A good buy: worth about ${stone.value} marks, you paid ${stone.paid}.` : `Ouch. It is worth about ${stone.value} marks; you paid ${stone.paid}.`;
    if (!stone.practice) { addItem('stone:' + stone.gem); setMarks(marks() + 0); if (profit >= 0) addRep('market', 5); addXP('diplomacy', 6); }
  }
  const truthLabel = stone.truth === 'genuine' ? `genuine ${stone.gem}` : FAKES[stone.truth].label.toLowerCase();
  st.appraised.unshift({ gem: stone.gem, truth: stone.truth, verdict: stone.verdict, action, t: Date.now(), practice: stone.practice });
  st.appraised = st.appraised.slice(0, 20);
  if (stone.practice) st.practice++; else st.stones++;
  if (!stone.practice) { unlockLayer('lanterns'); }
  changed();
  sheet('The stone’s truth', `<p>It was <b>${esc(truthLabel)}</b>. You called it ${stone.verdict === stone.truth ? '<b>correctly</b>' : 'wrong'}.</p><p>${esc(outcome)}</p>
    <p class="beat">“Every stone has a story. Some are lies.”</p>
    <div class="row"><button class="btn" data-act="next">Another stone</button><button class="btn ghost" data-act="quest">Back</button></div>`,
  { next: () => (stone.practice ? practice() : market()), quest: open }, { keepStack: true });
}

function practice() {
  const st = q();
  stoneSheet(makeStone('practice' + st.practice + dayKey(), { practice: true }));
}

function nextArcChapter() {
  const st = q();
  for (const a of ARCS) { const c = st.arcs[a.id] || 0; if (c < a.chapters.length) return { arc: a, ch: c }; }
  return null;
}

function market() {
  const st = q(); const w = marketWindow(); const ms = site(W.A.market.today);
  if (!w.open) return toast('The market is not open now.');
  if (st.bannedUntil > Date.now()) return toast('Vesna will not trade with you again tonight.');
  if (!atSite(ms)) return toast('You must be at tonight’s market site.');
  // every second stone tonight is an arc chapter, if any remain
  const nxt = nextArcChapter();
  if (nxt && st.stones % 2 === 0) return provenance(nxt.arc, nxt.ch);
  stoneSheet(makeStone('m' + dayKey() + st.stones, {}));
}

function provenance(arc, ch) {
  const C = arc.chapters[ch];
  const html = `${dialogue(VESNA, `This one comes with papers. ${arc.gem}, from “${esc(arc.name)}”. Read them closely, Appraiser. If a link is false, tell me which.`)}
    <h3>Chapter ${ch + 1} of ${arc.chapters.length}</h3>
    <ol class="prov">${C.owners.map((o, i) => `<li><b>${esc(o[0])}</b>, ${o[1]}, ${esc(o[2])}</li>`).join('')}</ol>
    <div class="choices">${C.owners.map((o, i) => `<button class="btn choice" data-act="p" data-arg="${i}">Link ${i + 1} is forged</button>`).join('')}<button class="btn choice" data-act="p" data-arg="-1">Every link holds</button></div>`;
  sheet(arc.name, html, {
    p: (v) => {
      const st = q(); const ok = Number(v) === C.forged;
      addXP('provenance', ok ? 25 : 6);
      if (ok) {
        st.arcs[arc.id] = ch + 1; addRep('market', 8); chime();
        if (C.forgedRecord) { st.forgedRecord = true; journal('A forged survey record', 'The Lakeside Sapphire’s trail led to a forged Guild survey record. The Cartographers’ Schism will want to rule on it.'); toast('The forged survey record is now a disputed case in the Cartographers’ Schism'); }
        if (st.arcs[arc.id] >= arc.chapters.length) {
          journal(`Provenance arc: ${arc.name}`, `You traced ${arc.name} from first owner to Vesna’s table.`);
          if (!st.done) { st.done = true; S().title = S().title === 'Wanderer' ? 'Appraiser of the Lamplight' : S().title; toast('Midnight Gem Market complete: Appraiser of the Lamplight'); }
        }
      } else thud();
      st.stones++;
      changed();
      sheet('Provenance', `<p>${ok ? '<b>Correct.</b>' : '<b>Not that link.</b>'} ${esc(C.why)}</p><div class="row"><button class="btn" data-act="next">Next stone</button><button class="btn ghost" data-act="quest">Back</button></div>`, { next: market, quest: open }, { keepStack: true });
    },
  }, { img: './img/q-market.webp', keepStack: true });
}

export function open() {
  const st = q(); const w = marketWindow();
  const today = site(W.A.market.today), tmr = site(W.A.market.tomorrow);
  const fmt = (d) => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const here = atSite(today);
  const banned = st.bannedUntil > Date.now();
  const html = `<p class="beat">“Every stone has a story. Some are lies.”</p>
    ${dialogue(VESNA, w.open ? 'The lanterns are lit. Come find my table.' : 'We open at dusk and fold at midnight. Until then, my apprentice keeps a practice stall.')}
    <div class="obj"><div><b>Tonight’s market</b><br><small>${today ? (isFound(today.id) ? esc(today.name) : 'Undiscovered site') : '—'} · ${fmt(w.opens)} to midnight (your local time)</small></div><div class="obj-r"><span class="chip ${w.open ? 'gold' : ''}">${w.open ? 'Open' : 'Closed'}</span><button class="btn small" data-act="site" data-arg="${today?.id}">Show</button></div></div>
    <div class="obj"><div><b>Announced for tomorrow</b><br><small>${tmr ? (isFound(tmr.id) ? esc(tmr.name) : 'an undiscovered site') : '—'}</small></div></div>
    ${w.open && here && !banned ? '<button class="btn" data-act="market">Enter the market</button>' : ''}
    ${banned ? '<p class="warn">Vesna has asked you to leave for tonight.</p>' : ''}
    ${w.open && !here ? `<p class="hint">Go to tonight’s market site to trade (${fmtDist(today ? distTo(today) : 0)} away).</p>` : ''}
    <button class="btn ${w.open && here ? 'ghost' : ''}" data-act="practice">Practice stall (any time)</button>
    <h3>Your purse</h3><p>${marks()} marks · market reputation ${S().rep.market || 0}</p>
    <h3>Provenance arcs</h3>${ARCS.map((a) => `<div class="obj"><div>${esc(a.name)}</div><div class="obj-r">${st.arcs[a.id] || 0}/${a.chapters.length}</div></div>`).join('')}
    <p class="hint">Arcs appear only at the real market (dusk to midnight). Mentor badges and faction rank 3 soften Vesna’s prices.</p>
    ${st.appraised.length ? `<h3>Recent appraisals</h3>${st.appraised.slice(0, 5).map((a) => `<p class="hint">${a.practice ? 'Practice · ' : ''}${esc(a.gem)}: you said ${esc(a.verdict)}, truth ${esc(a.truth)} (${esc(a.action)})</p>`).join('')}` : ''}`;
  sheet('The Midnight Gem Market', html, { site: (id) => hub.openSite(id), market, practice }, { img: './img/q-market.webp', rerender: open });
}

export default {
  id: 'market', title: 'The Midnight Gem Market', role: 'Appraiser', img: './img/q-market.webp',
  beat: 'Every stone has a story. Some are lies.',
  summary: 'A pop-up market from dusk to midnight at a real public place. Appraise Vesna’s stones with loupe, light, resonance and weight; haggle, accuse, and trace forged provenance.',
  skills: ['appraisal', 'haggling', 'provenance'],
  progress() { const st = q(); const n = ARCS.reduce((a, x) => a + (st.arcs[x.id] || 0), 0); return { frac: st.done ? 1 : n / 3, text: st.done ? 'Appraiser of the Lamplight' : `${st.stones} stones at market · ${st.practice} practice` }; },
  tag(s) { return s.id === W.A?.market?.today ? '◆' : null; },
  actionsAt(s) { return s.id === W.A?.market?.today ? [{ label: marketWindow().open ? 'Enter the Midnight Gem Market' : 'Market opens at dusk: practice stall', fn: () => (marketWindow().open ? market() : practice()) }] : []; },
  overlay({ pt }) { const s = site(W.A?.market?.today); return { type: 'FeatureCollection', features: s ? [pt(s)] : [] }; },
  open,
};
