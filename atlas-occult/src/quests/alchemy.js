// The Alchemist's Ledger (Transmuter). Gather fictional reagents by zone and time of day; discover recipes at the bench.
import { S, changed, addXP, addRep, addItem, hasItem, tierOf, unlockLayer, journal } from '../state.js';
import { W, site, atSite, isFound } from '../world.js';
import { sheet, esc, dialogue, toast, modal, closeModal } from '../ui.js';
import { hub } from '../hub.js';
import { zoneOf } from '../places.js';
import { timeBand } from './common.js';
import { chime, thud } from '../audio.js';

const MASTER = 'Transmuter Odile Fenn';
export const REAGENTS = {
  lakeGlass: { name: 'Lake Glass', color: '#8cc7e8', note: 'frosted shards of fictional lake glass' },
  fogPearl: { name: 'Fog Pearl', color: '#dfe6ee', note: 'a bead of morning or evening mist' },
  riverSilt: { name: 'River Silt', color: '#b9a27a', note: 'fine daylight silt' },
  moonSilt: { name: 'Moon Silt', color: '#c9c3e6', note: 'silt that only settles by night' },
  dewMoss: { name: 'Dew Moss', color: '#9cc98a', note: 'damp green moss' },
  ashBloom: { name: 'Ash Bloom', color: '#cfc6b8', note: 'a grey evening flower' },
  clearSpring: { name: 'Clear Spring', color: '#bfe3ef', note: 'a vial of spring water' },
  patina: { name: 'Patina Flake', color: '#7fbfa3', note: 'a flake of green bronze bloom' },
  stoneSalt: { name: 'Stone Salt', color: '#efe7d6', note: 'pale salt crystals' },
};
// zone -> band -> reagent
export const ZONE_TABLE = {
  shore: { morning: 'fogPearl', day: 'lakeGlass', evening: 'fogPearl', night: 'lakeGlass' },
  river: { morning: 'riverSilt', day: 'riverSilt', evening: 'riverSilt', night: 'moonSilt' },
  grove: { morning: 'dewMoss', day: 'dewMoss', evening: 'ashBloom', night: 'ashBloom' },
  spring: { morning: 'clearSpring', day: 'clearSpring', evening: 'clearSpring', night: 'clearSpring' },
  forge: { morning: 'patina', day: 'patina', evening: 'patina', night: 'patina' },
  stone: { morning: 'stoneSalt', day: 'stoneSalt', evening: 'stoneSalt', night: 'stoneSalt' },
};
export const ZONE_NAMES = { shore: 'Shoreline', river: 'Riverbank & bridges', grove: 'Parks & groves', spring: 'Fountains', forge: 'Artworks (bronze)', stone: 'Stone markers' };
export const RECIPES = [
  { id: 'lens', name: 'Sextant Lens', parts: ['lakeGlass', 'stoneSalt', 'clearSpring'], effect: 'Sextant tolerance +1° and a steadier horizon.' },
  { id: 'fluid', name: 'Compass Fluid', parts: ['clearSpring', 'riverSilt', 'dewMoss'], effect: 'A calmer needle; the compass panel also names the second-nearest site.' },
  { id: 'codex', name: 'Reagent Codex', parts: ['patina', 'ashBloom', 'moonSilt'], effect: 'Unlocks the Reagent heat map layer.' },
  { id: 'lanternOil', name: 'Lantern Oil', parts: ['fogPearl', 'ashBloom', 'stoneSalt'], effect: 'One extra appraisal test per stone at the Midnight Market.' },
  { id: 'echoResin', name: 'Echo Resin', parts: ['patina', 'clearSpring', 'lakeGlass'], effect: 'Steadies the Orrery’s tone stage.' },
];
const COOLDOWN = 6 * 3600 * 1000;
const q = () => S().q.alchemy;

export function reagentAt(s, d = new Date()) { return ZONE_TABLE[zoneOf(s)][timeBand(d)]; }

function gather(s) {
  const st = S(); const last = st.gathered[s.id] || 0;
  if (Date.now() - last < COOLDOWN) return toast('This place has given what it can for now. Return in a few hours.');
  const r = reagentAt(s); const n = tierOf('reagent') >= 1 ? 2 : 1;
  st.reagents[r] = (st.reagents[r] || 0) + n; st.gathered[s.id] = Date.now();
  addXP('reagent', 10); chime(); changed();
  toast(`Gathered ${n} × ${REAGENTS[r].name} (${timeBand()})`);
  hub.openSite(s.id, { replace: true });
}

export function open() {
  const st = S(); const aq = q(); const band = timeBand();
  const inv = Object.entries(st.reagents).filter(([, v]) => v > 0);
  const html = `<p class="beat">“Three parts patience, one part ash. The rest is timing.”</p>
    ${dialogue(MASTER, 'Every kind of place yields its own reagent, and the hour changes what you find. Gather, then try three at a time at the bench. Mind the heat.')}
    <h3>Ledger: what each place yields now (${band})</h3>
    <table class="ledger">${Object.entries(ZONE_TABLE).map(([z, t]) => `<tr><td>${ZONE_NAMES[z]}</td><td><span class="gem-dot" style="background:${REAGENTS[t[band]].color}"></span>${REAGENTS[t[band]].name}</td></tr>`).join('')}</table>
    <p class="hint">Some reagents appear only at certain hours: Fog Pearl at dawn and dusk, Moon Silt and Ash Bloom after dark.</p>
    <h3>Satchel</h3>${inv.length ? `<div class="row wrap">${inv.map(([k, v]) => `<span class="chip"><span class="gem-dot" style="background:${REAGENTS[k].color}"></span>${REAGENTS[k].name} × ${v}</span>`).join('')}</div>` : '<p class="hint">Empty. Visit a discovered place and gather.</p>'}
    <button class="btn" data-act="bench" ${inv.length ? '' : 'disabled'}>Go to the bench</button>
    <h3>Recipes found</h3>${RECIPES.map((r) => aq.recipes[r.id] ? `<p><b>${r.name}</b>: ${r.parts.map((p) => REAGENTS[p].name).join(' + ')}. <small>${r.effect}</small></p>` : `<p class="hint">??? (${RECIPES.indexOf(r) + 1})</p>`).join('')}
    ${aq.done ? '<p class="reward">✦ Ledger complete: lens, fluid and codex crafted.</p>' : '<p class="hint">Craft the Sextant Lens, Compass Fluid and Reagent Codex to complete the Ledger.</p>'}
    <p class="hint">Safe handling: every reagent here is fictional. In the real world, never collect from water, plants in protected areas, or monuments. Gathering is a tap, not a touch.</p>`;
  sheet("The Alchemist's Ledger", html, { bench }, { img: './img/q-alchemy.webp', rerender: open });
}

function bench() {
  const st = S(); let slots = [];
  const view = () => {
    const avail = Object.entries(st.reagents).filter(([k, v]) => v - slots.filter((s) => s === k).length > 0);
    sheet('The bench', `<p>Choose three reagents.</p>
      <div class="slots">${[0, 1, 2].map((i) => `<div class="slot">${slots[i] ? `<span class="gem-dot" style="background:${REAGENTS[slots[i]].color}"></span>${REAGENTS[slots[i]].name}` : 'empty'}</div>`).join('')}</div>
      <div class="row wrap">${avail.map(([k, v]) => `<button class="btn small ghost" data-act="add" data-arg="${k}" ${slots.length >= 3 ? 'disabled' : ''}>${REAGENTS[k].name} (${v - slots.filter((s) => s === k).length})</button>`).join('')}</div>
      <div class="row"><button class="btn" data-act="heat" ${slots.length === 3 ? '' : 'disabled'}>Heat the mixture</button><button class="btn ghost" data-act="clear">Empty</button></div>`,
    { add: (k) => { slots.push(k); view(); }, clear: () => { slots = []; view(); }, heat: () => heat(slots, view) }, { keepStack: true });
  };
  sheet('The bench', '', {}, { push: true });
  view();
}

function heat(slots, back) {
  const tier = tierOf('handling');
  const width = [14, 20, 26][tier];
  const zone = 30 + Math.random() * (70 - width);
  let pos = 0, dir = 1, raf = 0;
  modal(`<h2>Mind the heat</h2><p>Stop the flame inside the gold band.</p><div class="heat"><div class="heat-zone" style="left:${zone}%;width:${width}%"></div><div class="heat-needle"></div></div><div class="row"><button class="btn" data-act="stop">Stop</button></div>`, {
    stop: () => {
      cancelAnimationFrame(raf); closeModal();
      const ok = pos >= zone && pos <= zone + width;
      addXP('handling', ok ? 12 : 4);
      if (!ok) { thud(); toast('Too hot or too cold. The mixture clouds; your reagents are safe.'); return back(); }
      craft(slots);
    },
  }, (root) => {
    const n = root.querySelector('.heat-needle');
    const step = () => { pos += dir * 0.9; if (pos > 100 || pos < 0) dir *= -1; n.style.left = pos + '%'; raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    root._cleanup = () => cancelAnimationFrame(raf);
  });
}

function craft(slots) {
  const st = S(); const aq = q();
  const key = slots.slice().sort().join('+');
  const rec = RECIPES.find((r) => r.parts.slice().sort().join('+') === key);
  slots.forEach((k) => (st.reagents[k] -= 1));
  if (!rec) { addXP('recipe', 4); thud(); changed(); toast('It fizzles into pleasant-smelling nothing. A lesson, not a loss.'); return open(); }
  const isNew = !aq.recipes[rec.id];
  aq.recipes[rec.id] = true; aq.crafted[rec.id] = (aq.crafted[rec.id] || 0) + 1;
  addItem(rec.id); addXP('recipe', isNew ? 25 : 5); addRep('transmuters', isNew ? 10 : 2);
  if (rec.id === 'codex') { unlockLayer('heat'); S().overlays.heat = true; }
  if (isNew) journal(`Recipe: ${rec.name}`, `${rec.parts.map((p) => REAGENTS[p].name).join(' + ')}. ${rec.effect}`);
  if (!aq.done && ['lens', 'fluid', 'codex'].every((id) => aq.recipes[id])) { aq.done = true; journal('The Ledger balanced', 'Lens, fluid and codex: your instruments are your own work now.'); }
  chime(); changed(); hub.refresh();
  toast(`${isNew ? 'New recipe! ' : ''}${rec.name} crafted`);
  open();
}

export default {
  id: 'alchemy', title: "The Alchemist's Ledger", role: 'Transmuter', img: './img/q-alchemy.webp',
  beat: 'Three parts patience, one part ash. The rest is timing.',
  summary: 'Gather fictional reagents whose kind depends on the place (shore, bridge, park, fountain, bronze, stone) and the hour, then discover recipes for your own instruments.',
  skills: ['reagent', 'handling', 'recipe'],
  progress() { const n = Object.keys(q().recipes).length; return { frac: q().done ? 1 : Math.min(1, ['lens', 'fluid', 'codex'].filter((x) => q().recipes[x]).length / 3), text: `${n}/${RECIPES.length} recipes` }; },
  tag() { return null; },
  actionsAt(s) { if (!isFound(s.id)) return []; const r = reagentAt(s); return [{ label: `Gather ${REAGENTS[r].name}`, fn: () => gather(s) }]; },
  overlay({ pt }) { return { type: 'FeatureCollection', features: W.sites.map((s) => pt(s, { color: REAGENTS[reagentAt(s)].color })) }; },
  open,
};
