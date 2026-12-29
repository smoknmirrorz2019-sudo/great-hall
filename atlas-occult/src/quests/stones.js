// The Singing Stones (Resonant). Collect five gem tones by ear, then open the vault with a phrase in the Lakeshore mode.
import { S, changed, addXP, addRep, addItem, hasItem, tierOf, unlockLayer, journal } from '../state.js';
import { W, site, atSite, isFound, distTo } from '../world.js';
import { sheet, esc, dialogue, toast } from '../ui.js';
import { hub } from '../hub.js';
import { fmtDist, rng, shuffle, dayKey } from '../geo.js';
import { gemTone, chime, thud, MODE_NAME, NOTE_NAMES } from '../audio.js';

const CANTOR = 'Cantor Lio Marsh';
const q = () => S().q.stones;
const idx = (siteId) => (W.A?.stones || []).findIndex((x) => x.site === siteId);

function phrase() {
  const len = tierOf('ear') >= 1 ? 5 : 3;
  const r = rng('vault' + (W.A?.stones?.[0]?.site || '') + len);
  return Array.from({ length: len }, () => Math.floor(r() * 5));
}
export const vaultPhrase = phrase;

function pads(kind = 'gems') {
  if (kind === 'notes') return `<div class="pads">${NOTE_NAMES.map((n, i) => `<button class="pad" data-act="note" data-arg="${i}" style="--gem:#e9dcb0" aria-label="Note ${n}"><span>${n}</span></button>`).join('')}</div>`;
  return `<div class="pads">${(W.A?.stones || []).map((g, i) => `<button class="pad" data-act="pad" data-arg="${i}" style="--gem:${g.color}" aria-label="${esc(g.gem)} pad"><span>${esc(g.gem)}</span></button>`).join('')}</div>`;
}

export function open() {
  const st = q(); const A = W.A.stones;
  const n = Object.keys(st.tones).length;
  const html = `<p class="beat">“Garnet answers low, moonstone answers late. Listen before you strike.”</p>
    ${dialogue(CANTOR, `Five stones in this district each hold one note of the ${MODE_NAME}. Strike each, name its note by ear, and the vault will listen to you.`)}
    ${A.map((g, i) => { const s = site(g.site); return `<div class="obj"><div><span class="gem-dot" style="background:${g.color}"></span><b>${esc(g.gem)}</b><br><small>${s ? (isFound(s.id) ? esc(s.name) : 'Undiscovered site') : '—'} · ${s ? fmtDist(distTo(s)) : ''}</small></div><div class="obj-r">${st.tones[g.site] ? '♪ collected' : `<button class="btn small" data-act="site" data-arg="${g.site}">Show</button>`}</div></div>`; }).join('')}
    <h3>Practise the mode</h3>${pads('notes')}
    ${n >= (tierOf('ear') >= 1 ? 5 : 3) && !st.done ? '<button class="btn" data-act="vault">Approach the vault</button>' : `<p class="hint">${st.done ? '' : `Collect ${tierOf('ear') >= 1 ? 5 : 3} tones to approach the vault (Novice needs 3; Adept ears need all 5).`}</p>`}
    ${st.done ? `<p class="reward">✦ Tuned gem earned and set in your instrument slot (${st.mode === 'harmony' ? 'harmony' : 'solo tune'}).</p>` : ''}
    <p class="hint">Co-op harmony with real players comes with multiplayer.</p>`;
  sheet('The Singing Stones', html, { site: (id) => hub.openSite(id), note: (i) => gemTone(Number(i)), vault }, { img: './img/q-stones.webp', rerender: open });
}

function strike(siteId) {
  const st = q(); const i = idx(siteId); const g = W.A.stones[i];
  const order = shuffle(rng(siteId), [0, 1, 2, 3, 4]);
  const html = `${dialogue(CANTOR, `This is the ${esc(g.gem)} stone. Strike it, then tell me which note of the mode it sings.`)}
    <button class="btn" data-act="strike">♪ Strike the stone</button>
    <p class="hint">Compare against the mode, then answer:</p>
    <div class="row wrap">${order.map((n) => `<button class="btn ghost small" data-act="ref" data-arg="${n}">hear ${NOTE_NAMES[n]}</button>`).join('')}</div>
    <div class="choices">${order.map((n) => `<button class="btn choice" data-act="ans" data-arg="${n}">It sings ${NOTE_NAMES[n]}</button>`).join('')}</div>`;
  sheet(`${g.gem} stone`, html, {
    strike: () => gemTone(g.note, { dur: 1.6 }),
    ref: (n) => gemTone(Number(n), { vol: 0.15 }),
    ans: (n) => {
      if (Number(n) === g.note) { st.tones[siteId] = Date.now(); addXP('ear', 18); addXP('gemlore', 6); addRep('resonants', 5); chime(); changed(); hub.refresh(); toast(`${g.gem} tone collected`); open(); }
      else { addXP('ear', 3); thud(); toast('Not that one. Strike it again and listen to the ending.'); }
    },
  }, { push: true, img: './img/q-stones.webp' });
}

function vault() {
  const st = q(); const A = W.A.stones; const ph = phrase();
  const rhythm = tierOf('rhythm') >= 2 || tierOf('ear') >= 2;
  let input = []; let tStart = 0; const BEAT = 600;
  const play = () => { ph.forEach((n, k) => setTimeout(() => gemTone(A[n].note, { dur: 0.7 }), k * BEAT)); };
  const view = (msg = '') => {
    const html = `${dialogue(CANTOR, `The vault door hums a ${ph.length}-note phrase. Play it back on the stones${rhythm ? ', in time with the beat' : ''}.`)}
      <div class="row"><button class="btn" data-act="hear">♪ Hear the phrase</button><button class="btn ghost" data-act="clear">Start over</button></div>
      ${pads()}
      <p class="phrase-dots">${ph.map((_, k) => `<span class="${k < input.length ? 'on' : ''}"></span>`).join('')}</p>
      <p class="hint" aria-live="polite">${esc(msg)}</p>`;
    sheet('The vault', html, {
      hear: play,
      clear: () => { input = []; view(); },
      pad: (i) => {
        const k = Number(i); gemTone(A[k].note, { dur: 0.6 });
        const now = performance.now(); if (!input.length) tStart = now;
        input.push({ k, t: now - tStart });
        const pos = input.length - 1;
        if (k !== ph[pos]) { addXP('ear', 2); thud(); input = []; return view('The door shudders shut. Listen again.'); }
        if (rhythm && pos > 0 && Math.abs(input[pos].t - pos * BEAT) > 220) { addXP('rhythm', 3); input = []; return view('Right notes, wrong time. Keep the beat.'); }
        if (input.length === ph.length) return opened();
        view();
      },
    }, { keepStack: true });
  };
  const opened = () => {
    addXP('ear', 30); addXP('rhythm', 25);
    const html = `<p class="reward">The vault swings open. Inside, on blue velvet, a gem tuned to the ${MODE_NAME}.</p>
      ${dialogue(CANTOR, 'Will you set it to sing alone, or keep it for harmony with others when they come?')}
      <div class="choices"><button class="btn choice" data-act="m" data-arg="solo">Solo tune: it sings for me</button><button class="btn choice" data-act="m" data-arg="harmony">Harmony: keep it for the choir (multiplayer later)</button></div>`;
    sheet('The vault opens', html, {
      m: (m) => {
        st.mode = m; st.done = true; addItem('tunedGem'); addRep('resonants', 25);
        unlockLayer('sound'); S().overlays.sound = true;
        journal('The tuned gem', `The Singing Stones opened for you. Your instrument slot now holds a gem tuned to the ${MODE_NAME}.`);
        changed(); hub.refresh(); chime(); open();
      },
    }, { keepStack: true });
  };
  sheet('The vault', '', {}, { push: true });
  view();
}

export default {
  id: 'stones', title: 'The Singing Stones', role: 'Resonant', img: './img/q-stones.webp',
  beat: 'Garnet answers low, moonstone answers late. Listen before you strike.',
  summary: 'Five public artworks and fountains each hold a gem’s note in a five-note mode. Name each by ear, then open the vault with a phrase played back in time.',
  skills: ['ear', 'rhythm', 'gemlore'],
  progress() { const n = Object.keys(q().tones).length; return { frac: q().done ? 1 : n / 6, text: q().done ? 'Tuned gem earned' : `${n}/5 tones` }; },
  tag(s) { const i = idx(s.id); return i >= 0 && !q().tones[s.id] ? '♪' : null; },
  actionsAt(s) { const i = idx(s.id); return i >= 0 && !q().tones[s.id] ? [{ label: `Singing Stones: strike the ${W.A.stones[i].gem} stone`, fn: () => strike(s.id) }] : []; },
  overlay({ poly, circlePolygon }) {
    return { type: 'FeatureCollection', features: (W.A?.stones || []).map((g) => { const s = site(g.site); return s ? poly(circlePolygon(s, 70), { color: g.color }) : null; }).filter(Boolean) };
  },
  open,
};
