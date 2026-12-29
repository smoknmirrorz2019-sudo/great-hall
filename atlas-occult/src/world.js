// World runtime: sites, player position, heading, discovery.
import { distance, bearing } from './geo.js';
import { S, changed, addXP, unlockLayer, journal } from './state.js';
import { buildSites, assignQuests } from './places.js';

export const DISCOVERY_RADIUS = 40;

export const W = {
  center: null,
  elements: [],
  sites: [],
  byId: {},
  A: null,
  player: null, // {lat, lon, acc}
  heading: 0,
  headingSource: 'map', // 'device' | 'map' | 'manual'
  regionName: '',
  armchair: false,
  traveling: null,
  listeners: new Set(),
  track: null, // exam track recording [[lon,lat],...]
};

export function emit(type, data) { W.listeners.forEach((f) => f(type, data)); }
export function on(fn) { W.listeners.add(fn); }

export function setWorld(elements, center, regionName) {
  W.elements = elements; W.center = center; W.regionName = regionName;
  rebuild();
}

export function rebuild() {
  W.sites = buildSites(W.elements, W.center, S().swapped);
  W.byId = Object.fromEntries(W.sites.map((s) => [s.id, s]));
  W.A = assignQuests(W.sites, W.center);
  emit('sites');
}

export function site(id) { return W.byId[id]; }
export function isFound(id) { return !!S().discovered[id]; }

export function effectiveRadius() {
  const acc = W.player?.acc ?? 0;
  return DISCOVERY_RADIUS + (S().q.pilgrim.blessings.includes('swiftFoot') ? 5 : 0) + Math.max(0, Math.min(acc, 60) - 20) * 0.5;
}
export function gpsTooRough() { return !W.armchair && (W.player?.acc ?? 0) > 75; }

export function distTo(s) { return W.player && s ? distance(W.player, s) : Infinity; }
export function atSite(s) { return !!s && !gpsTooRough() && distTo(s) <= effectiveRadius(); }
export function bearingTo(s) { return W.player ? bearing(W.player, s) : 0; }

export function nearestUndiscovered() {
  let best = null, bd = Infinity;
  for (const s of W.sites) {
    if (isFound(s.id)) continue;
    const d = distTo(s);
    if (d < bd) { bd = d; best = s; }
  }
  return best;
}

export function setPlayer(p) {
  W.player = p;
  if (W.armchair) S().pos = { lat: p.lat, lon: p.lon };
  if (W.track) {
    const last = W.track[W.track.length - 1];
    if (!last || distance({ lon: last[0], lat: last[1] }, p) > 6) W.track.push([p.lon, p.lat]);
  }
  checkDiscovery();
  emit('player');
}

function checkDiscovery() {
  if (gpsTooRough()) return;
  const r = effectiveRadius();
  for (const s of W.sites) {
    if (!isFound(s.id) && distTo(s) <= r) discover(s);
  }
}

export function discover(s) {
  const st = S();
  st.discovered[s.id] = { t: Date.now(), name: s.name };
  addXP('reckoning', 4);
  const n = Object.keys(st.discovered).length;
  if (n === 1) journal('The first page', `You found ${s.name}. The atlas warms under your thumb; somewhere a needle stirs.`);
  changed();
  emit('discover', s);
}

export function swapSite(s) {
  S().swapped[s.id] = true;
  changed();
  rebuild();
}
