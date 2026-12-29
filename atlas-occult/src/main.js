// Atlas Occult: Sextants and Compasses. App shell.
import './style.css';
import { S, save, changed, onChange, setToast, exportCode, importCode, reset, SKILLS, TIER_NAMES, TIER_XP, tierOf, SOCIETIES, rankOf, LAYERS, hasItem, addXP } from './state.js';
import { W, on, setWorld, rebuild, setPlayer, site, isFound, atSite, distTo, bearingTo, nearestUndiscovered, swapSite, effectiveRadius, gpsTooRough } from './world.js';
import { fetchOverpass, kindLabel, RADIUS } from './places.js';
import { initMap, getMap, setQuestTagger, setOverlayProviders, refreshOverlays, refreshAll, setLayer, flyTo, fitTo, setExamLines } from './map.js';
import { COMPASS_SVG, renderWidget, enableDeviceCompass, compassNeedsPermission, onHeading, useMapHeading, hasOrientation } from './compass.js';
import { runSextant, celestialTargets, TIER_RULE } from './sextant.js';
import { sheet, closeSheet, sheetBack, modal, closeModal, toast, esc, bar, dialogue } from './ui.js';
import { hub, SAFETY_RULES } from './hub.js';
import { distance, bearing, destination, compassPoint, fmtDist } from './geo.js';
import { chime } from './audio.js';
import meridian from './quests/meridian.js';
import stones from './quests/stones.js';
import almanac, { recordExamPoint, trackFeatures } from './quests/almanac.js';
import alchemy from './quests/alchemy.js';
import pilgrim from './quests/pilgrim.js';
import schism, { open as openSchism } from './quests/schism.js';
import market from './quests/market.js';
import orrery from './quests/orrery.js';

const QUESTS = [meridian, stones, almanac, alchemy, pilgrim, schism, market, orrery];
const QMAP = Object.fromEntries(QUESTS.map((q) => [q.id, q]));
const OPENERS = { schism: openSchism };
const $ = (s) => document.querySelector(s);

setToast(toast);

// ---------- Title screen ----------
function renderTitle() {
  $('#btn-continue').hidden = !S().mode;
  $('.quest-strip').innerHTML = QUESTS.map((q) => `
    <article class="qcard"><picture><source srcset="${q.img}" type="image/webp"><img src="${q.img.replace('.webp', '.jpg')}" alt="" loading="lazy"></picture>
      <div><h3>${esc(q.title)}</h3><p class="role">${esc(q.role)}</p><p>${esc(q.summary)}</p><p class="beat">“${esc(q.beat)}”</p></div></article>`).join('');
}

function howToPlay(onAccept) {
  modal(`<h2>How to play</h2>
    <p>The atlas turns real public places near you (plaques, monuments, artworks, fountains, bridges, parks, shorelines) into quest sites. Walk within about 40 m of a site to discover it. The brass compass always points to the nearest site you haven’t found.</p>
    <p><b>Armchair Mode</b> lets you play from home on a real starter region: tap the map (or “Travel here”) to walk there instantly.</p>
    <h3>Safety rules</h3><ul class="rules">${SAFETY_RULES.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
    <div class="row"><button class="btn" data-act="ok">${onAccept ? 'I’ll play safely' : 'Close'}</button></div>`,
  { ok: () => { closeModal(); S().safetyAccepted = true; save(); onAccept?.(); } });
}

$('#btn-how').addEventListener('click', () => howToPlay());
$('#btn-import').addEventListener('click', importDialog);
$('#btn-field').addEventListener('click', () => withSafety(() => startField()));
$('#btn-armchair').addEventListener('click', () => withSafety(() => startArmchair()));
$('#btn-continue').addEventListener('click', () => withSafety(() => (S().mode === 'field' ? startField() : startArmchair())));

function withSafety(fn) { if (S().safetyAccepted) fn(); else howToPlay(fn); }

// ---------- Boot modes ----------
let starter = null;
async function loadStarter() {
  if (!starter) starter = await (await fetch('./data/starter-mke.json')).json();
  return starter;
}

function showGame() {
  $('#title').hidden = true; $('#game').hidden = false;
  document.body.classList.add('in-game');
}

async function startArmchair(at) {
  const data = await loadStarter();
  W.armchair = true; S().mode = 'armchair'; save();
  const center = { lat: data.center[0], lon: data.center[1] };
  setWorld(data.elements, center, data.region);
  showGame();
  const p = S().pos && distance(S().pos, center) < RADIUS ? S().pos : (at || { lat: 43.03893, lon: -87.90465 });
  ensureMap(p);
  setPlayer({ lat: p.lat, lon: p.lon, acc: 0 });
  updateChip();
  flyTo(p, 15.6);
  if (!S().armchairIntro) { S().armchairIntro = true; save(); setTimeout(() => toast('Armchair Mode: tap anywhere on the map to walk there.'), 600); }
}

let watchId = null;
function startField() {
  W.armchair = false; S().mode = 'field'; save();
  showGame();
  status('Finding you… (allow location when asked)');
  if (!('geolocation' in navigator)) return fieldFailed('This browser has no location service.');
  let first = true;
  watchId = navigator.geolocation.watchPosition(async (pos) => {
    const p = { lat: pos.coords.latitude, lon: pos.coords.longitude, acc: pos.coords.accuracy };
    if (first) {
      first = false;
      ensureMap(p);
      status('Reading the old maps around you…');
      try {
        const els = await fetchOverpass(p.lat, p.lon);
        setWorld(els, { lat: p.lat, lon: p.lon }, 'Around you');
        if (W.sites.length < 8) {
          status(`Only ${W.sites.length} public sites found within ${RADIUS / 1000} km.`);
          modal(`<h2>A quiet corner of the map</h2><p>OpenStreetMap lists only ${W.sites.length} public places near you that the atlas can use. You can keep exploring here, or switch to Armchair Mode in downtown Milwaukee for the full set of quests.</p><div class="row"><button class="btn" data-act="stay">Stay here</button><button class="btn ghost" data-act="arm">Armchair Mode</button></div>`, { stay: closeModal, arm: () => { closeModal(); stopField(); startArmchair(); } });
        } else status('');
      } catch (e) {
        status('');
        modal(`<h2>The archive is busy</h2><p>The free OpenStreetMap place service didn’t answer. Try again in a minute, or play in Armchair Mode meanwhile.</p><div class="row"><button class="btn" data-act="retry">Try again</button><button class="btn ghost" data-act="arm">Armchair Mode</button></div>`, { retry: () => { closeModal(); stopField(); startField(); }, arm: () => { closeModal(); stopField(); startArmchair(); } });
        return;
      }
      flyTo(p, 16);
    }
    setPlayer(p);
    updateChip();
  }, (err) => fieldFailed(err.code === 1 ? 'Location permission was declined.' : 'Your location could not be found.'), { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 });
}
function stopField() { if (watchId != null) navigator.geolocation.clearWatch(watchId); watchId = null; }
function fieldFailed(why) {
  stopField(); status('');
  modal(`<h2>No position fix</h2><p>${esc(why)} You can still play everything in <b>Armchair Mode</b>, on real public landmarks along Milwaukee’s riverwalk and lakefront.</p><div class="row"><button class="btn" data-act="arm">Play in Armchair Mode</button><button class="btn ghost" data-act="back">Back to title</button></div>`,
    { arm: () => { closeModal(); startArmchair(); }, back: () => { closeModal(); location.reload(); } });
}

function status(t) { const el = $('#status-line'); el.textContent = t; el.hidden = !t; }
function updateChip() {
  const c = $('#mode-chip');
  if (W.armchair) c.textContent = 'Armchair';
  else c.textContent = W.player ? `GPS ±${Math.round(W.player.acc)} m` : 'GPS…';
  c.classList.toggle('warn', gpsTooRough());
}

// ---------- Map ----------
let mapReady = false;
function ensureMap(p) {
  if (mapReady) return;
  mapReady = true;
  initMap($('#map'), p, { onSiteTap: (s) => openSite(s.id), onMapTap, onHeading: () => { renderCompass(); } });
  setQuestTagger((s) => {
    for (const q of QUESTS) { const t = q.tag(s); if (t) return t; }
    return null;
  });
  const prov = {};
  for (const [k, q] of [['lodge', meridian], ['sound', stones], ['library', almanac], ['heat', alchemy], ['trails', pilgrim], ['factions', schism], ['lanterns', market]]) prov[k] = q.overlay;
  setOverlayProviders(prov);
  $('#compass-widget .cw-dial').innerHTML = COMPASS_SVG;
}

function onMapTap(p) {
  if (!W.armchair) return;
  if ($('#sheet').classList.contains('open')) { closeSheet(); return; }
  travel(p);
}

let travelRaf = 0;
function travel(dest, then) {
  cancelAnimationFrame(travelRaf);
  if (!W.player) return;
  if (distance(W.center, dest) > RADIUS + 300) { toast('The atlas ends here. Stay within the starter region.'); return; }
  const start = { lat: W.player.lat, lon: W.player.lon };
  const total = distance(start, dest);
  const b = bearing(start, dest);
  if (W.headingSource !== 'device') { W.heading = b; }
  const speed = 60; // metres per second of game time (time-lapse walking)
  const t0 = performance.now();
  const step = (now) => {
    const d = Math.min(total, ((now - t0) / 1000) * speed);
    const p = destination(start, b, d);
    setPlayer({ lat: p.lat, lon: p.lon, acc: 0 });
    if (d < total) travelRaf = requestAnimationFrame(step);
    else { setPlayer({ lat: dest.lat, lon: dest.lon, acc: 0 }); then?.(); }
  };
  travelRaf = requestAnimationFrame(step);
}

// ---------- Live updates ----------
on((type, data) => {
  if (type === 'player') {
    renderCompass(); renderHere();
    const st = S().q.almanac; if (st.run && W.examRecording) { recordExamPoint(W.player); drawExamLive(); }
    if (W.player && !W.armchair) refreshOverlays();
  }
  if (type === 'discover') {
    chime();
    toast(`Discovered: ${data.name}`);
    if (S().layer === 'occult') refreshOverlays();
  }
  if (type === 'sites') { renderCompass(); }
});
onHeading(renderCompass);
onChange(() => { refreshOverlays(); });

function renderCompass() { renderWidget($('#compass-widget')); }

function renderHere() {
  const card = $('#here-card');
  const here = W.sites.filter((s) => atSite(s)).sort((a, b) => distTo(a) - distTo(b))[0];
  if (!here) { card.hidden = true; card.dataset.site = ''; return; }
  if (card.dataset.site === here.id && !card.hidden) return;
  card.dataset.site = here.id;
  const acts = QUESTS.flatMap((q) => q.actionsAt(here));
  card.innerHTML = `<div><small>You are at</small><b>${esc(here.name)}</b><small>${kindLabel(here.kind)}${acts.length ? ` · ${acts.length} thing${acts.length > 1 ? 's' : ''} to do` : ''}</small></div><button class="btn small" id="here-open">Open</button>`;
  card.hidden = false;
  card.querySelector('#here-open').addEventListener('click', () => openSite(here.id));
}

// ---------- Site sheet ----------
function openSite(id, opts = {}) {
  const s = site(id);
  if (!s) return toast('That site is no longer on the map.');
  const found = isFound(id);
  const here = atSite(s);
  const acts = here ? QUESTS.flatMap((q) => q.actionsAt(s).map((a) => ({ ...a, q }))) : [];
  const tags = QUESTS.map((q) => (q.tag(s) ? q.title : null)).filter(Boolean);
  const canName = found && (rankOf('guild') >= 3 || rankOf('circle') >= 3);
  const b = bearingTo(s);
  const html = `
    <p class="site-kind">${kindLabel(s.kind)}${found ? '' : ' · undiscovered'}</p>
    <p class="site-dist">${fmtDist(distTo(s))} · ${compassPoint(b)} ${Math.round(b)}°</p>
    ${S().names[id] ? `<p class="hint">Your proposed name: “${esc(S().names[id])}” (pending review)</p>` : ''}
    ${s.tags.inscription && found ? `<blockquote>${esc(s.tags.inscription.slice(0, 280))}</blockquote>` : ''}
    ${tags.length ? `<p>Part of: ${tags.map((t) => `<span class="chip">${esc(t)}</span>`).join(' ')}</p>` : ''}
    ${here ? (acts.length ? `<h3>Here you can</h3><div class="choices">${acts.map((a, i) => `<button class="btn choice" data-act="qa" data-arg="${i}">${esc(a.label)}</button>`).join('')}</div>` : '<p class="hint">Nothing else stirs here today.</p>')
      : `<div class="row">${W.armchair ? '<button class="btn" data-act="travel">Travel here</button>' : ''}<button class="btn ghost" data-act="center">Show on map</button></div>`}
    <p class="safety">⚠ Stay on public paths and sidewalks. No climbing, no water, no trespass.</p>
    <div class="row"><button class="btn ghost small" data-act="swap">Can’t access this</button>${canName ? '<button class="btn ghost small" data-act="name">Propose a name</button>' : ''}</div>
    <p class="fine">Place data © OpenStreetMap contributors (${esc(s.id)}).</p>`;
  sheet(found ? s.name : 'An undiscovered site', html, {
    qa: (i) => acts[Number(i)].fn(),
    travel: () => { closeSheet(); travel(s, () => openSite(id)); },
    center: () => { closeSheet(); flyTo(s, 17); },
    swap: () => confirmSwap(s),
    name: () => proposeName(s),
  }, { push: !opts.replace && $('#sheet').classList.contains('open'), keepStack: !!opts.replace, rerender: () => openSite(id, { replace: true }) });
}
hub.openSite = openSite;

function confirmSwap(s) {
  modal(`<h2>Can’t access this?</h2><p>If ${esc(isFound(s.id) ? s.name : 'this site')} is closed, unsafe, fenced, across a busy road or simply out of reach, the atlas will drop it and give its quest role to another public place nearby. Your progress stays.</p><div class="row"><button class="btn" data-act="y">Swap it out</button><button class="btn ghost" data-act="n">Keep it</button></div>`,
    { y: () => { closeModal(); closeSheet(); swapSite(s); refreshAll(); toast('Swapped. The needle settles on a new heading.'); }, n: closeModal });
}

const BAD = /(fuck|shit|cunt|nigg|fag|bitch|whore|slut|rape|nazi|kill)/i;
function proposeName(s) {
  modal(`<h2>Propose a name</h2><p>Your faction rank grants you a naming right. Names must be kind and fit for a public map: letters, numbers and spaces, up to 32 characters. It stays private until review opens with multiplayer.</p><input class="nm" maxlength="32" aria-label="Proposed name"><div class="row"><button class="btn" data-act="ok">Propose</button><button class="btn ghost" data-act="x">Cancel</button></div><p class="hint nmsg" aria-live="polite"></p>`,
    { x: closeModal, ok: () => {
      const v = document.querySelector('.nm').value.trim();
      if (!/^[\p{L}\p{N} '’.-]{3,32}$/u.test(v)) return (document.querySelector('.nmsg').textContent = 'Use 3 to 32 letters, numbers or spaces.');
      if (BAD.test(v)) return (document.querySelector('.nmsg').textContent = 'That name would not pass moderation.');
      S().names[s.id] = v; changed(); closeModal(); toast('Name proposed. It waits for review.'); openSite(s.id, { replace: true });
    } });
}

// ---------- Quests list ----------
function openQuests() {
  const html = `<div class="qlist">${QUESTS.map((q) => { const p = q.progress(); return `
    <button class="qrow" data-act="q" data-arg="${q.id}"><img src="${q.img}" alt="" loading="lazy"><div><b>${esc(q.title)}</b><small>${esc(q.role)} · ${esc(p.text)}</small>${bar(p.frac)}</div></button>`; }).join('')}</div>`;
  sheet('Quests', html, { q: (id) => openQuest(id) }, { rerender: openQuests });
}
function openQuest(id) {
  const q = QMAP[id];
  const prevOpen = $('#sheet').classList.contains('open');
  (OPENERS[id] || q.open)();
  // quests open as fresh sheets; give them a way back to the list
  if (prevOpen) { /* stack reset by quest sheet; that's fine */ }
}
hub.openQuest = openQuest; hub.openQuests = openQuests; hub.refresh = () => { refreshAll(); renderHere(); };
hub.travel = travel;
hub.openAtlas = () => openAtlas();

// ---------- Exam overlay ----------
let examView = null;
hub.setExam = (run) => {
  examView = run;
  if (!run) return setExamLines(null, null);
  if (run.results) setExamLines(run.key, trackFeatures(run.track, run.key));
  else drawExamLive();
  fitTo((run.key || []).map(([lon, lat]) => ({ lon, lat })));
};
function drawExamLive() {
  const run = S().q.almanac.run; if (!run) return;
  setExamLines(null, trackFeatures(run.track, run.key).map((f) => ({ ...f, properties: { color: '#7a5d1c' } })));
}
hub.replay = (track) => {
  if (!track || track.length < 2) return toast('No route to replay.');
  closeSheet();
  const t0 = track[0].t, tN = track[track.length - 1].t;
  const realDur = Math.max(4000, (tN - t0) / 4);
  const start = performance.now();
  const ghost = [];
  const step = (now) => {
    const k = Math.min(1, (now - start) / realDur);
    const tt = t0 + k * (tN - t0);
    let i = track.findIndex((p) => p.t > tt); if (i < 0) i = track.length;
    const part = track.slice(0, Math.max(2, i));
    setExamLines(examView?.key || null, trackFeatures(part, examView?.key || [[part[0].lon, part[0].lat], [part[0].lon, part[0].lat]]));
    if (k < 1) requestAnimationFrame(step); else toast('Replay finished (4× speed).');
  };
  toast('Replaying your route at 4×');
  requestAnimationFrame(step);
};

// ---------- Layers ----------
$('#btn-layers').addEventListener('click', openLayers);
function openLayers() {
  const st = S();
  const base = ['standard', 'occult', 'bearings'];
  const html = `<h3>Base layer</h3><div class="segs wide">${base.map((k) => `<button class="seg ${st.layer === k ? 'on' : ''}" data-act="base" data-arg="${k}" ${st.layersUnlocked[k] ? '' : 'disabled'}>${LAYERS[k].name}${st.layersUnlocked[k] ? '' : ' 🔒'}</button>`).join('')}</div>
    <p class="hint">${st.layersUnlocked.bearings ? '' : 'Sextant bearings unlock after your first good sextant fix. '}Occult draws an antique sheet with ley lines between your discoveries and a fog that lifts where you have walked.</p>
    <h3>Earned overlays</h3>${Object.entries(LAYERS).filter(([, v]) => !v.base).map(([k, v]) => `<label class="toggle ${st.layersUnlocked[k] ? '' : 'locked'}"><input type="checkbox" data-ov="${k}" ${st.overlays[k] ? 'checked' : ''} ${st.layersUnlocked[k] ? '' : 'disabled'}><span>${esc(v.name)}</span><small>${st.layersUnlocked[k] ? '' : 'from ' + esc(v.from)}</small></label>`).join('')}
    <p class="hint">3D view: planned for a later season.</p>`;
  sheet('Map layers', html, { base: (k) => { setLayer(k); save(); openLayers(); } }, { onMount: (root) => {
    root.querySelectorAll('[data-ov]').forEach((cb) => cb.addEventListener('change', () => { st.overlays[cb.dataset.ov] = cb.checked; changed(); }));
  } });
}

// ---------- Compass sheet ----------
$('#compass-widget').addEventListener('click', openCompass);
function openCompass() {
  const t = nearestUndiscovered();
  const second = hasItem('fluid') ? W.sites.filter((s) => !isFound(s.id) && s !== t).sort((a, b) => distTo(a) - distTo(b))[0] : null;
  const live = W.headingSource === 'device';
  const html = `<div class="big-compass">${COMPASS_SVG}</div>
    <p class="center">${t ? `Nearest undiscovered site: <b>${fmtDist(distTo(t))}</b>, ${compassPoint(bearingTo(t))} (${Math.round(bearingTo(t))}°)` : 'Every site here is discovered.'}</p>
    ${second ? `<p class="center hint">Compass Fluid: the next one is ${fmtDist(distTo(second))} ${compassPoint(bearingTo(second))}.</p>` : ''}
    <p class="center hint">Heading source: ${live ? 'your phone compass' : W.headingSource === 'manual' ? 'set by hand' : 'the map (rotate the map with two fingers or right-drag)'}</p>
    ${!live ? `<button class="btn" data-act="enable">${compassNeedsPermission() ? 'Enable phone compass (iPhone asks permission)' : 'Use phone compass'}</button>` : ''}
    <button class="btn ghost" data-act="map">Follow the map’s rotation instead</button>
    <p class="hint">Hold the phone flat and away from metal and magnets. On desktop the compass follows the map: north-up means you face north.</p>`;
  sheet('Compass', html, {
    enable: async () => {
      const r = await enableDeviceCompass();
      if (r === 'ok') { toast('Compass live'); openCompass(); }
      else toast(r === 'denied' ? 'Compass permission declined. Using the map instead.' : 'No compass sensor here. Using the map instead.');
    },
    map: () => { useMapHeading(getMap()); toast('Heading follows the map'); openCompass(); },
  }, { onMount: (root) => {
    const upd = () => { const el = root.querySelector('.big-compass'); if (!el || !el.isConnected) return false; renderWidget(el); };
    upd(); onHeading(upd);
  } });
}

// ---------- Sextant practice ----------
$('#btn-sextant').addEventListener('click', () => {
  const t = tierOf('celestial');
  sheet('Sextant', `<picture><source srcset="./img/hero.webp" type="image/webp"><img class="sheet-hero" src="./img/hero.jpg" alt=""></picture>
    <p>Take a fix on ${celestialTargets(1)[0].label} (worked out from the real sky at your position and time). Bring the reflected body down onto the horizon and mark it.</p>
    <p>Your Celestial Fixing tier: <b>${TIER_NAMES[t]}</b>, ${TIER_RULE[t]}.</p>
    <button class="btn" data-act="go">Raise the sextant</button>
    <p class="hint">A good fix unlocks the Sextant bearings layer. Lenses and blessings steady the horizon.</p>`,
  { go: () => { closeSheet(); runSextant({ title: 'Practice fix', intro: 'Bring the body to the horizon line.', tier: t, targets: celestialTargets(t === 2 ? 3 : 1, 'practice') }).then((r) => { if (!r.cancelled) toast(r.ok ? 'A clean fix.' : 'Outside tolerance. Again?'); }); } });
});

// ---------- Atlas (journal, skills, reputation, save) ----------
$('#btn-atlas').addEventListener('click', () => openAtlas());
$('#btn-menu').addEventListener('click', () => openAtlas());
function openAtlas() {
  const st = S();
  const found = Object.keys(st.discovered).length;
  const items = Object.entries(st.items).filter(([k, v]) => v > 0 && k !== 'marks');
  const ITEM_NAMES = { lens: 'Sextant Lens', fluid: 'Compass Fluid', codex: 'Reagent Codex', lanternOil: 'Lantern Oil', echoResin: 'Echo Resin', lodgeSigil: 'Lodge sigil', lanternToken: 'Lantern token', tunedGem: 'Tuned gem', certificate: 'Almanac Certificate', diploma: 'Almanac Diploma', fellowship: 'Almanac Fellowship', mentorBadge: 'Mentor badge', concord: 'Concord Astrolabe', masterSextant: 'Master Sextant' };
  const html = `
    <p class="lead">${esc(st.title)} · ${found} site${found === 1 ? '' : 's'} discovered${W.regionName ? ` · ${esc(W.regionName)}` : ''}</p>
    <h3>Skills</h3><div class="skills">${Object.entries(SKILLS).map(([k, n]) => { const x = st.xp[k] || 0; const t = tierOf(k); const next = TIER_XP[t + 1]; return `<div class="skill"><span>${esc(n)}</span><b>${TIER_NAMES[t]}</b>${bar(next ? (x - TIER_XP[t]) / (next - TIER_XP[t]) : 1)}</div>`; }).join('')}</div>
    <h3>Reputation ledger</h3><table class="ledger">${Object.entries(SOCIETIES).map(([k, n]) => `<tr><td>${esc(n)}</td><td>${st.rep[k] || 0}</td><td>rank ${rankOf(k)}</td></tr>`).join('')}</table>
    <h3>Satchel</h3><p>${items.length ? items.map(([k, v]) => `<span class="chip">${esc(ITEM_NAMES[k] || k.replace('stone:', 'Stone: '))}${v > 1 ? ' × ' + v : ''}</span>`).join(' ') : '<span class="hint">Nothing yet.</span>'} <span class="chip gold">${st.items.marks ?? 300} marks</span></p>
    <h3>Journal</h3>${st.journal.slice(0, 12).map((j) => `<p><b>${esc(j.title)}</b> <small>${new Date(j.t).toLocaleDateString()}</small><br>${esc(j.text)}</p>`).join('') || '<p class="hint">Your story begins with your first discovery.</p>'}
    <h3>Discoveries</h3><p>${W.sites.filter((s) => isFound(s.id)).map((s) => `<button class="chip link" data-act="site" data-arg="${s.id}">${esc(s.name)}</button>`).join(' ') || '<span class="hint">None yet.</span>'}</p>
    <h3>Save</h3><div class="row wrap"><button class="btn small" data-act="export">Export save code</button><button class="btn small ghost" data-act="import">Import</button><button class="btn small ghost" data-act="mode">Switch mode</button><button class="btn small ghost" data-act="how">Safety</button></div>
    <div class="row wrap"><button class="btn small ghost" data-act="sound">Sound: ${st.settings.sound ? 'on' : 'off'}</button><button class="btn small ghost danger" data-act="reset">Erase this atlas</button></div>
    <p class="hint">Coming with multiplayer: shared journals, co-op harmony, parties of four, three-player orrery, mentoring real players.</p>
    <p class="fine">Atlas Occult: Sextants and Compasses · SmoknMirrorz A.C.T. · Map data © OpenStreetMap contributors (ODbL) · Tiles by OpenFreeMap · Fictional orders and rites; no real sacred practice is depicted.</p>`;
  sheet('Your atlas', html, {
    site: (id) => openSite(id),
    export: () => {
      const code = exportCode();
      modal(`<h2>Your save code</h2><p>Copy this somewhere safe. Paste it on any device to continue.</p><textarea class="code" readonly rows="5">${esc(code)}</textarea><div class="row"><button class="btn" data-act="copy">Copy</button><button class="btn ghost" data-act="x">Close</button></div>`,
        { copy: async () => { try { await navigator.clipboard.writeText(code); toast('Copied'); } catch (e) { document.querySelector('.code').select(); toast('Select and copy the code'); } }, x: closeModal });
    },
    import: importDialog,
    mode: () => { location.href = location.pathname; },
    how: () => howToPlay(),
    sound: () => { st.settings.sound = !st.settings.sound; save(); openAtlas(); },
    reset: () => modal('<h2>Erase this atlas?</h2><p>This removes all progress on this device. Export a save code first if you might want it back.</p><div class="row"><button class="btn danger" data-act="y">Erase</button><button class="btn ghost" data-act="n">Keep</button></div>', { y: () => { reset(); location.href = location.pathname; }, n: closeModal }),
  }, { rerender: openAtlas });
}

function importDialog() {
  modal(`<h2>Import a save code</h2><textarea class="code" rows="5" aria-label="Save code" placeholder="AO1.…"></textarea><div class="row"><button class="btn" data-act="ok">Import</button><button class="btn ghost" data-act="x">Cancel</button></div><p class="hint imsg" aria-live="polite"></p>`,
    { x: closeModal, ok: () => { try { importCode(document.querySelector('.code').value); closeModal(); toast('Atlas restored'); setTimeout(() => location.reload(), 600); } catch (e) { document.querySelector('.imsg').textContent = 'That code could not be read.'; } } });
}

// ---------- Sheet chrome ----------
$('#sheet-close').addEventListener('click', closeSheet);
$('#sheet-back').addEventListener('click', sheetBack);
$('#btn-quests').addEventListener('click', openQuests);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (!$('#modal').hidden) return; closeSheet(); } });

renderTitle();
// Deep link: ?mode=armchair starts straight into Armchair Mode (handy for sharing).
const params = new URLSearchParams(location.search);
if (params.get('mode') === 'armchair' && S().safetyAccepted) startArmchair();
