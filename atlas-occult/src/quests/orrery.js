// The Orrery of Echoes (finale). Bearings + tones + reagents + rites at a daily moving convergence point. Solo with two summoned allies.
import { S, changed, addXP, addRep, addItem, hasItem, unlockLayer, LAYERS, journal } from '../state.js';
import { W, site, atSite, isFound, distTo } from '../world.js';
import { sheet, esc, dialogue, toast } from '../ui.js';
import { hub } from '../hub.js';
import { bearing, fmtDist, angleDiff, dayKey } from '../geo.js';
import { stillness } from './common.js';
import { runSextant, celestialTargets } from '../sextant.js';
import { gemTone, chime, thud, NOTE_NAMES } from '../audio.js';
import { vaultPhrase } from './stones.js';

export const ALLIES = {
  ilse: { name: 'Ilse Varga', role: 'Mapwright', aid: 'Sets one orrery ring to its true bearing for you.' },
  corwin: { name: 'Corwin Ash', role: 'Scholar', aid: 'Widens the final sextant fix to 5° per body.' },
  vesna: { name: 'Vesna', role: 'Appraiser', aid: 'Points out the true echo-gem among the decoys.' },
  wren: { name: 'Wren', role: 'Wayfarer', aid: 'Shortens the closing stillness to 5 seconds.' },
};
const q = () => S().q.orrery;

export function requirements() {
  const s = S().q;
  return [
    { ok: s.meridian.done, label: 'Bearings: complete the Meridian Oath' },
    { ok: s.stones.done, label: 'Tones: open the Singing Stones vault (tuned gem)' },
    { ok: hasItem('lens') || hasItem('echoResin'), label: 'Reagents: craft a Sextant Lens or Echo Resin' },
    { ok: s.pilgrim.order.length >= 3, label: 'Rites: keep stillness at 3 Pilgrim shrines' },
  ];
}

export function open() {
  const st = q(); const reqs = requirements(); const ready = reqs.every((r) => r.ok);
  const cp = site(W.A.orrery);
  const html = `<p class="beat">“No single needle finds the center.”</p>
    ${dialogue('The Orrery', 'Every day the echoes converge somewhere new. Bring bearings, tones, reagents and rites. Bring friends; if none can come, summon two specialists.')}
    <div class="obj"><div><b>Today’s convergence point</b> (moves daily)<br><small>${cp ? (isFound(cp.id) ? esc(cp.name) : 'An undiscovered site') : '—'} · ${cp ? fmtDist(distTo(cp)) : ''}</small></div><div class="obj-r"><button class="btn small" data-act="site" data-arg="${cp?.id}">Show</button></div></div>
    <h3>What you must bring</h3>${reqs.map((r) => `<p>${r.ok ? '✓' : '○'} ${esc(r.label)}</p>`).join('')}
    <h3>Summon two allies</h3><p class="hint">Three players of different specialisations will meet here when multiplayer arrives. For now, summon two specialists.</p>
    <div class="choices">${Object.entries(ALLIES).map(([k, a]) => `<button class="btn choice ${st.allies.includes(k) ? 'on' : ''}" data-act="ally" data-arg="${k}">${st.allies.includes(k) ? '✓ ' : ''}${esc(a.name)}, ${a.role}<small>${esc(a.aid)}</small></button>`).join('')}</div>
    ${st.done ? '<p class="reward">✦ Master Sextant · Navigator of the First Season · Regional atlas</p><button class="btn" data-act="atlas">Open your regional atlas</button>' : ready ? `<p class="hint">${atSite(cp) ? 'You stand at the convergence point.' : 'Go to today’s convergence point to begin.'}</p>` : ''}`;
  sheet('The Orrery of Echoes', html, {
    site: (id) => hub.openSite(id),
    ally: (k) => { const i = st.allies.indexOf(k); if (i >= 0) st.allies.splice(i, 1); else { if (st.allies.length >= 2) st.allies.shift(); st.allies.push(k); } changed(); open(); },
    atlas: () => hub.openAtlas(),
  }, { img: './img/q-orrery.webp', rerender: open });
}

function finale() {
  const st = q();
  if (!requirements().every((r) => r.ok)) return toast('The orrery stays still: you are missing pieces.');
  if (st.allies.length < 2) return toast('Summon two allies first (Orrery quest panel).');
  const cp = site(W.A.orrery);
  const rings = (W.A.meridian || []).map((t) => site(t.site)).filter(Boolean);
  const truths = rings.map((r) => bearing(cp, r));
  const set = rings.map((_, i) => (st.allies.includes('ilse') && i === 0 ? Math.round(truths[0]) : 0));
  const stage1 = () => {
    const html = `${dialogue('The Orrery', 'Three brass rings, one for each Meridian stone. Turn each to the bearing of its stone from here.')}
      ${rings.map((r, i) => `<div class="ring-row"><b>Ring ${i + 1}</b>: ${esc(r.name)}<div class="row"><button class="btn ghost small" data-act="m" data-arg="${i}:-10">−10</button><button class="btn ghost small" data-act="m" data-arg="${i}:-1">−1</button><span class="mono big">${set[i]}°</span><button class="btn ghost small" data-act="m" data-arg="${i}:1">+1</button><button class="btn ghost small" data-act="m" data-arg="${i}:10">+10</button></div></div>`).join('')}
      <button class="btn" data-act="lock">Lock the rings</button>`;
    sheet('Orrery: bearings', html, {
      m: (a) => { const [i, d] = a.split(':').map(Number); set[i] = (set[i] + d + 360) % 360; stage1(); },
      lock: () => { const ok = set.every((v, i) => angleDiff(v, truths[i]) <= 12); if (!ok) { thud(); return toast('A ring grinds. Check the map: bearing from here to each stone, within 12°.'); } addXP('bearing', 25); chime(); stage2(); },
    }, { keepStack: true });
  };
  const stage2 = () => {
    const ph = vaultPhrase(); const A = W.A.stones; let input = [];
    const v = (msg = '') => sheet('Orrery: tones', `${dialogue('The Orrery', 'The planets hum the vault phrase you opened. Play it back.')}<button class="btn" data-act="hear">♪ Hear it</button>
      <div class="pads">${A.map((g, i) => `<button class="pad" data-act="pad" data-arg="${i}" style="--gem:${g.color}"><span>${esc(g.gem)}</span></button>`).join('')}</div><p class="hint">${esc(msg)}</p>`, {
      hear: () => ph.forEach((n, k) => setTimeout(() => gemTone(A[n].note, { dur: 0.7 }), k * (hasItem('echoResin') ? 750 : 600))),
      pad: (i) => { const k = Number(i); gemTone(A[k].note, { dur: 0.6 }); input.push(k); if (input[input.length - 1] !== ph[input.length - 1]) { input = []; thud(); return v('The echo breaks. Again.'); } if (input.length === ph.length) { addXP('ear', 20); chime(); return stage3(); } },
    }, { keepStack: true });
    v();
  };
  const stage3 = () => {
    const real = hasItem('lens') ? 'Sextant Lens' : 'Echo Resin';
    const decoys = [real, 'Clouded glass', 'Painted pebble'].sort();
    const vesna = st.allies.includes('vesna');
    sheet('Orrery: reagents', `${dialogue('The Orrery', 'Seat your crafted instrument in the central socket. Two false ones lie beside it.')}${vesna ? dialogue('Vesna', `The ${real.toLowerCase()}. The others are glass and paint, darling.`) : ''}
      <div class="choices">${decoys.map((d) => `<button class="btn choice" data-act="p" data-arg="${d}">${esc(d)}</button>`).join('')}</div>`,
    { p: (d) => { if (d !== real) { thud(); return toast('It does not fit. Think like an appraiser.'); } addXP('reagent', 20); chime(); stage4(); } }, { keepStack: true });
  };
  const stage4 = () => {
    const body = sheet('Orrery: rite', `${dialogue('The Orrery', 'Now be still while the rings turn.')}<div class="still-host"></div>`, {}, { keepStack: true });
    body._cleanup = stillness(body.querySelector('.still-host'), st.allies.includes('wren') ? 5 : 10, () => { addXP('stillness', 20); stage5(); });
  };
  const stage5 = () => {
    runSextant({ title: 'The Master fix', intro: 'Three bodies, each within tolerance. The orrery shows them true.', tier: st.allies.includes('corwin') ? 1 : 2, targets: celestialTargets(3, 'orrery' + dayKey()) }).then((r) => {
      if (r.cancelled) return open();
      if (!r.ok) { toast('The rings slip. Try the fix again from the Orrery.'); return open(); }
      st.done = true; addItem('masterSextant'); S().title = 'Navigator of the First Season';
      Object.keys(LAYERS).forEach((k) => unlockLayer(k));
      addRep('meridianLodge', 10); addRep('academy', 10); addRep('market', 10); addRep('longRoad', 10);
      journal('The Orrery of Echoes', 'Bearings, tones, reagents and rites met at one point, and the orrery turned for you. Master Sextant earned. Navigator of the First Season.');
      changed(); hub.refresh();
      sheet('The orrery turns', `<p class="reward">✦ Master Sextant earned (Master-tier fixes, +1° steadiness).<br>✦ Season title: Navigator of the First Season.<br>✦ Your regional atlas is bound.</p><button class="btn" data-act="atlas">Open the regional atlas</button>`, { atlas: () => hub.openAtlas() }, { keepStack: true });
    });
  };
  sheet('The Orrery of Echoes', `${dialogue(`${ALLIES[st.allies[0]].name} & ${ALLIES[st.allies[1]].name}`, 'We are with you. Begin with the rings.')}<button class="btn" data-act="go">Begin</button>`, { go: stage1 }, { push: true, img: './img/q-orrery.webp' });
}

export default {
  id: 'orrery', title: 'The Orrery of Echoes', role: 'Navigator-Adept', img: './img/q-orrery.webp',
  beat: 'No single needle finds the center.',
  summary: 'The finale. At a convergence point that moves every day, combine bearings, tones, reagents and rites with two summoned specialists to set the orrery turning.',
  skills: ['bearing', 'ear', 'celestial'],
  progress() { const r = requirements(); return { frac: q().done ? 1 : r.filter((x) => x.ok).length / 5, text: q().done ? 'Navigator of the First Season' : `${r.filter((x) => x.ok).length}/4 pieces` }; },
  tag(s) { return s.id === W.A?.orrery ? '✺' : null; },
  actionsAt(s) { return s.id === W.A?.orrery ? [{ label: 'The Orrery of Echoes: begin the convergence', fn: finale }] : []; },
  open,
};
