// Canvas-painted surfaces for the Headquarters Offices. Nothing is downloaded.
import { PALETTE } from './content.js';
import { makeCanvas, SERIF, SANS, wrap } from './textures.js';

export const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", "Liberation Mono", monospace';
const P = PALETTE;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function fitText(ctx, text, maxW, size, weight = 600, family = SERIF) {
  ctx.font = `${weight} ${size}px ${family}`;
  const w = ctx.measureText(text).width;
  if (w > maxW) { size = Math.floor(size * maxW / w); ctx.font = `${weight} ${size}px ${family}`; }
  return size;
}

// Two-line sign: transparent background, used as emissive + opacity.
export function signCanvas(line1, line2, color, w = 1024, h = 256) {
  const c = makeCanvas(w, h), ctx = c.getContext('2d');
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const draw = (t, y, size, col, family, weight) => {
    fitText(ctx, t, w * 0.92, size, weight, family);
    ctx.shadowColor = col; ctx.shadowBlur = h * 0.08; ctx.fillStyle = col; ctx.fillText(t, w / 2, y);
    ctx.shadowBlur = 0; ctx.fillStyle = '#FFFFFF'; ctx.fillText(t, w / 2, y);
  };
  if (line2) { draw(line1, h * 0.33, Math.round(h * 0.3), color, SERIF, 600); draw(line2, h * 0.74, Math.round(h * 0.2), color, SANS, 600); }
  else draw(line1, h * 0.52, Math.round(h * 0.5), color, SERIF, 600);
  return c;
}

// ------------------------------------------------------------------ Dynasty
export function blueprintCanvas(w = 1024, h = 640) {
  const c = makeCanvas(w, h), ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#12379E'); g.addColorStop(1, '#0F2E8C');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(143,211,255,0.16)'; ctx.lineWidth = 1;
  for (let x = 0; x < w; x += w / 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 0; y < h; y += w / 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(143,211,255,0.35)'; ctx.lineWidth = 2;
  for (let x = 0; x < w; x += w / 8) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = P.white; fitText(ctx, 'THE DIGITAL DYNASTY BLUEPRINT', w * 0.6, Math.round(h * 0.07));
  ctx.fillText('THE DIGITAL DYNASTY BLUEPRINT', w * 0.05, h * 0.09);
  ctx.fillStyle = P.light; ctx.font = `500 ${Math.round(h * 0.032)}px ${SANS}`;
  ctx.fillText('EDUCATION, NOT FINANCIAL ADVICE', w * 0.05, h * 0.16);
  // hierarchy pyramid
  const levels = ['UNLEARN FIAT', 'PAY YOURSELF FIRST', 'STABLECOIN BRIDGE', 'BITCOIN VAULT', 'CYCLE ALTCOINS', 'BE THE BANK', 'YOUR KEYS', 'TOKENIZE THE BRAND'];
  const px = w * 0.06, pw = w * 0.52, py = h * 0.22, ph = h * 0.72;
  for (let i = 0; i < 8; i++) {
    const t0 = i / 8, t1 = (i + 1) / 8;
    const y1 = py + ph - ph * t0, y0 = py + ph - ph * t1;
    const inset0 = (pw / 2) * t0 * 0.8, inset1 = (pw / 2) * t1 * 0.8;
    ctx.beginPath();
    ctx.moveTo(px + inset0, y1); ctx.lineTo(px + pw - inset0, y1); ctx.lineTo(px + pw - inset1, y0 + 3); ctx.lineTo(px + inset1, y0 + 3); ctx.closePath();
    ctx.fillStyle = i % 2 ? 'rgba(31,163,91,0.55)' : 'rgba(31,163,91,0.35)'; ctx.fill();
    ctx.strokeStyle = 'rgba(244,196,48,0.8)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = P.white; ctx.textAlign = 'center';
    fitText(ctx, `${i + 1}  ${levels[i]}`, pw - inset1 * 2 - 10, Math.round(ph / 8 * 0.42), 600, SANS);
    ctx.fillText(`${i + 1}  ${levels[i]}`, px + pw / 2, (y0 + y1) / 2 + 2);
  }
  // 720 pie
  const cx = w * 0.8, cy = h * 0.47, r = h * 0.2;
  ctx.fillStyle = 'rgba(143,211,255,0.18)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  const slices = [[0.5, P.green], [0.3, P.saffron], [0.2, P.orange]];
  let a = -Math.PI / 2;
  for (const [f, col] of slices) {
    const da = f * Math.PI * 0.5; // the 25% wedge, split
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r * 1.08, a, a + da); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); a += da;
  }
  ctx.textAlign = 'center'; ctx.fillStyle = P.white;
  ctx.font = `700 ${Math.round(h * 0.06)}px ${SERIF}`; ctx.fillText('720', cx - r * 0.25, cy + r * 0.25);
  ctx.font = `600 ${Math.round(h * 0.028)}px ${SANS}`;
  ctx.fillText('25% OFF THE TOP', cx, cy + r + h * 0.06);
  ctx.fillStyle = P.light; ctx.fillText('SAVINGS 50  INSURANCE 30  INVEST 20', cx, cy + r + h * 0.11);
  ctx.fillStyle = P.saffron; ctx.fillText('LIVE INSIDE THE REST', cx, cy + r + h * 0.16);
  return c;
}

export function bookSpinesCanvas(w = 512, h = 512, rows = 5) {
  const c = makeCanvas(w, h), ctx = c.getContext('2d');
  ctx.fillStyle = '#0F2E8C'; ctx.fillRect(0, 0, w, h);
  const cols = [P.green, P.royal, P.saffron, P.white, P.light, P.orange, '#167A45', '#2A63F0'];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rh = h / rows;
  for (let r = 0; r < rows; r++) {
    let x = 4;
    while (x < w - 6) {
      const bw = 8 + rnd() * 14, bh = rh * (0.6 + rnd() * 0.3);
      ctx.fillStyle = cols[Math.floor(rnd() * cols.length)];
      ctx.fillRect(x, r * rh + rh - bh - 4, bw - 1.5, bh);
      ctx.fillStyle = 'rgba(244,196,48,0.7)'; ctx.fillRect(x + 1, r * rh + rh - bh + 6, bw - 3.5, 2);
      x += bw + (rnd() < 0.08 ? 16 : 0);
    }
    ctx.fillStyle = '#F4C430'; ctx.fillRect(0, r * rh + rh - 4, w, 4);
  }
  return c;
}

// ------------------------------------------------------------------ Terminal
export const TERMINAL_LINES = [
  '> boot smoknmirrorz.act --agency',
  'SmoknMirrorz A.C.T. Agency. Autonomous Command Terminal online.',
  '> load header universal_supercharge',
  '  north star ......... Bitcoin accumulation',
  '  custody ............ non-custodial, non-negotiable',
  '  fiat ............... a bridge, not a destination',
  '  community .......... co-owners, not followers',
  '> load agent MIRRORZ-TRADE      [IN LEGAL REVIEW, NOT LIVE]',
  '  tiers: core vault / cycling layer / rotation layer',
  '  five-point check: infrastructure, dominance, phase, exit, Bully Filter',
  '> load agent PILOWZ             [IN LEGAL REVIEW, NOT LIVE]',
  '  tone: late-night radio host meets blockchain architect',
  '> load agent MIRRORZ-BOT        [IN LEGAL REVIEW, NOT LIVE]',
  '  surveillance / cycle clock / exit protocol / yield monitor',
  '> load agent COORDINATOR        [IN LEGAL REVIEW, NOT LIVE]',
  '  morning sovereign report: stack, health, pulse, signal, clock',
  '> status',
  '  Stack confirmed. Sovereignty intact. Dynasty building.',
  '  No live trading. No funds held. No token issued.',
  ''
];
export function drawTerminal(canvas, t) {
  const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(31,79,216,0.55)'); g.addColorStop(1, 'rgba(15,46,140,0.75)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const lh = h / 15, fs = Math.round(lh * 0.62);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  // header
  ctx.fillStyle = 'rgba(143,211,255,0.22)'; ctx.fillRect(0, 0, w, lh * 1.6);
  ctx.font = `700 ${fs}px ${MONO}`; ctx.fillStyle = P.white;
  ctx.fillText('SMOKNMIRRORZ A.C.T.  AGENTIC COMMAND TERMINAL', w * 0.03, lh * 0.8);
  ctx.textAlign = 'right'; ctx.fillStyle = P.orange;
  ctx.fillText('IN LEGAL REVIEW  NOT LIVE', w * 0.97, lh * 0.8);
  ctx.textAlign = 'left';
  // typed lines, scrolling
  const cps = 38;
  const total = TERMINAL_LINES.reduce((a, l) => a + l.length + 6, 0);
  let chars = Math.floor((t * cps) % (total + 120));
  const shown = [];
  for (const l of TERMINAL_LINES) {
    if (chars <= 0) break;
    shown.push(l.slice(0, Math.min(l.length, chars)));
    chars -= l.length + 6;
  }
  const maxRows = 12;
  const start = Math.max(0, shown.length - maxRows);
  ctx.font = `500 ${fs}px ${MONO}`;
  for (let i = start; i < shown.length; i++) {
    const y = lh * (2.4 + i - start);
    const s = shown[i];
    ctx.fillStyle = s.includes('LEGAL REVIEW') ? P.saffron : s.startsWith('>') ? P.light : '#DDEFFF';
    ctx.fillText(s, w * 0.03, y);
    if (i === shown.length - 1 && Math.floor(t * 2.5) % 2 === 0) {
      const tw = ctx.measureText(s).width;
      ctx.fillStyle = P.light; ctx.fillRect(w * 0.03 + tw + 4, y - lh * 0.3, fs * 0.55, lh * 0.6);
    }
  }
  // scanlines
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
}

export function ledCanvas(w = 128, h = 256) {
  const c = makeCanvas(w, h), ctx = c.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let y = 6; y < h; y += 10) {
    ctx.fillStyle = 'rgba(143,211,255,0.10)'; ctx.fillRect(4, y - 3, w - 8, 7);
    for (let x = 10; x < w - 10; x += 12) {
      if (rnd() < 0.45) { ctx.fillStyle = rnd() < 0.15 ? P.saffron : rnd() < 0.3 ? P.green : P.light; ctx.fillRect(x, y - 1, 4, 3); }
    }
  }
  return c;
}

export function gridCanvas(w = 256) {
  const c = makeCanvas(w, w), ctx = c.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, w);
  ctx.strokeStyle = 'rgba(143,211,255,0.55)'; ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w - 2, w - 2);
  ctx.strokeStyle = 'rgba(143,211,255,0.18)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, w); ctx.moveTo(0, w / 2); ctx.lineTo(w, w / 2); ctx.stroke();
  return c;
}

// ------------------------------------------------------------------ Token Lab
export function roadmapCanvas(w = 1536, h = 768) {
  const c = makeCanvas(w, h), ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#F7F9FF'); g.addColorStop(1, '#DCEBFF');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = P.royalDeep; fitText(ctx, 'AGENT TOKEN ROADMAP ON BASE', w * 0.6, Math.round(h * 0.085));
  ctx.fillText('AGENT TOKEN ROADMAP ON BASE', w * 0.05, h * 0.11);
  // stamp
  ctx.save(); ctx.translate(w * 0.82, h * 0.13); ctx.rotate(-0.06);
  rr(ctx, -w * 0.15, -h * 0.06, w * 0.3, h * 0.12, 16); ctx.fillStyle = P.orange; ctx.fill();
  ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center';
  fitText(ctx, 'BLUEPRINT, NOT LAUNCHED', w * 0.27, Math.round(h * 0.05), 800, SANS);
  ctx.fillText('BLUEPRINT, NOT LAUNCHED', 0, 2);
  ctx.restore();
  const phases = [['0', 'GATHER THE KIT', 'Self-custody wallet on Base, a finished concept'], ['1', 'CARVE THE IDENTITY', 'Name, ticker, image, persona: permanent'], ['2', 'CHOOSE THE PATH', 'Prototype to Sentient, or existing token'], ['3', 'LAUNCH SEQUENCE', 'Agent minted as an NFT, vault created'], ['4', 'VALUE ENGINE', 'Co-ownership, governance, staking'], ['5', 'GIVE IT A BRAIN', 'AgentKit, an LLM, GOAT SDK, a TEE']];
  const y = h * 0.52;
  ctx.strokeStyle = P.light; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(w * 0.08, y); ctx.lineTo(w * 0.92, y); ctx.stroke();
  for (let i = 0; i < phases.length; i++) {
    const x = w * (0.08 + 0.84 * i / (phases.length - 1));
    ctx.fillStyle = i === 0 ? P.saffron : P.royal;
    ctx.beginPath(); ctx.arc(x, y, h * 0.055, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.font = `800 ${Math.round(h * 0.05)}px ${SANS}`;
    ctx.fillText(phases[i][0], x, y + 2);
    ctx.fillStyle = P.royalDeep; fitText(ctx, phases[i][1], w * 0.15, Math.round(h * 0.034), 800, SANS);
    ctx.fillText(phases[i][1], x, y + (i % 2 ? -h * 0.13 : h * 0.12));
    ctx.fillStyle = '#2B4FB8';
    ctx.font = `500 ${Math.round(h * 0.027)}px ${SANS}`;
    const lines = wrap(ctx, phases[i][2], w * 0.15);
    lines.forEach((l, k) => ctx.fillText(l, x, y + (i % 2 ? -h * 0.13 - h * 0.05 * (lines.length - k) : h * 0.17 + k * h * 0.04)));
  }
  ctx.fillStyle = '#0E7A40'; ctx.textAlign = 'left'; ctx.font = `600 ${Math.round(h * 0.032)}px ${SANS}`;
  ctx.fillText('Nothing here is for sale. Nothing launches before legal review.', w * 0.05, h * 0.9);
  return c;
}

// ------------------------------------------------------------------ Founder
export function skylineCanvas(w = 2048, h = 768) {
  const c = makeCanvas(w, h), ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#5DB6F5'); g.addColorStop(0.38, '#BFE3FF'); g.addColorStop(0.55, '#FFE3A1'); g.addColorStop(0.64, '#FFB45E'); g.addColorStop(0.66, '#9FD3FF'); g.addColorStop(1, '#1F4FD8');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // sun
  const sx = w * 0.66, sy = h * 0.56;
  const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, h * 0.3);
  sg.addColorStop(0, 'rgba(255,250,230,1)'); sg.addColorStop(0.12, 'rgba(255,226,143,0.95)'); sg.addColorStop(0.4, 'rgba(255,122,26,0.25)'); sg.addColorStop(1, 'rgba(255,122,26,0)');
  ctx.fillStyle = sg; ctx.fillRect(0, 0, w, h);
  // clouds
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 9; i++) { const x = (i * 263) % w, y = h * (0.12 + (i % 3) * 0.08); ctx.beginPath(); ctx.ellipse(x, y, w * 0.08, h * 0.018, 0, 0, Math.PI * 2); ctx.fill(); }
  // skyline on the horizon
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const base = h * 0.66;
  for (let layer = 0; layer < 2; layer++) {
    let x = 0;
    while (x < w) {
      const bw = 26 + rnd() * 60, bh = ((layer ? 34 : 18) + rnd() * (layer ? 90 : 50)) * h / 768;
      ctx.fillStyle = layer ? '#2A5FD8' : 'rgba(143,211,255,0.55)';
      ctx.fillRect(x, base - bh, bw, bh);
      if (layer) {
        ctx.fillStyle = 'rgba(244,196,48,0.85)';
        for (let wy = base - bh + 8; wy < base - 6; wy += 12) for (let wx = x + 5; wx < x + bw - 6; wx += 10) if (rnd() < 0.35) ctx.fillRect(wx, wy, 4, 5);
      }
      x += bw + rnd() * 18;
    }
  }
  // lake shimmer
  for (let y = base + 6; y < h; y += 6) {
    ctx.fillStyle = `rgba(255,226,143,${0.35 * (1 - (y - base) / (h - base))})`;
    const sw = 40 + (y - base) * 1.2;
    ctx.fillRect(sx - sw / 2 + Math.sin(y) * 20, y, sw, 2);
  }
  return c;
}

export function rugCanvas(w = 512, h = 320) {
  const c = makeCanvas(w, h), ctx = c.getContext('2d');
  ctx.fillStyle = P.royal; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = P.saffron; ctx.fillRect(14, 14, w - 28, 8); ctx.fillRect(14, h - 22, w - 28, 8); ctx.fillRect(14, 14, 8, h - 28); ctx.fillRect(w - 22, 14, 8, h - 28);
  ctx.strokeStyle = 'rgba(143,211,255,0.6)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(w / 2, h / 2, h * 0.28, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(244,196,48,0.85)';
  for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2; ctx.beginPath(); ctx.arc(w / 2 + Math.cos(a) * h * 0.36, h / 2 + Math.sin(a) * h * 0.36, 5, 0, Math.PI * 2); ctx.fill(); }
  return c;
}
