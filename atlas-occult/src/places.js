// Real places from OpenStreetMap (Overpass API) turned into quest sites, deterministically.
import { distance, hash, rng, shuffle, dayKey } from './geo.js';

const MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

export const RADIUS = 1500;

function query(lat, lon, r) {
  const a = `(around:${r},${lat},${lon})`;
  return `[out:json][timeout:25];(
nwr["historic"~"^(memorial|monument|plaque|marker|wayside_cross|milestone|ship|boundary_stone)$"]${a};
nwr["tourism"~"^(artwork|viewpoint|attraction)$"]${a};
nwr["amenity"="fountain"]${a};
nwr["man_made"~"^(pier|lighthouse|bridge)$"]${a};
way["bridge"]["name"]["highway"~"^(footway|pedestrian|path|cycleway|primary|secondary|tertiary|residential|unclassified)$"]${a};
nwr["leisure"~"^(park|garden)$"]["name"]${a};
nwr["natural"="beach"]["name"]${a};
);out center tags 600;`;
}

async function fetchWithTimeout(url, opts, ms) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try { return await fetch(url, { ...opts, signal: c.signal }); } finally { clearTimeout(t); }
}

export async function fetchOverpass(lat, lon, r = RADIUS) {
  const cacheKey = `ao-overpass-${lat.toFixed(3)},${lon.toFixed(3)}`;
  try {
    const c = JSON.parse(sessionStorage.getItem(cacheKey) || 'null');
    if (c && c.elements) return c.elements;
  } catch (e) { /* ignore */ }
  const body = 'data=' + encodeURIComponent(query(lat, lon, r));
  for (const m of MIRRORS) {
    try {
      const res = await fetchWithTimeout(m, { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }, 20000);
      if (!res.ok) continue;
      const j = await res.json();
      if (!j.elements) continue;
      const els = j.elements.map((x) => ({ id: x.type[0] + x.id, lat: x.lat ?? x.center?.lat, lon: x.lon ?? x.center?.lon, tags: x.tags || {} })).filter((x) => x.lat != null);
      try { sessionStorage.setItem(cacheKey, JSON.stringify({ elements: els })); } catch (e) { /* ignore */ }
      return els;
    } catch (e) { /* try next mirror */ }
  }
  throw new Error('Overpass unavailable');
}

const KIND_LABEL = {
  marker: 'Historic marker', monument: 'Monument', artwork: 'Public artwork', fountain: 'Fountain',
  bridge: 'Bridge', shore: 'Shoreline', park: 'Park', viewpoint: 'Viewpoint', landmark: 'Landmark',
};
export const kindLabel = (k) => KIND_LABEL[k] || 'Landmark';

export function classify(t) {
  const n = t.name || '';
  if (t.access === 'private' || t.access === 'no') return null;
  if (t.man_made === 'breakwater') return null;
  if (t.man_made === 'pier' || t.man_made === 'lighthouse' || t.natural === 'beach') return 'shore';
  if (/\b(beach|harbou?r|lakefront|lakeshore|shore|pier|marina)\b/i.test(n) && (t.leisure || t.tourism)) return 'shore';
  if (t.bridge || t.man_made === 'bridge') return /bridge|viaduct|crossing/i.test(n) ? 'bridge' : null;
  if (t.amenity === 'fountain') return 'fountain';
  if (t.historic === 'monument') return 'monument';
  if (t.historic === 'memorial') return /statue|bust|obelisk|stele|stone/.test(t.memorial || '') ? 'monument' : 'marker';
  if (t.historic) return t.historic === 'building' ? null : 'marker';
  if (t.tourism === 'artwork') return 'artwork';
  if (t.tourism === 'viewpoint') return 'viewpoint';
  if (t.leisure === 'park' || t.leisure === 'garden') return 'park';
  if (t.tourism === 'attraction') return 'landmark';
  return null;
}

function displayName(t, kind) {
  if (t.name) return t.name;
  if (kind === 'marker') return t.inscription ? 'Unnamed marker' : 'Historic plaque';
  if (kind === 'artwork') return 'Untitled artwork';
  if (kind === 'fountain') return 'Public fountain';
  return kindLabel(kind);
}

// Build the site list around a center. Same input -> same sites.
export function buildSites(elements, center, excluded = {}, max = 48) {
  const cands = [];
  for (const e of elements) {
    const kind = classify(e.tags || {});
    if (!kind || excluded[e.id]) continue;
    if (!e.tags.name && kind !== 'marker' && kind !== 'fountain' && kind !== 'artwork') continue;
    const d = distance(center, e);
    if (d > RADIUS) continue;
    cands.push({ id: e.id, lat: e.lat, lon: e.lon, kind, name: displayName(e.tags, kind), tags: e.tags, d, h: hash(e.id) });
  }
  // Spread: nearest first, but no two sites within 45 m; keep variety by bucketing.
  cands.sort((a, b) => a.d - b.d || a.h - b.h);
  const out = [];
  for (const c of cands) {
    if (out.some((o) => distance(o, c) < 45)) continue;
    if (out.some((o) => o.name === c.name && distance(o, c) < 400)) continue;
    out.push(c);
    if (out.length >= max) break;
  }
  // Variety: make sure shorelines, bridges, fountains and parks within range are represented.
  for (const kind of ['shore', 'bridge', 'fountain', 'park']) {
    let have = out.filter((o) => o.kind === kind).length;
    for (const c of cands) {
      if (have >= 2) break;
      if (c.kind !== kind || out.includes(c) || out.some((o) => distance(o, c) < 45)) continue;
      out.push(c); have++;
    }
  }
  return out;
}

function pickSpread(list, n, minGap, seed) {
  const r = rng(seed);
  const order = shuffle(r, list.slice(0, Math.max(n * 3, 12)));
  const out = [];
  for (const s of order) {
    if (out.every((o) => distance(o, s) >= minGap)) out.push(s);
    if (out.length === n) break;
  }
  for (const s of list) { if (out.length >= n) break; if (!out.includes(s)) out.push(s); }
  return out.slice(0, n);
}

const GEMS = [
  { gem: 'Garnet', note: 0, color: '#9b2335' },
  { gem: 'Citrine', note: 1, color: '#e4a72b' },
  { gem: 'Peridot', note: 2, color: '#8db600' },
  { gem: 'Blue topaz', note: 3, color: '#4aa3df' },
  { gem: 'Moonstone', note: 4, color: '#c9cfe0' },
];

export function zoneOf(site) {
  if (site.kind === 'shore') return 'shore';
  if (site.kind === 'bridge') return 'river';
  if (site.kind === 'park' || site.kind === 'viewpoint') return 'grove';
  if (site.kind === 'fountain') return 'spring';
  if (site.kind === 'artwork') return 'forge';
  return 'stone';
}

export function assignQuests(sites, center) {
  const by = (kinds) => sites.filter((s) => kinds.includes(s.kind));
  const orAll = (l, min) => (l.length >= min ? l : l.concat(sites.filter((s) => !l.includes(s))));
  const A = {};
  const meridianPool = orAll(by(['monument', 'marker', 'artwork', 'landmark']), 3);
  A.meridian = pickSpread(meridianPool, 3, 150, 'meridian').map((s, i) => {
    const targets = sites.filter((t) => t !== s && distance(s, t) > 180 && distance(s, t) < 1100 && t.tags.name);
    const t = targets.length ? targets[hash(s.id + 'tgt') % targets.length] : sites.find((x) => x !== s);
    return { site: s.id, target: t ? t.id : null };
  });
  const stonePool = orAll(by(['artwork', 'fountain', 'monument']), 5);
  A.stones = pickSpread(stonePool, 5, 100, 'stones').map((s, i) => ({ site: s.id, ...GEMS[i] }));
  const pilPool = orAll(by(['park', 'marker', 'viewpoint', 'fountain', 'monument']), 7);
  A.pilgrim = pickSpread(pilPool, 7, 90, 'pilgrim').map((s) => s.id);
  const near = sites.slice(0, 24);
  A.almanac = [1, 2, 3].map((term) => pickSpread(near, 3, 120, 'almanac' + term).map((s) => s.id));
  const shore = by(['shore']); const bridges = by(['bridge']);
  const parkNearWater = by(['park', 'viewpoint']).filter((s) => /lake|river|shore|harbo|bay|beach|water|pier/i.test(s.name));
  A.schism = {
    shore: (shore[0] || parkNearWater[0] || by(['park', 'viewpoint'])[0] || sites[0])?.id,
    shoreReal: !!(shore[0] || parkNearWater[0]),
    bridge: (bridges[0] || by(['monument', 'landmark'])[0] || sites[1] || sites[0])?.id,
    bridgeReal: !!bridges[0],
  };
  const today = dayKey();
  const tmr = dayKey(new Date(Date.now() + 86400000));
  const mPool = orAll(by(['park', 'fountain', 'landmark', 'viewpoint']), 1);
  A.market = { today: mPool[hash('market' + today) % mPool.length]?.id, tomorrow: mPool[hash('market' + tmr) % mPool.length]?.id };
  A.orrery = sites[hash('orrery' + today) % Math.max(1, Math.min(sites.length, 30))]?.id;
  return A;
}
