// Save state: localStorage plus export/import save codes.
const KEY = 'atlas-occult-save-v1';

export const SKILLS = {
  bearing: 'Bearing Reading', cipher: 'Cipher Literacy', discretion: 'Discretion',
  ear: 'Ear Training', rhythm: 'Rhythm Locking', gemlore: 'Gem Lore',
  celestial: 'Celestial Fixing', reckoning: 'Dead Reckoning', teaching: 'Teaching',
  reagent: 'Reagent Lore', handling: 'Safe Handling', recipe: 'Recipe Discovery',
  stillness: 'Stillness', offering: 'Offering', hospitality: 'Hospitality',
  survey: 'Survey', evidence: 'Evidence Weighing', diplomacy: 'Diplomacy',
  appraisal: 'Appraisal', haggling: 'Haggling', provenance: 'Provenance Tracing',
};
export const TIER_XP = [0, 100, 250];
export const TIER_NAMES = ['Novice', 'Adept', 'Master'];

export const SOCIETIES = {
  meridianLodge: 'Lodge of the True Meridian',
  lanternLodge: 'Lantern Lodge (rivals)',
  resonants: 'Choir of Resonants',
  academy: 'The Almanac School',
  transmuters: 'Ledger of Transmuters',
  longRoad: 'Fellowship of the Long Road',
  guild: 'Meridian Guild',
  circle: "Wayfarers' Circle",
  market: 'Midnight Market',
};

export const LAYERS = {
  standard: { name: 'Standard', base: true },
  occult: { name: 'Occult', base: true },
  bearings: { name: 'Sextant bearings', base: true },
  lodge: { name: 'Lodge lines', from: 'The Meridian Oath' },
  sound: { name: 'Sound circles', from: 'The Singing Stones' },
  library: { name: 'Academy library', from: 'The Almanac School' },
  heat: { name: 'Reagent heat map', from: "The Alchemist's Ledger" },
  trails: { name: 'Pilgrim trails', from: 'The Pilgrim Road' },
  factions: { name: 'Faction maps', from: "The Cartographers' Schism" },
  lanterns: { name: 'Market lanterns', from: 'The Midnight Gem Market' },
};

function fresh() {
  return {
    v: 1,
    created: Date.now(),
    title: 'Wanderer',
    mode: null, // 'field' | 'armchair'
    pos: null, // last armchair position
    region: null,
    discovered: {}, // siteId -> {t, name}
    swapped: {}, // siteId -> true (player said they can't access it)
    names: {}, // siteId -> player-proposed name (rank 3+)
    xp: {},
    rep: {},
    items: {}, // id -> count
    reagents: {},
    gathered: {}, // siteId -> timestamp
    layersUnlocked: { standard: true, occult: true },
    layer: 'standard',
    overlays: {},
    journal: [],
    q: {
      meridian: { step: 0, tests: [], cipher: [], choice: null, done: false },
      stones: { tones: {}, done: false, mode: null },
      almanac: { lessons: {}, exams: {}, lockUntil: 0, tracks: {}, done: false, remedial: false },
      alchemy: { recipes: {}, crafted: {}, done: false },
      pilgrim: { order: [], visits: {}, blessings: [], done: false },
      schism: { node: '0', path: null, sites: {}, talked: {}, done: false, concord: false },
      market: { stones: 0, arcs: {}, bannedUntil: 0, practice: 0, done: false, appraised: [] },
      orrery: { allies: [], stages: {}, done: false },
    },
    settings: { sound: true },
  };
}

let state = load();

function deepMerge(base, add) {
  for (const k of Object.keys(add || {})) {
    if (add[k] && typeof add[k] === 'object' && !Array.isArray(add[k]) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) deepMerge(base[k], add[k]);
    else base[k] = add[k];
  }
  return base;
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return deepMerge(fresh(), JSON.parse(raw));
  } catch (e) { /* ignore */ }
  return fresh();
}

export function S() { return state; }
export function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full or private mode */ } }
export function reset() { state = fresh(); save(); }

export function exportCode() {
  const json = JSON.stringify(state);
  const bytes = new TextEncoder().encode(json);
  let bin = ''; bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return 'AO1.' + btoa(bin);
}
export function importCode(code) {
  const c = code.trim().replace(/^AO1\./, '');
  const bin = atob(c);
  const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
  const obj = JSON.parse(new TextDecoder().decode(bytes));
  if (!obj || obj.v !== 1 || !obj.q) throw new Error('Not an Atlas Occult save code');
  state = deepMerge(fresh(), obj); save();
}

const listeners = new Set();
export function onChange(fn) { listeners.add(fn); }
export function changed() { save(); listeners.forEach((f) => f()); }

export function tierOf(skill) {
  const x = state.xp[skill] || 0;
  return x >= TIER_XP[2] ? 2 : x >= TIER_XP[1] ? 1 : 0;
}

let toastFn = () => {};
export function setToast(fn) { toastFn = fn; }

export function addXP(skill, n) {
  const before = tierOf(skill);
  state.xp[skill] = (state.xp[skill] || 0) + n;
  const after = tierOf(skill);
  if (after > before) toastFn(`${SKILLS[skill]} rises to ${TIER_NAMES[after]}`);
}
export function addRep(soc, n) { state.rep[soc] = (state.rep[soc] || 0) + n; }
export const RANKS = [0, 20, 50, 90, 140];
export function rankOf(soc) { const r = state.rep[soc] || 0; let k = 1; RANKS.forEach((t, i) => { if (r >= t) k = i + 1; }); return k; }
export function addItem(id, n = 1) { state.items[id] = (state.items[id] || 0) + n; }
export function hasItem(id) { return (state.items[id] || 0) > 0; }
export function unlockLayer(id) {
  if (!state.layersUnlocked[id]) { state.layersUnlocked[id] = true; toastFn(`Map layer unlocked: ${LAYERS[id].name}`); }
}
export function journal(title, text) { state.journal.unshift({ t: Date.now(), title, text }); }
