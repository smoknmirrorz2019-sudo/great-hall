// The Almanac School (Scholar). Three terms of lessons, field exams scored accuracy 50 / efficiency 30 / method 20.
import { S, changed, addXP, addRep, addItem, hasItem, tierOf, unlockLayer, journal, TIER_NAMES } from '../state.js';
import { W, site, atSite, isFound, distTo, bearingTo, emit } from '../world.js';
import { sheet, esc, dialogue, bar, toast, modal, closeModal } from '../ui.js';
import { hub } from '../hub.js';
import { runSextant, celestialTargets } from '../sextant.js';
import { distance, bearing, compassPoint, fmtDist, rng, shuffle } from '../geo.js';
import { bearingTaker, bearingError } from './common.js';
import { kindLabel } from '../places.js';
import { chime, thud } from '../audio.js';

const MENTOR = 'Headmistress Corwin Ash';

export const TERMS = [
  { n: 1, name: 'First Term: The Walking Navigator', award: 'Certificate', lessons: [
    { id: 'bearings', name: 'Bearings', text: 'A bearing is the angle from north, measured clockwise, to the thing you want: 0° north, 90° east, 180° south, 270° west. Face the target, read the needle, say the number.', quiz: [
      { q: 'A landmark due west of you sits at what bearing?', a: ['90°', '180°', '270°', '360°'], c: 2 },
      { q: 'You read 45° to a fountain. What is the back bearing (fountain to you)?', a: ['135°', '225°', '315°', '45°'], c: 1 }], practice: 'bearing' },
    { id: 'pacing', name: 'Pacing', text: 'Count every second step: that double-pace is about 1.5 m for most adults. Ten double-paces make roughly 15 m. On uneven ground, paces shorten; adjust, don’t guess.', quiz: [
      { q: '40 double-paces at 1.5 m each is about…', a: ['40 m', '60 m', '80 m', '15 m'], c: 1 },
      { q: 'Walking uphill, your pace usually…', a: ['lengthens', 'shortens', 'stays the same', 'doubles'], c: 1 }], practice: 'pacing' },
    { id: 'terrain', name: 'Terrain', text: 'Read the land as a sentence. Handrails (a river, a long wall) guide you; a catching feature beyond your goal tells you that you have overshot. Pick both before you set off.', quiz: [
      { q: 'A riverwalk you follow toward your goal is a…', a: ['catching feature', 'handrail', 'benchmark', 'meridian'], c: 1 },
      { q: 'A big road just beyond your target, telling you to stop, is a…', a: ['handrail', 'back bearing', 'catching feature', 'contour'], c: 2 }], practice: 'terrain' },
  ] },
  { n: 2, name: 'Second Term: Sea, Sky and Stone', award: 'Diploma', lessons: [
    { id: 'sea', name: 'Sea', text: 'Dead reckoning: from a known start, add each leg of distance and direction to know where you are without a fix. Errors grow with every leg, so take a fix when you can.', quiz: [
      { q: 'You walk 300 m east, then 400 m north. How far are you from the start?', a: ['700 m', '500 m', '100 m', '350 m'], c: 1 },
      { q: 'Dead-reckoning errors over many legs tend to…', a: ['cancel out', 'grow', 'vanish at night', 'stay fixed'], c: 1 }], practice: 'reckoning' },
    { id: 'sky', name: 'Sky', text: 'The Pole Star’s altitude above the horizon is close to your latitude. By day, the Sun’s altitude at noon tells the same story with a table. A sextant measures that altitude.', quiz: [
      { q: 'At latitude 43° N, the Pole Star stands about…', a: ['43° high', '90° high', '0° high', '47° high'], c: 0 },
      { q: 'A sextant measures…', a: ['distance', 'the angle between a body and the horizon', 'speed', 'depth'], c: 1 }], practice: 'sextant' },
    { id: 'stone', name: 'Stone', text: 'Benchmarks are fixed marks of known position: a brass disc, a monument’s base, the corner of an old stone building. Fixes taken from them carry their certainty.', quiz: [
      { q: 'Which is the best benchmark?', a: ['a parked car', 'a brass survey disc', 'a cloud', 'a shadow'], c: 1 },
      { q: 'A fix from a trusted benchmark is…', a: ['less certain', 'equally uncertain', 'more certain', 'illegal'], c: 2 }], practice: 'terrain' },
  ] },
  { n: 3, name: 'Third Term: The Thesis Voyage', award: 'Fellowship', lessons: [
    { id: 'plan', name: 'Plan the voyage', text: 'A good route visits every waypoint with the least walking. Try the orders in your head: the shortest one is your plan, and your examiners draw it as a dashed line.', quiz: [
      { q: 'For three waypoints, how many visiting orders are there from a fixed start?', a: ['3', '6', '9', '1'], c: 1 }], practice: 'plan' },
    { id: 'fix', name: 'Fix your position', text: 'At Adept, a fix must fall within 5°. Brace, breathe out, and mark when the body kisses the horizon.', quiz: [
      { q: 'The Adept tolerance for a celestial fix is…', a: ['10°', '5°', '3°', '1°'], c: 1 }], practice: 'sextant' },
    { id: 'defend', name: 'Defend your thesis', text: 'Examiners ask why, not only where. Explain your method: which bearings, which fixes, which handrails. Method is a fifth of your mark.', quiz: [
      { q: 'In the field exam, method counts for…', a: ['50%', '30%', '20%', '0%'], c: 2 },
      { q: 'Accuracy counts for…', a: ['50%', '30%', '20%', '10%'], c: 0 }], practice: null },
  ] },
];

export const REMEDIAL = { name: 'Remedial lesson: The Lantern Walk', text: 'You lost the line. Next time: (1) before you leave, list the waypoints and try every order; (2) at each waypoint, record a bearing before you answer; (3) answer from the map, not from memory. The lantern goes where the maps end, but you carry it.' };

const q = () => S().q.almanac;

function lessonDone(id) { return !!q().lessons[id]; }
function termUnlocked(n) { return n === 1 || !!q().exams[n - 1]?.passed; }
function termLessonsDone(n) { return TERMS[n - 1].lessons.every((l) => lessonDone(l.id)); }

export function open() {
  const st = q();
  const lock = st.lockUntil > Date.now();
  const html = `<p class="beat">“Knowledge is a lantern; carry it where the maps end.”</p>
    ${dialogue(MENTOR, 'Three terms. Three lessons each, then a field exam on real ground. Accuracy is half your mark, efficiency three tenths, method a fifth.')}
    ${TERMS.map((t) => {
      const ex = st.exams[t.n];
      const unlocked = termUnlocked(t.n);
      return `<div class="term ${unlocked ? '' : 'locked'}"><h3>${esc(t.name)}</h3>
        ${t.lessons.map((l) => `<button class="btn lesson ${lessonDone(l.id) ? 'done' : ''}" data-act="lesson" data-arg="${l.id}" ${unlocked ? '' : 'disabled'}>${lessonDone(l.id) ? '✓ ' : ''}${esc(l.name)}</button>`).join('')}
        <div class="exam-row">${ex?.passed ? `<span class="reward">✦ ${t.award} · ${ex.score}/100</span>` : ''}
        ${unlocked && termLessonsDone(t.n) && !ex?.passed ? `<button class="btn" data-act="exam" data-arg="${t.n}" ${lock ? 'disabled' : ''}>${st.active === t.n ? 'Continue field exam' : 'Sit the field exam'}</button>` : ''}
        ${ex && ex.last ? `<button class="btn ghost small" data-act="results" data-arg="${t.n}">Last results</button>` : ''}</div></div>`;
    }).join('')}
    ${lock ? `<p class="warn">Exam retry opens ${new Date(st.lockUntil).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}. Meanwhile, take the remedial lesson.</p><button class="btn ghost" data-act="remedial">${esc(REMEDIAL.name)}</button>` : ''}
    ${st.exams[3]?.passed ? `<h3>Mentor badge</h3>${hasItem('mentorBadge') ? '<p class="reward">✦ Mentor badge earned.</p>' : '<button class="btn" data-act="teach">Teach a lesson to a summoned apprentice</button>'}<p class="hint">Teaching real players comes with multiplayer.</p>` : ''}`;
  sheet('The Almanac School', html, { lesson: openLesson, exam: startExam, results: (n) => showResults(Number(n)), remedial: openRemedial, teach }, { img: './img/q-almanac.webp', rerender: open });
}

function openRemedial() {
  modal(`<h2>${esc(REMEDIAL.name)}</h2><p>${esc(REMEDIAL.text)}</p><div class="row"><button class="btn" data-act="ok">Understood</button></div>`, { ok: () => { closeModal(); q().remedial = true; addXP('reckoning', 10); changed(); toast('Remedial lesson complete'); } });
}

function findLesson(id) { for (const t of TERMS) for (const l of t.lessons) if (l.id === id) return { t, l }; }

function openLesson(id) {
  const { t, l } = findLesson(id);
  let qi = 0, correct = 0;
  const showQuiz = () => {
    const item = l.quiz[qi];
    if (!item) return practice();
    sheet(l.name, `<p class="hint">Question ${qi + 1} of ${l.quiz.length}</p><p class="lead">${esc(item.q)}</p><div class="choices">${item.a.map((a, i) => `<button class="btn choice" data-act="ans" data-arg="${i}">${esc(a)}</button>`).join('')}</div>`, {
      ans: (i) => { if (Number(i) === item.c) { correct++; chime(); toast('Correct'); } else { thud(); toast(`Not quite: ${item.a[item.c]}`); } qi++; showQuiz(); },
    }, { keepStack: true });
  };
  const finish = (extra = '') => {
    q().lessons[id] = { t: Date.now(), score: correct };
    addXP(l.practice === 'sextant' ? 'celestial' : 'reckoning', 15); addRep('academy', 4);
    if (W.player && !q().notes) q().notes = {};
    if (W.player) q().notes[id] = { lat: W.player.lat, lon: W.player.lon };
    if (Object.keys(q().lessons).length === 1) { unlockLayer('library'); S().overlays.library = true; }
    changed(); hub.refresh();
    sheet(l.name, `<p class="reward">Lesson complete · ${correct}/${l.quiz.length} correct.</p>${extra}<p class="hint">A lesson note has been left on the Academy library layer where you studied.</p><button class="btn" data-act="back">Back to the School</button>`, { back: open }, { keepStack: true });
  };
  const practice = () => {
    const near = W.sites.filter((s) => s.tags.name).sort((a, b) => distTo(a) - distTo(b));
    const target = near.find((s) => distTo(s) > 60) || near[0];
    if (l.practice === 'bearing' && target) {
      const body = sheet(`${l.name}: practice`, `<div class="bt-host"></div>`, {}, { keepStack: true });
      bearingTaker(body.querySelector('.bt-host'), { prompt: `Take a bearing to <b>${esc(target.name)}</b> (${fmtDist(distTo(target))} away). Use the map if you have no live compass.`, onMark: (h) => {
        const err = bearingError(h, bearingTo(target)); addXP('bearing', err < 15 ? 15 : 5);
        finish(`<p>True bearing ${Math.round(bearingTo(target))}°, yours ${Math.round(h)}° (off ${err.toFixed(0)}°).</p>`);
      } });
    } else if (l.practice === 'pacing' && target) {
      const d = distTo(target);
      sheet(`${l.name}: practice`, `<p>Estimate the distance to <b>${esc(target.name)}</b> without reading it off the map scale.</p><div class="choices">${shuffle(rng(id + target.id), [d, d * 0.5, d * 1.8, d * 3]).map((v) => `<button class="btn choice" data-act="d" data-arg="${v}">${fmtDist(v)}</button>`).join('')}</div>`,
        { d: (v) => { const ok = Math.abs(Number(v) - d) < 1; ok ? chime() : thud(); if (ok) addXP('reckoning', 10); finish(`<p>${ok ? 'Good eye.' : `It was about ${fmtDist(d)}.`}</p>`); } }, { keepStack: true });
    } else if (l.practice === 'terrain') {
      const three = near.slice(0, 3);
      const opts = shuffle(rng(id), three);
      sheet(`${l.name}: practice`, `<p>Which of these is closest to you right now?</p><div class="choices">${opts.map((s) => `<button class="btn choice" data-act="c" data-arg="${s.id}">${esc(s.name)} <small>${kindLabel(s.kind)}</small></button>`).join('')}</div>`,
        { c: (sid) => { const ok = sid === three[0].id; ok ? chime() : thud(); finish(`<p>${ok ? 'Right: you read the ground.' : `The closest was ${esc(three[0].name)}.`}</p>`); } }, { keepStack: true });
    } else if (l.practice === 'reckoning') {
      finish('<p>Practice: next time you walk two legs, add them in your head before you look at the map.</p>');
    } else if (l.practice === 'plan') {
      finish('<p>Your field exam will draw the shortest order as a dashed answer key.</p>');
    } else if (l.practice === 'sextant') {
      const tier = l.id === 'fix' ? Math.max(1, tierOf('celestial')) : tierOf('celestial');
      runSextant({ title: 'Lesson fix', intro: 'Bring the body to the horizon and mark.', tier: Math.min(tier, 1), targets: celestialTargets(1, id) }).then((r) => finish(`<p>${r.ok ? 'Fix within tolerance.' : 'Outside tolerance; practice again any time from the Sextant button.'}</p>`));
    } else finish();
  };
  sheet(`${t.name.split(':')[0]} · ${l.name}`, `${dialogue(MENTOR, esc(l.text))}<button class="btn" data-act="go">Take the questions</button>`, { go: showQuiz }, { push: true, img: './img/q-almanac.webp' });
}

// Shortest visiting order from start through all waypoints.
export function bestRoute(start, wps) {
  const perms = (a) => (a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])));
  let best = null, bl = Infinity;
  for (const p of perms(wps)) {
    let L = 0, prev = start;
    for (const w of p) { L += distance(prev, w); prev = w; }
    if (L < bl) { bl = L; best = p; }
  }
  return { order: best, length: bl };
}

function startExam(nStr) {
  const n = Number(nStr); const st = q();
  if (st.lockUntil > Date.now()) return toast('The examiners are not ready for you yet.');
  const ids = W.A.almanac[n - 1];
  const wps = ids.map(site).filter(Boolean);
  if (!W.player || wps.length < 3) return toast('The exam needs your position and three waypoints nearby.');
  if (st.active !== n) {
    const start = { lat: W.player.lat, lon: W.player.lon };
    const br = bestRoute(start, wps);
    st.active = n;
    st.run = { n, start, ids, key: [start, ...br.order].map((p) => [p.lon, p.lat]), optimal: br.length, visited: {}, t0: Date.now(), track: [{ lon: start.lon, lat: start.lat, t: Date.now() }] };
    changed();
  }
  W.examRecording = true;
  hub.setExam(st.run);
  examSheet();
}

export function recordExamPoint(p) {
  const st = q(); if (!st.run || !W.examRecording) return;
  const tr = st.run.track; const last = tr[tr.length - 1];
  if (!last || distance(last, p) > 5) { tr.push({ lon: p.lon, lat: p.lat, t: Date.now() }); if (tr.length % 5 === 0) changed(); }
}

function examSheet() {
  const st = q(); const run = st.run; if (!run) return open();
  const html = `<p>${dialogue(MENTOR, 'Visit all three waypoints in the order you judge best. At each one, record a bearing (method) and answer one question (accuracy). Your route is being drawn.')}</p>
    ${run.ids.map((id, i) => { const s = site(id); const v = run.visited[id]; return `<div class="obj"><div><b>Waypoint ${i + 1}</b><br><small>${esc(s?.name || '?')} · ${fmtDist(distTo(s))}</small></div><div class="obj-r">${v ? `✓ ${v.correct ? 'correct' : 'answered'}` : `<button class="btn small" data-act="site" data-arg="${id}">${atSite(s) ? 'Examine here' : 'Show'}</button>`}</div></div>`; }).join('')}
    <div class="row"><button class="btn" data-act="hand" ${Object.keys(run.visited).length === 3 ? '' : 'disabled'}>Hand in the exam</button><button class="btn ghost" data-act="abandon">Abandon (no penalty)</button></div>`;
  sheet(`Field exam · Term ${run.n}`, html, {
    site: (id) => (atSite(site(id)) ? waypointTask(id) : hub.openSite(id)),
    hand: gradeExam,
    abandon: () => { st.active = null; st.run = null; W.examRecording = false; hub.setExam(null); changed(); open(); },
  }, { rerender: examSheet });
}

function waypointTask(id) {
  const st = q(); const run = st.run; const s = site(id);
  if (!run || run.visited[id]) return examSheet();
  const others = run.ids.filter((x) => x !== id && !run.visited[x]).map(site);
  const nextT = others[0] || site(run.ids.find((x) => x !== id));
  const r = rng(id + run.n);
  const kinds = ['bearing', 'distance', 'kind'];
  const kind = kinds[Math.floor(r() * 3)];
  let qtext, opts, correct;
  if (kind === 'bearing' && nextT) {
    const b = bearing(s, nextT); correct = compassPoint(b);
    qtext = `From here, which direction is ${esc(nextT.name)}?`;
    opts = shuffle(r, [correct, compassPoint((b + 90) % 360), compassPoint((b + 180) % 360), compassPoint((b + 270) % 360)]);
  } else if (kind === 'distance' && nextT) {
    const d = distance(s, nextT); correct = fmtDist(d);
    qtext = `Roughly how far is ${esc(nextT.name)} from here?`;
    opts = shuffle(r, [correct, fmtDist(d * 0.4), fmtDist(d * 2.2), fmtDist(d * 3.5)]);
  } else {
    correct = kindLabel(s.kind);
    qtext = `What kind of place is this waypoint, as the atlas records it?`;
    opts = shuffle(r, [...new Set([correct, 'Historic marker', 'Bridge', 'Public artwork', 'Park', 'Fountain'])].slice(0, 4));
    if (!opts.includes(correct)) opts[0] = correct;
  }
  let bearingErr = null;
  const body = sheet(`Waypoint: ${s.name}`, `<div class="bt-host"></div><div class="wq" hidden><p class="lead">${qtext}</p><div class="choices">${opts.map((o) => `<button class="btn choice" data-act="a" data-arg="${esc(o)}">${esc(o)}</button>`).join('')}</div></div>`, {
    a: (ans) => {
      const ok = ans === correct;
      run.visited[id] = { correct: ok, bearingErr, method: bearingErr != null, t: Date.now() };
      ok ? chime() : thud();
      addXP('reckoning', ok ? 12 : 4);
      changed(); examSheet();
    },
  }, { push: true });
  const target = nextT || s;
  bearingTaker(body.querySelector('.bt-host'), { prompt: `Method: record a bearing to <b>${esc(target.name)}</b>.`, onMark: (h) => {
    bearingErr = bearingError(h, bearingTo(target));
    addXP('bearing', 6);
    body.querySelector('.bt-host').innerHTML = `<p>Bearing recorded: ${Math.round(h)}° (off by ${bearingErr.toFixed(0)}°).</p>`;
    body.querySelector('.wq').hidden = false;
  } });
}

function trackLength(tr) { let L = 0; for (let i = 1; i < tr.length; i++) L += distance(tr[i - 1], tr[i]); return L; }

function distToSegment(p, a, b) {
  // planar approx in metres
  const k = 111320, kx = k * Math.cos((p.lat * Math.PI) / 180);
  const ax = (a.lon - p.lon) * kx, ay = (a.lat - p.lat) * k, bx = (b.lon - p.lon) * kx, by = (b.lat - p.lat) * k;
  const dx = bx - ax, dy = by - ay; const L2 = dx * dx + dy * dy;
  let t = L2 ? -(ax * dx + ay * dy) / L2 : 0; t = Math.max(0, Math.min(1, t));
  return Math.hypot(ax + t * dx, ay + t * dy);
}
export function deviation(p, key) {
  let m = Infinity;
  for (let i = 1; i < key.length; i++) m = Math.min(m, distToSegment(p, { lon: key[i - 1][0], lat: key[i - 1][1] }, { lon: key[i][0], lat: key[i][1] }));
  return m;
}

export function scoreExam(run) {
  const v = Object.values(run.visited);
  const qAcc = v.filter((x) => x.correct).length / 3;
  const bAcc = v.reduce((a, x) => a + (x.bearingErr == null ? 0 : Math.max(0, 1 - x.bearingErr / 45)), 0) / 3;
  const accuracy = 0.7 * qAcc + 0.3 * bAcc;
  const L = Math.max(trackLength(run.track), 1);
  const efficiency = Math.max(0, Math.min(1, run.optimal / L));
  const method = v.filter((x) => x.method).length / 3;
  const score = Math.round(50 * accuracy + 30 * efficiency + 20 * method);
  return { accuracy, efficiency, method, score, length: L };
}

function gradeExam() {
  const st = q(); const run = st.run;
  const last = run.track[run.track.length - 1];
  if (W.player && (!last || distance(last, W.player) > 2)) run.track.push({ lon: W.player.lon, lat: W.player.lat, t: Date.now() });
  const sc = scoreExam(run);
  const passed = sc.score >= 60;
  const T = TERMS[run.n - 1];
  st.exams[run.n] = { ...(st.exams[run.n] || {}), passed: passed || !!st.exams[run.n]?.passed, score: Math.max(sc.score, st.exams[run.n]?.score || 0), last: { ...sc, key: run.key, track: run.track } };
  st.active = null; st.run = null; W.examRecording = false;
  addXP('reckoning', Math.round(sc.score / 4)); addXP('celestial', 5);
  if (passed) {
    addRep('academy', 15); addItem(T.award.toLowerCase());
    journal(`${T.award} of the Almanac School`, `Field exam, term ${run.n}: ${sc.score}/100. ${T.award} granted by ${MENTOR}.`);
    toast(`${T.award} earned`);
    if (run.n === 3) { st.done = true; S().title = 'Fellow of the Almanac'; }
  } else {
    st.lockUntil = Date.now() + 24 * 3600 * 1000;
    toast('Below the pass mark. Retry opens in 24 hours; take the remedial lesson.');
  }
  changed();
  showResults(run.n);
}

export function trackFeatures(track, key) {
  const f = [];
  for (let i = 1; i < track.length; i++) {
    const d = deviation(track[i], key);
    const color = d < 30 ? '#5e9c76' : d < 80 ? '#d9a82e' : '#c4553f';
    f.push({ type: 'Feature', properties: { color }, geometry: { type: 'LineString', coordinates: [[track[i - 1].lon, track[i - 1].lat], [track[i].lon, track[i].lat]] } });
  }
  return f;
}

function showResults(n) {
  const ex = q().exams[n]; const r = ex?.last; if (!r) return open();
  hub.setExam({ key: r.key, track: r.track, results: true });
  sheet(`Field exam results · Term ${n}`, `
    <div class="score-big">${r.score}</div><p class="center">${r.score >= 60 ? 'Passed' : 'Below the pass mark (60)'}</p>
    ${bar(r.accuracy, `Accuracy ${(r.accuracy * 100).toFixed(0)}% × 50`)}
    ${bar(r.efficiency, `Efficiency ${(r.efficiency * 100).toFixed(0)}% × 30 (you walked ${fmtDist(r.length)})`)}
    ${bar(r.method, `Method ${(r.method * 100).toFixed(0)}% × 20`)}
    <p class="legend"><span class="sw" style="background:#2e6da4"></span> dashed answer key &nbsp; <span class="sw" style="background:#5e9c76"></span> on line &nbsp; <span class="sw" style="background:#d9a82e"></span> drifting &nbsp; <span class="sw" style="background:#c4553f"></span> off course</p>
    <div class="row"><button class="btn" data-act="replay">Replay route at 4×</button><button class="btn ghost" data-act="clear">Clear from map</button></div>
    <button class="btn ghost" data-act="back">Back to the School</button>`,
  { replay: () => hub.replay(r.track), clear: () => hub.setExam(null), back: open }, { push: true });
}

function teach() {
  modal(`<h2>Teach: Bearings</h2>${dialogue('Summoned apprentice', 'I faced the fountain and the needle said 300. Is the fountain north-west of me, or south-east?')}
    <div class="choices"><button class="btn choice" data-act="a" data-arg="1">North-west: 300° sits between west (270°) and north (360°).</button><button class="btn choice" data-act="a" data-arg="0">South-east: subtract 180° first.</button></div>`,
  { a: (v) => { closeModal(); if (v === '1') { addItem('mentorBadge'); addXP('teaching', 40); addXP('diplomacy', 20); addRep('market', 10); journal('Mentor badge', 'You taught a lesson well. Traders at the Midnight Market hear of it.'); toast('Mentor badge earned (traders trust you more)'); } else { addXP('teaching', 5); toast('The apprentice looks confused. Try again.'); } changed(); open(); } });
}

export default {
  id: 'almanac', title: 'The Almanac School', role: 'Scholar', img: './img/q-almanac.webp',
  beat: 'Knowledge is a lantern; carry it where the maps end.',
  summary: 'Three terms of navigation lessons, each ending in a field exam on real streets: route against a dashed answer key, scored for accuracy, efficiency and method.',
  skills: ['celestial', 'reckoning', 'teaching'],
  progress() { const e = q().exams; const n = [1, 2, 3].filter((k) => e[k]?.passed).length; return { frac: n / 3, text: n === 3 ? 'Fellowship earned' : `${Object.keys(q().lessons).length}/9 lessons · ${n}/3 exams` }; },
  tag(s) { const run = q().run; if (run && run.ids.includes(s.id) && !run.visited[s.id]) return '✎'; return null; },
  actionsAt(s) { const run = q().run; return run && run.ids.includes(s.id) && !run.visited[s.id] ? [{ label: 'Field exam: work this waypoint', fn: () => waypointTask(s.id) }] : []; },
  overlay({ pt }) { const notes = q().notes || {}; return { type: 'FeatureCollection', features: Object.values(notes).map((p) => pt(p)) }; },
  open,
};
