// MapLibre map: free OpenFreeMap tiles (OpenStreetMap data), site markers, layers, fog of war.
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { W, isFound, on, nearestUndiscovered } from './world.js';
import { S } from './state.js';
import { circlePolygon, bearing, distance, destination } from './geo.js';
import { esc } from './ui.js';

export const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';
let map, playerMarker, fogCanvas;
const markers = new Map();
let onSiteTap = () => {}, onMapTap = () => {};

const KIND_GLYPH = { marker: '◈', monument: '⧫', artwork: '✶', fountain: '❂', bridge: '⌒', shore: '≈', park: '❦', viewpoint: '◉', landmark: '✦' };

export function getMap() { return map; }

export function initMap(container, center, handlers) {
  onSiteTap = handlers.onSiteTap; onMapTap = handlers.onMapTap;
  map = new maplibregl.Map({
    container, style: STYLE_URL, center: [center.lon, center.lat], zoom: 15.4, pitch: 0,
    attributionControl: false, maxZoom: 19, minZoom: 11, dragRotate: true, touchPitch: false,
  });
  map.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: 'Places © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> · Tiles <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a>' }), 'bottom-right');
  map.addControl(new maplibregl.NavigationControl({ showZoom: false, visualizePitch: false }), 'top-right');
  map.on('click', (e) => { if (!e.originalEvent.target.closest('.site-mk')) onMapTap({ lat: e.lngLat.lat, lon: e.lngLat.lng }); });
  map.on('rotate', () => { if (W.headingSource === 'map') { W.heading = (map.getBearing() + 360) % 360; handlers.onHeading?.(); } });
  map.on('load', () => { addLayers(); refreshAll(); });
  map.on('error', (e) => { if (e?.error?.status === 404) return; });

  fogCanvas = document.createElement('canvas');
  fogCanvas.className = 'fog';
  container.appendChild(fogCanvas);
  const par = document.createElement('div'); par.className = 'parchment-veil'; container.appendChild(par);
  map.on('render', drawFog);
  window.addEventListener('resize', drawFog);

  on((type) => {
    if (type === 'sites' || type === 'discover') refreshAll();
    if (type === 'player') { refreshPlayer(); refreshBearings(); drawFog(); keepInView(); }
  });
  return map;
}

const empty = () => ({ type: 'FeatureCollection', features: [] });
const SRC = ['acc', 'bearings', 'bearing-labels', 'leys', 'lodge', 'sound', 'trails', 'factions', 'answer', 'track', 'heat', 'library', 'lanterns'];

function addLayers() {
  SRC.forEach((s) => map.addSource(s, { type: 'geojson', data: empty() }));
  map.addLayer({ id: 'acc', type: 'fill', source: 'acc', paint: { 'fill-color': '#7fb2d9', 'fill-opacity': 0.14 } });
  map.addLayer({ id: 'sound', type: 'fill', source: 'sound', paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.13 } });
  map.addLayer({ id: 'sound-line', type: 'line', source: 'sound', paint: { 'line-color': ['get', 'color'], 'line-width': 1.5, 'line-dasharray': [2, 2] } });
  map.addLayer({ id: 'heat', type: 'circle', source: 'heat', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 13, 10, 17, 40], 'circle-color': ['get', 'color'], 'circle-opacity': 0.28, 'circle-blur': 0.8 } });
  map.addLayer({ id: 'factions', type: 'fill', source: 'factions', paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.16 } });
  map.addLayer({ id: 'leys', type: 'line', source: 'leys', paint: { 'line-color': '#c9a227', 'line-width': 2, 'line-opacity': 0.75, 'line-dasharray': [1, 2] } });
  map.addLayer({ id: 'lodge', type: 'line', source: 'lodge', paint: { 'line-color': '#3d7ab8', 'line-width': 2.5, 'line-opacity': 0.8 } });
  map.addLayer({ id: 'trails', type: 'line', source: 'trails', paint: { 'line-color': '#e7b53c', 'line-width': ['get', 'w'], 'line-opacity': 0.85, 'line-blur': 2 } });
  map.addLayer({ id: 'bearings', type: 'line', source: 'bearings', paint: { 'line-color': '#9a7b2f', 'line-width': 1.2, 'line-opacity': 0.7 } });
  map.addLayer({ id: 'bearing-labels', type: 'symbol', source: 'bearing-labels', layout: { 'text-field': ['get', 'label'], 'text-font': ['Noto Sans Regular'], 'text-size': 13, 'text-allow-overlap': false }, paint: { 'text-color': '#6b5420', 'text-halo-color': '#fdf8ea', 'text-halo-width': 2 } });
  map.addLayer({ id: 'answer', type: 'line', source: 'answer', paint: { 'line-color': '#2e6da4', 'line-width': 3, 'line-dasharray': [2, 1.5] } });
  map.addLayer({ id: 'track', type: 'line', source: 'track', paint: { 'line-color': ['get', 'color'], 'line-width': 5, 'line-opacity': 0.85 } });
  map.addLayer({ id: 'library', type: 'circle', source: 'library', paint: { 'circle-radius': 7, 'circle-color': '#5e9c76', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
  map.addLayer({ id: 'lanterns', type: 'circle', source: 'lanterns', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 13, 14, 17, 60], 'circle-color': '#f6d36b', 'circle-opacity': 0.35, 'circle-blur': 0.6 } });
  applyLayerVisibility();
}

function setData(id, fc) { const s = map?.getSource(id); if (s) s.setData(fc); }
const line = (coords, props = {}) => ({ type: 'Feature', properties: props, geometry: { type: 'LineString', coordinates: coords } });
const poly = (ring, props = {}) => ({ type: 'Feature', properties: props, geometry: { type: 'Polygon', coordinates: [ring] } });
const pt = (s, props = {}) => ({ type: 'Feature', properties: props, geometry: { type: 'Point', coordinates: [s.lon, s.lat] } });

export function refreshAll() {
  if (!map) return;
  refreshMarkers(); refreshPlayer(); refreshBearings(); refreshOverlays(); drawFog();
}

let questTagFn = () => null;
export function setQuestTagger(fn) { questTagFn = fn; }

function refreshMarkers() {
  const keep = new Set();
  for (const s of W.sites) {
    keep.add(s.id);
    let m = markers.get(s.id);
    const found = isFound(s.id);
    const tag = questTagFn(s);
    const html = `<span class="mk-glyph">${KIND_GLYPH[s.kind] || '✦'}</span>${tag ? `<span class="mk-tag">${tag}</span>` : ''}`;
    if (!m) {
      const el = document.createElement('button');
      el.className = 'site-mk';
      el.type = 'button';
      el.addEventListener('click', (e) => { e.stopPropagation(); onSiteTap(W.byId[s.id]); });
      m = new maplibregl.Marker({ element: el }).setLngLat([s.lon, s.lat]).addTo(map);
      markers.set(s.id, m);
    }
    const el = m.getElement();
    el.className = `site-mk kind-${s.kind} ${found ? 'found' : 'hidden-site'}`;
    el.setAttribute('aria-label', found ? `${s.name}` : 'Undiscovered site');
    el.dataset.site = s.id;
    el.innerHTML = html;
    el.title = found ? s.name : 'Undiscovered';
  }
  for (const [id, m] of markers) if (!keep.has(id)) { m.remove(); markers.delete(id); }
}

function refreshPlayer() {
  if (!map || !W.player) return;
  if (!playerMarker) {
    const el = document.createElement('div');
    el.className = 'player-mk';
    el.innerHTML = '<div class="pm-cone"></div><div class="pm-dot"></div>';
    playerMarker = new maplibregl.Marker({ element: el, rotationAlignment: 'map' }).setLngLat([W.player.lon, W.player.lat]).addTo(map);
  }
  playerMarker.setLngLat([W.player.lon, W.player.lat]);
  playerMarker.getElement().querySelector('.pm-cone').style.transform = `rotate(${W.heading}deg)`;
  setData('acc', { type: 'FeatureCollection', features: W.player.acc > 5 ? [poly(circlePolygon(W.player, W.player.acc))] : [] });
}
export function refreshHeadingCone() { if (playerMarker) playerMarker.getElement().querySelector('.pm-cone').style.transform = `rotate(${W.heading}deg)`; }

function refreshBearings() {
  if (!map || !W.player) return;
  const on = S().layer === 'bearings';
  const feats = [], labels = [];
  if (on) {
    for (const s of W.sites) {
      const d = distance(W.player, s);
      if (d > 1500 || d < 15) continue;
      const b = bearing(W.player, s);
      feats.push(line([[W.player.lon, W.player.lat], [s.lon, s.lat]]));
      const mid = destination(W.player, b, d * 0.62);
      labels.push(pt(mid, { label: `${Math.round(b)}°` }));
    }
  }
  setData('bearings', { type: 'FeatureCollection', features: feats });
  setData('bearing-labels', { type: 'FeatureCollection', features: labels });
}

let overlayProviders = {};
export function setOverlayProviders(p) { overlayProviders = p; }

export function refreshOverlays() {
  if (!map || !map.getSource('leys')) return;
  const st = S();
  // Ley lines in Occult layer: connect discovered sites in discovery order.
  const found = W.sites.filter((s) => isFound(s.id)).sort((a, b) => st.discovered[a.id].t - st.discovered[b.id].t);
  const leys = [];
  for (let i = 1; i < found.length; i++) leys.push(line([[found[i - 1].lon, found[i - 1].lat], [found[i].lon, found[i].lat]]));
  setData('leys', { type: 'FeatureCollection', features: st.layer === 'occult' ? leys : [] });
  for (const k of ['lodge', 'sound', 'trails', 'factions', 'heat', 'library', 'lanterns']) {
    const fc = st.overlays[k] && st.layersUnlocked[k] && overlayProviders[k] ? overlayProviders[k]({ line, poly, pt, circlePolygon }) : empty();
    setData(k, fc);
  }
  applyLayerVisibility();
}

export function setExamLines(answer, trackFeatures) {
  setData('answer', answer ? { type: 'FeatureCollection', features: [line(answer)] } : empty());
  setData('track', trackFeatures ? { type: 'FeatureCollection', features: trackFeatures } : empty());
}

function applyLayerVisibility() {
  const c = map?.getContainer();
  if (!c) return;
  c.classList.toggle('occult', S().layer === 'occult');
  c.classList.toggle('bearing-mode', S().layer === 'bearings');
  drawFog();
}

export function setLayer(id) { S().layer = id; refreshBearings(); refreshOverlays(); }

function drawFog() {
  if (!map || !fogCanvas) return;
  const c = map.getContainer();
  const w = c.clientWidth, h = c.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
  if (fogCanvas.width !== w * dpr || fogCanvas.height !== h * dpr) { fogCanvas.width = w * dpr; fogCanvas.height = h * dpr; fogCanvas.style.width = w + 'px'; fogCanvas.style.height = h + 'px'; }
  const g = fogCanvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  if (S().layer !== 'occult') return;
  g.fillStyle = 'rgba(246, 238, 216, 0.82)';
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-out';
  const z = map.getZoom();
  const mpp = (156543.03 * Math.cos((map.getCenter().lat * Math.PI) / 180)) / Math.pow(2, z);
  const hole = (lat, lon, meters) => {
    const p = map.project([lon, lat]);
    const r = meters / mpp;
    if (p.x < -r || p.y < -r || p.x > w + r || p.y > h + r) return;
    const grd = g.createRadialGradient(p.x, p.y, r * 0.45, p.x, p.y, r);
    grd.addColorStop(0, 'rgba(0,0,0,1)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(p.x, p.y, r, 0, Math.PI * 2); g.fill();
  };
  for (const s of W.sites) if (isFound(s.id)) hole(s.lat, s.lon, 160);
  if (W.player) hole(W.player.lat, W.player.lon, 190);
  g.globalCompositeOperation = 'source-over';
}

function keepInView() {
  if (!map || !W.player) return;
  const p = map.project([W.player.lon, W.player.lat]);
  const c = map.getContainer();
  const m = 60;
  if (p.x < m || p.y < 70 || p.x > c.clientWidth - m || p.y > c.clientHeight - 170) map.easeTo({ center: [W.player.lon, W.player.lat], duration: 500 });
}

export function flyTo(p, zoom) { map?.easeTo({ center: [p.lon, p.lat], zoom: zoom ?? map.getZoom(), duration: 700 }); }
export function fitTo(points) {
  if (!map || !points.length) return;
  const b = new maplibregl.LngLatBounds();
  points.forEach((p) => b.extend([p.lon, p.lat]));
  map.fitBounds(b, { padding: { top: 90, bottom: 260, left: 40, right: 40 }, maxZoom: 17, duration: 700 });
}
