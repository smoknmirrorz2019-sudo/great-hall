// The Cartographers' Schism (Mapwright). Full dialogue tree, evidence scale and faction rank.
import { S, changed, addXP, addRep, rankOf, tierOf, addItem, hasItem, unlockLayer, journal } from '../state.js';
import { W, site, atSite, isFound } from '../world.js';
import { sheet, sheetBack, esc, dialogue, bar, toast, modal, closeModal } from '../ui.js';
import { hub } from '../hub.js';
import { runSextant } from '../sextant.js';
import { chime, thud } from '../audio.js';
import { rng } from '../geo.js';

export const GUILD = { name: 'Meridian Guild', who: 'Surveyor-General Ilse Varga', color: '#3d7ab8' };
export const CIRCLE = { name: "Wayfarers' Circle", who: 'Storykeeper Oren Bell', color: '#d08a2e' };

// value = (Reliability + Relevance) * (1 - 0.15 * |Bias|)
export const evValue = (e) => (e.rel + e.relev) * (1 - 0.15 * Math.abs(e.bias));

// Site templates. side: G (supports Guild), C (supports Circle), N (neither). conflicts: pairs that contradict.
export const TEMPLATES = {
  shore: {
    name: 'Lakeside Breakwater',
    question: 'Where did the Last Lantern, the old harbour lamp, really stand?',
    guildClaim: 'Our 1931 chain survey puts the Lantern forty metres out, on the far arm of the breakwater.',
    circleClaim: 'Every fisher’s song puts it on the shore, by the post the children called the Weeping Post.',
    safety: 'Stay on the public promenade or shore path. Never walk out on a breakwater, pier edge, rocks or ice, and never enter the water. Every clue here is read from the path.',
    evidence: [
      { id: 'E1', type: 'measurement', title: '1931 chain survey', text: 'A Guild survey book: the Lantern’s footing measured at 212 links from the shore benchmark.', rel: 3, relev: 3, bias: 1, side: 'G' },
      { id: 'E2', type: 'photo_match', title: 'Harbour postcard', text: 'An old postcard. Line up its skyline with today’s view: the lamp sits right where the promenade bends.', rel: 2, relev: 3, bias: 0, side: 'C' },
      { id: 'E3', type: 'story', title: '“Three lamps and a post”', text: 'A fishers’ song: “Three lamps on the water, one by the post, the last one burns where we love it most.”', rel: 1, relev: 2, bias: -1, side: 'C' },
      { id: 'E4', type: 'survey_mark', title: 'Brass benchmark', text: 'A worn brass disc set in the path. Its stamped datum agrees with the Guild’s survey book.', rel: 3, relev: 2, bias: 0, side: 'G' },
      { id: 'E5', type: 'story', title: 'Guild memo, 1932', text: 'An embarrassed Guild memo: “the chain was found stretched after the winter; figures may run long.”', rel: 2, relev: 3, bias: 1, side: 'C' },
      { id: 'E6', type: 'measurement', title: 'Amateur pace log', text: 'A hobbyist paced the old footing stones last summer and logged them out on the far arm.', rel: 1, relev: 3, bias: 0, side: 'G' },
      { id: 'E7', type: 'photo_match', title: 'Torn harbour sketch', text: 'Half a pencil sketch, signed by a Circle member. The lamp could be anywhere along the edge.', rel: 1, relev: 1, bias: -2, side: 'N' },
    ],
    conflicts: [['E1', 'E5'], ['E2', 'E4'], ['E3', 'E6']],
  },
  bridge: {
    name: 'Millrace Crossing',
    question: 'Where was the old millrace ford before this bridge was built?',
    guildClaim: 'Triangulation puts the ford sixty metres upstream, where the bank still slopes.',
    circleClaim: 'The ferrywoman’s tale says the ford ran right beneath this span. We keep the tale.',
    safety: 'Stay on the sidewalk or pedestrian path. Never step into the roadway, never climb a railing, never go under the bridge or down to the water.',
    evidence: [
      { id: 'B1', type: 'survey_mark', title: 'Chiselled arrow', text: 'A surveyor’s arrow cut into an old stone block by the path, pointing upstream.', rel: 3, relev: 2, bias: 0, side: 'G' },
      { id: 'B2', type: 'story', title: 'The ferrywoman’s tale', text: '“Under the span, where the water talks back.” Told by her granddaughter, who kept the ferry’s bell.', rel: 1, relev: 3, bias: -1, side: 'C' },
      { id: 'B3', type: 'measurement', title: 'Triangulation sheet', text: 'Three angles from three church-free hilltops. Clean arithmetic, but the baseline is undated.', rel: 2, relev: 3, bias: 1, side: 'G' },
      { id: 'B4', type: 'photo_match', title: 'Lantern-slide photograph', text: 'An old glass slide. Matched to today, the shallow water sits under the span.', rel: 2, relev: 3, bias: 0, side: 'C' },
      { id: 'B5', type: 'measurement', title: 'Mill ledger depths', text: 'The mill’s own ledger of water depths. Shallowest reading is logged “at the race mouth, upstream.”', rel: 3, relev: 2, bias: 0, side: 'G' },
      { id: 'B6', type: 'story', title: 'Circle almanac entry', text: 'The Circle’s almanac repeats the tale but adds “so it was told to us; we did not see it.”', rel: 1, relev: 2, bias: -2, side: 'N' },
      { id: 'B7', type: 'photo_match', title: 'Flood-year sketch', text: 'A flood sketch shows the bank collapsed upstream: the old slope may be from the flood, not the ford.', rel: 2, relev: 2, bias: 0, side: 'C' },
    ],
    conflicts: [['B1', 'B4'], ['B3', 'B7'], ['B5', 'B2']],
  },
};

function siteState(id) {
  const q = S().q.schism;
  if (!q.sites[id]) q.sites[id] = { examined: {}, placement: {}, conflicts: [], ranking: [], best: {}, node: '0' };
  return q.sites[id];
}

function templateFor(id) {
  const A = W.A?.schism;
  if (!A) return null;
  if (id === A.shore) return 'shore';
  if (id === A.bridge) return 'bridge';
  return null;
}

export function scoreReasoning(tplKey, st) {
  const T = TEMPLATES[tplKey];
  const ev = T.evidence;
  const placement = ev.filter((e) => st.placement[e.id] === e.side).length / ev.length;
  const truth = new Set(T.conflicts.map((p) => p.slice().sort().join('|')));
  const mine = new Set(st.conflicts.map((p) => p.slice().sort().join('|')));
  let tp = 0, fp = 0; mine.forEach((p) => (truth.has(p) ? tp++ : fp++));
  const conflict = Math.max(0, (tp - 0.5 * fp) / truth.size);
  const top = ev.slice().sort((a, b) => evValue(b) - evValue(a) || b.rel - a.rel).slice(0, 3).map((e) => e.id);
  const ranking = st.ranking.filter((id) => top.includes(id)).length / 3;
  const total = 0.6 * placement + 0.25 * conflict + 0.15 * ranking;
  return { placement, conflict, ranking, total, top };
}

function feedback(tplKey, st, sc) {
  const T = TEMPLATES[tplKey];
  const tips = [];
  if (sc.placement < 0.6) {
    const wrong = T.evidence.find((e) => st.placement[e.id] !== e.side);
    if (wrong) tips.push(`Look again at “${wrong.title}”. Ask which claim it actually helps, not who wrote it.`);
  }
  if (sc.conflict < 0.5) tips.push('Some clues argue with each other directly: a measurement and a correction to it, or a photo and a mark that cannot both be right.');
  if (sc.ranking < 0.67) tips.push('Rank by value: (Reliability + Relevance) × (1 − 0.15 × |Bias|). A loud story with low reliability is rarely in the top three.');
  return tips;
}

function examineAction(e, tplKey, siteId) {
  const st = siteState(siteId);
  const done = () => {
    st.examined[e.id] = true;
    addXP(e.type === 'survey_mark' ? 'survey' : 'evidence', 6);
    changed(); chime(); openEvidence(siteId);
  };
  if (e.type === 'measurement') {
    const r = rng(e.id + siteId);
    runSextant({ title: `Measure: ${e.title}`, intro: 'Re-take the angle the record claims. Bring the reflected mark to the horizon line.', tier: 0, unit: 'angle', targets: [{ label: 'the old footing mark', alt: 15 + r() * 50, icon: 'star' }] }).then((res) => { if (!res.cancelled) done(); });
  } else if (e.type === 'photo_match') {
    const r = rng(e.id);
    const target = 20 + Math.round(r() * 60);
    modal(`<h2>Photo match: ${esc(e.title)}</h2><p>Slide the old picture until its skyline sits on today’s.</p>
      <div class="pm-stage"><div class="pm-now"></div><div class="pm-old"></div></div>
      <input type="range" class="pm-slide" min="0" max="100" value="0" aria-label="Slide old photo">
      <div class="row"><button class="btn" data-act="ok">It lines up</button><button class="btn ghost" data-act="x">Close</button></div><p class="hint pm-msg" aria-live="polite"></p>`,
    { x: closeModal, ok: (a, el) => {
      const v = Number(document.querySelector('.pm-slide').value);
      if (Math.abs(v - target) <= 5) { closeModal(); done(); } else { document.querySelector('.pm-msg').textContent = 'Not quite: the rooflines still double up.'; thud(); }
    } }, (root) => {
      const old = root.querySelector('.pm-old'); const now = root.querySelector('.pm-now');
      now.style.setProperty('--off', `${target}%`);
      root.querySelector('.pm-slide').addEventListener('input', (ev) => old.style.setProperty('--off', ev.target.value + '%'));
    });
  } else if (e.type === 'survey_mark') {
    modal(`<h2>Find the mark: ${esc(e.title)}</h2><p>Brush the path with your eyes, not your hands. Press and hold to search the spot.</p>
      <button class="btn hold" data-act="noop">Hold to search</button><p class="hint hm" aria-live="polite"></p><div class="row"><button class="btn ghost" data-act="x">Close</button></div>`,
    { x: closeModal, noop: () => {} }, (root) => {
      const b = root.querySelector('.hold'); let t = 0;
      b.addEventListener('pointerdown', () => { b.classList.add('holding'); t = setTimeout(() => { closeModal(); done(); }, 1800); });
      const cancel = () => { b.classList.remove('holding'); clearTimeout(t); };
      b.addEventListener('pointerup', cancel); b.addEventListener('pointerleave', cancel);
    });
  } else {
    modal(`<h2>${esc(e.title)}</h2>${dialogue(e.id.startsWith('E') ? 'Old harbour hand' : 'Bell-keeper', esc(e.text))}<div class="row"><button class="btn" data-act="ok">I’ll remember it</button></div>`, { ok: () => { closeModal(); done(); } });
  }
}

function ratingLine(e) {
  return `<span class="chip">Reliability ${e.rel}/3</span><span class="chip">Relevance ${e.relev}/3</span><span class="chip">Bias ${e.bias > 0 ? '+' : ''}${e.bias}</span><span class="chip gold">Value ${evValue(e).toFixed(2)}</span>`;
}

const TYPE_LABEL = { measurement: 'Measurement', photo_match: 'Photo match', story: 'Story', survey_mark: 'Survey mark' };

export function openEvidence(siteId) {
  const key = templateFor(siteId); const T = TEMPLATES[key]; const st = siteState(siteId);
  const here = atSite(site(siteId));
  const n = Object.keys(st.examined).length;
  const html = `<p class="lead">${esc(T.question)}</p>
    <p class="safety">⚠ ${esc(T.safety)}</p>
    ${bar(n / T.evidence.length, `${n} of ${T.evidence.length} clues examined`)}
    <div class="cards">${T.evidence.map((e) => {
      const ex = st.examined[e.id];
      return `<div class="ev ${ex ? 'done' : ''}"><div class="ev-h"><b>${e.id} · ${esc(e.title)}</b><span class="chip">${TYPE_LABEL[e.type]}</span></div>
        ${ex ? `<p>${esc(e.text)}</p><div>${ratingLine(e)}</div>` : `<p class="hint">Unexamined.</p>`}
        ${!ex ? `<button class="btn small" data-act="ex" data-arg="${e.id}" ${here ? '' : 'disabled'}>${here ? 'Examine' : 'Go to the site to examine'}</button>` : ''}</div>`;
    }).join('')}</div>
    ${n === T.evidence.length ? '<button class="btn" data-act="weigh">Weigh the evidence</button>' : ''}`;
  sheet(`${T.name}: evidence`, html, {
    ex: (id) => examineAction(T.evidence.find((e) => e.id === id), key, siteId),
    weigh: () => openScale(siteId),
  }, { push: true, rerender: () => openEvidence(siteId) });
}

function openScale(siteId) {
  const key = templateFor(siteId); const T = TEMPLATES[key]; const st = siteState(siteId);
  const sideBtn = (e, s, label) => `<button class="seg ${st.placement[e.id] === s ? 'on' : ''}" data-act="place" data-arg="${e.id}:${s}">${label}</button>`;
  const others = (e) => T.evidence.filter((o) => o.id !== e.id);
  const conflictOf = (e) => (st.conflicts.find((p) => p[0] === e.id) || [])[1] || '';
  const html = `<p>Place every clue on the scale, mark which clue each one contradicts, then pick the three strongest in order.</p>
    <p class="formula">value = (Reliability + Relevance) × (1 − 0.15 × |Bias|)</p>
    ${T.evidence.map((e) => `<div class="scale-row">
      <div><b>${e.id}</b> ${esc(e.title)} <small>${evValue(e).toFixed(2)}</small></div>
      <div class="segs">${sideBtn(e, 'G', 'Guild')}${sideBtn(e, 'N', 'Neither')}${sideBtn(e, 'C', 'Circle')}</div>
      <label class="conf">Contradicts <select data-conf="${e.id}"><option value="">nothing</option>${others(e).map((o) => `<option value="${o.id}" ${conflictOf(e) === o.id ? 'selected' : ''}>${o.id}</option>`).join('')}</select></label>
    </div>`).join('')}
    <h3>Strongest three</h3>
    <div class="rank">${[0, 1, 2].map((i) => `<label>${i + 1}. <select data-rank="${i}"><option value="">choose</option>${T.evidence.map((e) => `<option value="${e.id}" ${st.ranking[i] === e.id ? 'selected' : ''}>${e.id} ${esc(e.title)}</option>`).join('')}</select></label>`).join('')}</div>
    <button class="btn" data-act="submit">Present your reasoning</button>`;
  sheet(`${T.name}: the scale`, html, {
    place: (arg) => { const [id, s] = arg.split(':'); st.placement[id] = s; changed(); openScaleKeep(siteId); },
    submit: () => submitScale(siteId),
  }, { push: true, rerender: () => openScale(siteId), onMount: (root) => {
    root.querySelectorAll('[data-conf]').forEach((sel) => sel.addEventListener('change', () => {
      const id = sel.dataset.conf;
      st.conflicts = st.conflicts.filter((p) => p[0] !== id);
      if (sel.value) st.conflicts.push([id, sel.value]);
      changed();
    }));
    root.querySelectorAll('[data-rank]').forEach((sel) => sel.addEventListener('change', () => { st.ranking[Number(sel.dataset.rank)] = sel.value; changed(); }));
  } });
}
function openScaleKeep(siteId) {
  const body = document.querySelector('#sheet-body'); const y = body.scrollTop;
  // replace current view (no extra back-stack entry)
  sheetBack(); openScale(siteId); requestAnimationFrame(() => { document.querySelector('#sheet-body').scrollTop = y; });
}

function submitScale(siteId) {
  const key = templateFor(siteId); const T = TEMPLATES[key]; const st = siteState(siteId); const q = S().q.schism;
  const missing = T.evidence.filter((e) => !st.placement[e.id]).length;
  if (missing || st.ranking.filter(Boolean).length < 3) { toast('Place every clue and choose three before you present.'); return; }
  // pairs are undirected: dedupe
  const seen = new Set(); st.conflicts = st.conflicts.filter((p) => { const k = p.slice().sort().join('|'); if (seen.has(k)) return false; seen.add(k); return true; });
  const sc = scoreReasoning(key, st);
  const path = q.path || 'G';
  addXP('evidence', Math.round(10 + sc.total * 30));
  let verdict;
  if (sc.total < 0.4) {
    verdict = `<div class="dlg"><div class="dlg-who">Archivist Tamsin Reed (neutral)</div><p>Not a failure, cartographer. The scale wobbles. Here’s what I noticed:</p><ul>${feedback(key, st, sc).map((t) => `<li>${esc(t)}</li>`).join('')}</ul><p>Adjust the scale and present again whenever you’re ready.</p></div>`;
  } else {
    const prev = st.best[path] || 0;
    st.best[path] = Math.max(prev, sc.total);
    const gain = Math.round(sc.total * 30) - Math.round(prev * 30);
    if (path === 'G' && gain > 0) addRep('guild', gain);
    if (path === 'C' && gain > 0) addRep('circle', gain);
    if (path === 'H' && gain > 0) { addRep('guild', Math.ceil(gain / 2)); addRep('circle', Math.ceil(gain / 2)); addXP('diplomacy', 20); }
    const both = [W.A.schism.shore, W.A.schism.bridge].map((id) => (q.sites[id]?.best?.H || 0));
    if (path === 'H' && both.every((v) => v >= 0.6) && !q.concord) {
      q.concord = true; addItem('concord');
      journal('The Concord', 'Both factions ratified a joint map. The Guild’s blue lines and the Circle’s amber tales now share one sheet.');
      toast('Concord Astrolabe earned: both faction maps now overlay as one');
    }
    if (!q.done && Object.values(q.sites).some((s) => Object.values(s.best || {}).some((v) => v >= 0.6))) {
      q.done = true; unlockLayer('factions');
      journal('A map is an argument', `You weighed the ${T.name} and made your case for the ${path === 'G' ? GUILD.name : path === 'C' ? CIRCLE.name : 'joint survey'}.`);
    }
    const who = path === 'G' ? GUILD.who : path === 'C' ? CIRCLE.who : 'Ilse Varga and Oren Bell, together';
    const ratified = path === 'H' ? (sc.total >= 0.6 ? 'Both factions sign. This site is <b>ratified</b> for the joint map.' : 'Close, but they want a reasoning score of 0.60 before both will sign. Re-weigh to ratify.') : '';
    verdict = dialogue(who, `${sc.total >= 0.75 ? 'That is a map I would sign.' : 'A fair argument, plainly made.'} ${ratified}`);
  }
  changed();
  const T2 = TEMPLATES[key];
  sheet(`${T2.name}: verdict`, `
    <div class="score-big">${sc.total.toFixed(2)}</div><p class="center">Reasoning score (0 to 1)</p>
    ${bar(sc.placement, `Placement ${(sc.placement * 100).toFixed(0)}% × 0.60`)}
    ${bar(sc.conflict, `Conflicts found ${(sc.conflict * 100).toFixed(0)}% × 0.25`)}
    ${bar(sc.ranking, `Ranking ${(sc.ranking * 100).toFixed(0)}% × 0.15`)}
    ${verdict}
    <p class="hint">“A map is an argument. Make yours a good one.”</p>
    <div class="row"><button class="btn" data-act="again">Re-weigh</button><button class="btn ghost" data-act="quest">Back to the quest</button></div>`,
  { again: () => openScale(siteId), quest: () => open() }, { push: true });
}

function nodeView(siteId) {
  const q = S().q.schism; const st = siteState(siteId); const key = templateFor(siteId); const T = TEMPLATES[key];
  const s = site(siteId);
  const dip = tierOf('diplomacy');
  const node = st.node || '0';
  const real = key === 'shore' ? W.A.schism.shoreReal : W.A.schism.bridgeReal;
  let html = `<p class="safety">⚠ ${esc(T.safety)}</p>${real ? '' : `<p class="hint">No ${key === 'shore' ? 'shoreline' : 'bridge'} close by, so ${esc(s?.name || 'this site')} stands in for the ${T.name}.</p>`}`;
  const go = (n) => { st.node = n; changed(); nodeSheet(siteId); };
  const acts = {};
  if (node === '0') {
    html += dialogue('Two cartographers at the rail', `Two mapmakers are arguing over one sheet of paper at <b>${esc(s?.name || 'the site')}</b>. One holds a ruler, the other a ribbon-tied notebook. “${esc(T.question)}”`);
    html += `<div class="choices">
      <button class="btn choice" data-act="n" data-arg="0L">What is this schism about?</button>
      <button class="btn choice" data-act="n" data-arg="1G">Hear the Meridian Guild</button>
      <button class="btn choice" data-act="n" data-arg="1C">Hear the Wayfarers’ Circle</button>
      <button class="btn choice ${dip < 1 ? 'locked' : ''}" data-act="n" data-arg="1H">Propose a joint survey <small>${dip < 1 ? 'Needs Diplomacy Adept (talk to both factions, help travellers, teach)' : 'Diplomacy Adept'}</small></button>
      <button class="btn choice ghost" data-act="n" data-arg="1X">Not today</button></div>`;
  } else if (node === '0L') {
    html += dialogue('Archivist Tamsin Reed', 'Two hundred years ago the Guild and the Circle shared one map room. Then the Guild measured the shore and the Circle’s songs disagreed. Neither side was lying; each trusted a different kind of truth. Now every disputed place gets weighed in public, clue by clue.');
    html += `<div class="choices"><button class="btn choice" data-act="n" data-arg="0">Back</button></div>`;
  } else if (node === '1G' || node === '1C') {
    const F = node === '1G' ? GUILD : CIRCLE;
    if (!st['talked' + node]) { st['talked' + node] = true; addXP('diplomacy', 20); addRep(node === '1G' ? 'guild' : 'circle', 3); changed(); }
    html += `<div class="faction-band" style="--fc:${F.color}">${esc(F.name)}</div>`;
    html += dialogue(F.who, node === '1G' ? `${esc(T.guildClaim)} Stories drift. Chains and angles do not. Help us prove it, and the Guild remembers its friends.` : `${esc(T.circleClaim)} Numbers forget who walked here. Weigh the stories fairly and the Circle will carry your name in its songs.`, node === '1G' ? 'guild' : 'circle');
    html += `<div class="choices"><button class="btn choice" data-act="side" data-arg="${node === '1G' ? 'G' : 'C'}">Take up the ${esc(F.name)}’s case</button><button class="btn choice ghost" data-act="n" data-arg="0">Hear the other side first</button></div>`;
  } else if (node === '1H') {
    if (dip < 1) { st.node = '0'; return nodeView(siteId); }
    html += dialogue('Ilse Varga & Oren Bell', '“A joint survey?” Ilse taps her ruler. Oren smiles. “If your reasoning holds at 0.60 or better at <b>both</b> the shore and the bridge, we will both sign one map.”');
    html += `<div class="choices"><button class="btn choice" data-act="side" data-arg="H">Lead the joint survey</button><button class="btn choice ghost" data-act="n" data-arg="0">Back</button></div>`;
  } else if (node === '1X') {
    html += dialogue('Archivist Tamsin Reed', 'The argument will keep. Come back any time.');
    html += `<div class="choices"><button class="btn choice" data-act="n" data-arg="0">Actually, let’s talk</button></div>`;
  } else if (node === '2' || node === '3' || node === '4') {
    const path = q.path;
    const label = path === 'G' ? GUILD.name : path === 'C' ? CIRCLE.name : 'the joint survey';
    html += dialogue('Archivist Tamsin Reed', `You’re making the case for <b>${esc(label)}</b>. Examine all seven clues here, weigh them on the scale, then present.`);
    const best = st.best || {};
    html += `<p>Best scores here: Guild ${(best.G || 0).toFixed(2)} · Circle ${(best.C || 0).toFixed(2)} · Joint ${(best.H || 0).toFixed(2)}</p>`;
    html += `<div class="choices"><button class="btn choice" data-act="evid">Gather &amp; weigh evidence</button><button class="btn choice ghost" data-act="n" data-arg="0">Change sides</button></div>`;
  }
  acts.n = (n) => { if (n === '1H' && dip < 1) { toast('You need Diplomacy at Adept to propose a joint survey.'); return; } go(n); };
  acts.side = (p) => { q.path = p; st.node = '2'; changed(); nodeSheet(siteId); };
  acts.evid = () => openEvidence(siteId);
  return { html, acts };
}

function nodeSheet(siteId) {
  const key = templateFor(siteId);
  const { html, acts } = nodeView(siteId);
  sheet(TEMPLATES[key].name, html, acts, { img: './img/q-schism.webp' });
}

export default {
  id: 'schism', title: "The Cartographers' Schism", role: 'Mapwright', img: './img/q-schism.webp',
  beat: 'A map is an argument. Make yours a good one.',
  summary: 'Two factions dispute the same real places. Gather measurements, photo matches, stories and survey marks, weigh them, and argue for a side, or broker a joint map.',
  skills: ['survey', 'evidence', 'diplomacy'],
  progress() {
    const q = S().q.schism; const ids = [W.A?.schism?.shore, W.A?.schism?.bridge];
    const scores = ids.map((id) => Math.max(0, ...Object.values(q.sites[id]?.best || {})));
    return { frac: Math.min(1, scores.filter((v) => v >= 0.6).length / 2), text: q.concord ? 'Concord achieved' : q.done ? 'Case made (try the other site or a joint survey)' : 'Two disputed sites await' };
  },
  tag(s) { return templateFor(s.id) ? '⚖' : null; },
  actionsAt(s) { return templateFor(s.id) ? [{ label: `Enter the dispute: ${TEMPLATES[templateFor(s.id)].name}`, fn: () => nodeSheet(s.id) }] : []; },
  overlay({ poly, circlePolygon }) {
    const A = W.A?.schism; if (!A) return { type: 'FeatureCollection', features: [] };
    const f = [];
    const sh = site(A.shore), br = site(A.bridge);
    if (sh) f.push(poly(circlePolygon(sh, 120), { color: GUILD.color }), poly(circlePolygon({ lat: sh.lat + 0.0004, lon: sh.lon }, 90), { color: CIRCLE.color }));
    if (br) f.push(poly(circlePolygon(br, 110), { color: CIRCLE.color }), poly(circlePolygon({ lat: br.lat - 0.0004, lon: br.lon }, 80), { color: GUILD.color }));
    return { type: 'FeatureCollection', features: f };
  },
};

export function open() {
  const A = W.A.schism; const q = S().q.schism;
  const row = (id, key) => {
    const s = site(id); const st = q.sites[id];
    const best = Math.max(0, ...Object.values(st?.best || {}));
    return `<div class="obj"><div><b>${esc(TEMPLATES[key].name)}</b><br><small>${s ? (isFound(id) ? esc(s.name) : 'Undiscovered site') : 'No site'}</small></div><div class="obj-r">${best ? best.toFixed(2) : '—'}<button class="btn small" data-act="site" data-arg="${id}">Open</button></div></div>`;
  };
  const html = `<p class="beat">“A map is an argument. Make yours a good one.”</p>
    <p>The <b style="color:${GUILD.color}">Meridian Guild</b> trusts measurement. The <b style="color:${CIRCLE.color}">Wayfarers’ Circle</b> trusts story. Each disputed site is weighed in public.</p>
    ${row(A.shore, 'shore')}${row(A.bridge, 'bridge')}
    <h3>Faction rank</h3>
    <div class="ranks"><div style="--fc:${GUILD.color}">Guild rank <b>${rankOf('guild')}</b>/5</div><div style="--fc:${CIRCLE.color}">Circle rank <b>${rankOf('circle')}</b>/5</div></div>
    <p class="hint">Rank 3 or more with either faction grants a naming right: propose a name for any site you have discovered (held for review when multiplayer arrives; only you see it until then).</p>
    ${q.concord ? '<p class="reward">✦ Concord Astrolabe: both faction maps overlay as one.</p>' : ''}
    ${S().q.market.forgedRecord && !q.forgedRuled ? '<button class="btn" data-act="forged">Rule on the forged survey record (from the Midnight Market)</button>' : ''}
    <h3>Scoring</h3><p class="hint">Evidence value = (Reliability + Relevance) × (1 − 0.15 × |Bias|). Reasoning score = placement 60% + conflicts 25% + ranking 15%. Below 0.40 you get feedback, never a fail.</p>`;
  sheet("The Cartographers' Schism", html, { site: (id) => hub.openSite(id), forged: forgedRecord }, { img: './img/q-schism.webp', rerender: open });
}

function forgedRecord() {
  const q = S().q.schism;
  modal(`<h2>The forged survey record</h2><p>A survey sheet from Vesna’s provenance papers claims a benchmark that no chain could have reached. Which faction’s map does it corrupt?</p>
    <div class="choices"><button class="btn choice" data-act="r" data-arg="G">The Guild’s: someone faked a measurement</button><button class="btn choice" data-act="r" data-arg="C">The Circle’s: someone faked a story</button></div>`,
  { r: (a) => { closeModal(); q.forgedRuled = true; if (a === 'G') { addRep('guild', 10); addRep('circle', 5); addXP('evidence', 25); toast('Correct: a forged measurement. Both factions thank you.'); } else { addXP('evidence', 8); toast('The forgery was a measurement, not a story. The Guild quietly fixes it.'); } changed(); open(); } });
}
