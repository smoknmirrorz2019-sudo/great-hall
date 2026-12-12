// Canvas textures for the Casbah Plaza Mall wing, all drawn in code at load time.
export function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// cheap deterministic value noise
function hash(x, y, s = 0) { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); }
function vnoise(x, y, s, wrapX) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const w = (v) => (wrapX ? ((v % wrapX) + wrapX) % wrapX : v);
  const a = hash(w(xi), yi, s), b = hash(w(xi + 1), yi, s), c = hash(w(xi), yi + 1, s), d = hash(w(xi + 1), yi + 1, s);
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s, oct = 4, wrapX = 0) {
  let t = 0, amp = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { t += amp * vnoise(x * f, y * f, s + i, wrapX ? wrapX * f : 0); amp *= 0.5; f *= 2; }
  return t;
}

// warm sandstone ashlar blocks
export function sandstoneCanvas(w = 512, h = 512, { rows = 8, cols = 4, base = [214, 176, 122] } = {}) {
  const c = makeCanvas(w, h), g = c.getContext('2d');
  const img = g.createImageData(w, h), d = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n = fbm(x / 48, y / 48, 3, 4, w / 48) * 0.6 + hash(x, y, 9) * 0.12;
    const k = 0.82 + n * 0.32, i = (y * w + x) * 4;
    d[i] = base[0] * k; d[i + 1] = base[1] * k; d[i + 2] = base[2] * k; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  g.strokeStyle = 'rgba(120,82,44,0.45)'; g.lineWidth = Math.max(1, w / 256);
  const rh = h / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rh; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
    const off = (r % 2) * (w / cols / 2);
    for (let k = 0; k <= cols; k++) { const x = (off + k * w / cols) % w; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + rh); g.stroke(); }
  }
  return c;
}

// floor: sand tiles with a small eight-point star at every corner
export function floorCanvas(w = 512) {
  const c = sandstoneCanvas(w, w, { rows: 4, cols: 4, base: [220, 178, 120] }), g = c.getContext('2d');
  const s = w / 4;
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
    const x = i * s, y = j * s;
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(31,79,216,0.4)';
    star(g, 0, 0, s * 0.11, s * 0.05, 8); g.fill();
    g.fillStyle = 'rgba(244,196,48,0.85)'; star(g, 0, 0, s * 0.055, s * 0.025, 8); g.fill();
    g.restore();
  }
  return c;
}
function star(g, cx, cy, ro, ri, n) {
  g.beginPath();
  for (let k = 0; k < n * 2; k++) { const a = k * Math.PI / n - Math.PI / 2, r = k % 2 ? ri : ro; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
  g.closePath();
}

// mashrabiya lattice: opaque wood/stone with eight-point star and diamond holes (alpha = 0 in holes)
export function mashrabiyaCanvas(w = 256) {
  const c = makeCanvas(w, w), g = c.getContext('2d');
  g.fillStyle = '#C79A5E'; g.fillRect(0, 0, w, w);
  g.globalCompositeOperation = 'destination-out';
  const s = w / 2;
  for (let i = 0; i <= 2; i++) for (let j = 0; j <= 2; j++) {
    star(g, i * s, j * s, s * 0.36, s * 0.24, 8); g.fill();
    // little diamonds between stars
    const x = i * s + s / 2, y = j * s + s / 2;
    g.beginPath(); g.moveTo(x, y - s * 0.17); g.lineTo(x + s * 0.17, y); g.lineTo(x, y + s * 0.17); g.lineTo(x - s * 0.17, y); g.closePath(); g.fill();
  }
  // thin slits along the grid
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const x = i * s + s / 2, y = j * s;
    g.fillRect(x - s * 0.03, y + s * 0.3, s * 0.06, s * 0.4);
    g.fillRect(j * s + s * 0.3, i * s + s / 2 - s * 0.03, s * 0.4, s * 0.06);
  }
  g.globalCompositeOperation = 'source-over';
  return c;
}

// geodesic lattice for the dome: triangle grid lines (alpha only on the struts)
export function latticeCanvas(w = 256) {
  const c = makeCanvas(w, w), g = c.getContext('2d');
  g.clearRect(0, 0, w, w);
  g.strokeStyle = '#F4E2B8'; g.lineWidth = w * 0.035; g.lineCap = 'square';
  g.beginPath();
  g.moveTo(0, 0); g.lineTo(w, 0); g.moveTo(0, w); g.lineTo(w, w);
  g.moveTo(0, 0); g.lineTo(0, w); g.moveTo(w, 0); g.lineTo(w, w);
  g.moveTo(0, w); g.lineTo(w / 2, 0); g.lineTo(w, w);
  g.moveTo(w / 4, w / 2); g.lineTo(w * 3 / 4, w / 2);
  g.stroke();
  return c;
}

// glowing Earth: oceans, noise continents, city lights and a faint graticule
export function earthCanvas(w = 1024, h = 512) {
  const c = makeCanvas(w, h), g = c.getContext('2d');
  const img = g.createImageData(w, h), d = img.data;
  const sc = w / 9;
  for (let y = 0; y < h; y++) {
    const lat = (y / h - 0.5) * Math.PI, polar = Math.abs(Math.sin(lat));
    for (let x = 0; x < w; x++) {
      const n = fbm(x / sc, y / sc, 11, 5, w / sc);
      const land = n > 0.52, i = (y * w + x) * 4;
      let r, gg, b;
      if (polar > 0.975) { r = 225; gg = 236; b = 248; }
      else if (land) {
        const k = (n - 0.52) * 4, desert = fbm(x / sc * 2, y / sc * 2, 21, 3, w / sc * 2);
        r = 60 + 120 * desert + 30 * k; gg = 110 + 50 * desert - 10 * k; b = 50 + 20 * desert;
        if (hash(x >> 1, y >> 1, 5) > 0.985) { r = 255; gg = 214; b = 140; }
      } else {
        const k = Math.min(1, (0.52 - n) * 3);
        r = 10 + 20 * (1 - k); gg = 60 + 70 * (1 - k); b = 140 + 80 * (1 - k);
      }
      d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  g.strokeStyle = 'rgba(159,215,255,0.35)'; g.lineWidth = Math.max(1, w / 700);
  for (let k = 1; k < 12; k++) { const x = k * w / 12; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  for (let k = 1; k < 6; k++) { const y = k * h / 6; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  return c;
}

// striped market awning canvas
export function awningCanvas(w = 256, h = 128, colors = ['#E8562A', '#F4E2B8']) {
  const c = makeCanvas(w, h), g = c.getContext('2d');
  const n = 8;
  for (let i = 0; i < n; i++) { g.fillStyle = colors[i % colors.length]; g.fillRect(i * w / n, 0, w / n, h); }
  g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, h * 0.85, w, h * 0.15);
  return c;
}

// warm desert sky seen through the screens
export function desertSkyCanvas(w = 64, h = 256) {
  const c = makeCanvas(w, h), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#7FB2F0'); gr.addColorStop(0.55, '#F7D9A6'); gr.addColorStop(1, '#F2B36A');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  return c;
}

// engraved sign: two lines of text on transparent ground
export function signCanvas(line1, line2, w = 1024, h = 256, color = '#F4C430') {
  const c = makeCanvas(w, h), g = c.getContext('2d');
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = color; g.shadowColor = 'rgba(244,196,48,0.6)'; g.shadowBlur = h * 0.06;
  g.font = `600 ${Math.round(h * 0.36)}px Georgia, 'Times New Roman', serif`;
  g.fillText(line1, w / 2, h * (line2 ? 0.38 : 0.5), w * 0.95);
  if (line2) { g.font = `500 ${Math.round(h * 0.15)}px system-ui, sans-serif`; g.fillText(line2.split('').join('\u200a'), w / 2, h * 0.76, w * 0.95); }
  return c;
}
