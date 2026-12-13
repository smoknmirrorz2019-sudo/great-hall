// Sonic signature, synthesized live with the Web Audio API. No audio files at all.
// Starts only after the visitor's first click, tap or key (browser autoplay rules).

const N = (name) => {
  const m = /^([A-G])(#?)(\d)$/.exec(name);
  const semis = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] ? 1 : 0);
  return 440 * Math.pow(2, (semis + (+m[3] + 1) * 12 - 69) / 12);
};

// Each room has its own chord and colour; the pad glides between them.
const MOODS = {
  hall:     { notes: ['D3', 'A3', 'E4', 'F#4'], cutoff: 900, trem: 0 },
  corridor: { notes: ['B2', 'F#3', 'A3', 'D4'], cutoff: 760, trem: 0 },
  dynasty:  { notes: ['G2', 'D3', 'F#3', 'B3'], cutoff: 820, trem: 0 },
  radio:    { notes: ['E2', 'B2', 'G3', 'F#4'], cutoff: 1250, trem: 0.18 },
  terminal: { notes: ['A2', 'E3', 'B3', 'E4'], cutoff: 560, trem: 0.08 },
  tokenlab: { notes: ['D3', 'A3', 'E4', 'G#4'], cutoff: 1400, trem: 0 },
  founder:  { notes: ['D3', 'F#3', 'A3', 'E4'], cutoff: 1100, trem: 0 },
  casbah:   { notes: ['D3', 'A3', 'D#4', 'F#4'], cutoff: 1000, trem: 0.06 },
  rotunda:  { notes: ['C3', 'G3', 'D4', 'A4'], cutoff: 1150, trem: 0 },
  organ:    { notes: ['F2', 'C3', 'A3', 'E4'], cutoff: 700, trem: 0.04 },
  tech:     { notes: ['A2', 'E3', 'B3', 'F#4'], cutoff: 1150, trem: 0.05 },
  hangar:   { notes: ['D2', 'A2', 'E3', 'B3'], cutoff: 640, trem: 0.02 }
};

export function createAudio() {
  let ctx = null, master = null, wet = null, dry = null, padGain = null, filter = null, lfo = null, lfoGain = null, trem = null, tremDepth = null;
  const voices = [];
  const chimes = [];
  let muted = false, started = false, room = 'hall', failed = false;
  const listeners = new Set();
  const emit = () => listeners.forEach((f) => f({ muted, started }));

  function impulse(seconds = 2.8) {
    const rate = ctx.sampleRate, len = Math.floor(rate * seconds);
    const buf = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    return buf;
  }

  function start() {
    if (started || failed) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { failed = true; return; }
    try {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
      const verb = ctx.createConvolver(); verb.buffer = impulse();
      wet = ctx.createGain(); wet.gain.value = 0.42; verb.connect(wet); wet.connect(master);
      dry = ctx.createGain(); dry.gain.value = 0.8; dry.connect(master);
      wet.input = verb;

      // pad: four voices, two detuned oscillators each, through one breathing low-pass
      filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = MOODS.hall.cutoff; filter.Q.value = 0.6;
      trem = ctx.createGain(); trem.gain.value = 1;
      padGain = ctx.createGain(); padGain.gain.value = 0.055;
      filter.connect(trem); trem.connect(padGain); padGain.connect(dry); padGain.connect(verb);
      lfo = ctx.createOscillator(); lfo.frequency.value = 0.06; lfoGain = ctx.createGain(); lfoGain.gain.value = 260;
      lfo.connect(lfoGain); lfoGain.connect(filter.frequency); lfo.start();
      const tl = ctx.createOscillator(); tl.frequency.value = 4.2; tremDepth = ctx.createGain(); tremDepth.gain.value = 0;
      tl.connect(tremDepth); tremDepth.connect(trem.gain); tl.start();
      MOODS.hall.notes.forEach((n, i) => {
        const g = ctx.createGain(); g.gain.value = i === 0 ? 0.32 : 0.22; g.connect(filter);
        const a = ctx.createOscillator(); a.type = 'sawtooth'; a.frequency.value = N(n); a.detune.value = -6;
        const b = ctx.createOscillator(); b.type = 'triangle'; b.frequency.value = N(n); b.detune.value = 7;
        const ag = ctx.createGain(); ag.gain.value = 0.35; a.connect(ag); ag.connect(g); b.connect(g);
        a.start(); b.start();
        voices.push({ a, b });
      });
      started = true;
      setRoom(room, true);
      applyMute();
      document.addEventListener('visibilitychange', () => {
        if (!ctx) return;
        if (document.hidden) ctx.suspend(); else if (!muted) ctx.resume();
      });
      emit();
    } catch (e) {
      failed = true; console.warn('Audio unavailable:', e && e.message);
    }
  }

  function applyMute() {
    if (!ctx) return;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(muted ? 0 : 0.85, now, muted ? 0.08 : 0.9);
    if (!muted && ctx.state === 'suspended') ctx.resume();
  }

  function setRoom(id, force = false) {
    if (!MOODS[id]) return;
    if (id === room && !force) return;
    room = id;
    if (!ctx) return;
    const m = MOODS[id], now = ctx.currentTime;
    m.notes.forEach((n, i) => {
      const v = voices[i]; if (!v) return;
      v.a.frequency.setTargetAtTime(N(n), now, 1.2);
      v.b.frequency.setTargetAtTime(N(n), now, 1.2);
    });
    filter.frequency.setTargetAtTime(m.cutoff, now, 1.5);
    tremDepth.gain.setTargetAtTime(m.trem, now, 1.0);
  }

  // FM bell, optionally through a 3D panner.
  function bell(freq, gain = 0.1, panner = null) {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const car = ctx.createOscillator(); car.frequency.value = freq;
    const mod = ctx.createOscillator(); mod.frequency.value = freq * 3.51;
    const mg = ctx.createGain(); mg.gain.setValueAtTime(freq * 1.6, now); mg.gain.exponentialRampToValueAtTime(1, now + 1.8);
    mod.connect(mg); mg.connect(car.frequency);
    const env = ctx.createGain(); env.gain.setValueAtTime(0.0001, now); env.gain.exponentialRampToValueAtTime(gain, now + 0.008); env.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
    car.connect(env);
    const out = panner || dry;
    env.connect(out); env.connect(wet.input);
    car.start(now); mod.start(now); car.stop(now + 2.7); mod.stop(now + 2.7);
  }

  function addChime(id, pos, freq) {
    chimes.push({ id, pos, freq, panner: null, next: 1 + Math.random() * 4 });
  }

  // Called every frame with the camera position and its forward vector.
  function tick(dt, pos, fwd) {
    if (!ctx || muted) return;
    const L = ctx.listener;
    if (L.positionX) {
      L.positionX.value = pos.x; L.positionY.value = pos.y; L.positionZ.value = pos.z;
      L.forwardX.value = fwd.x; L.forwardY.value = fwd.y; L.forwardZ.value = fwd.z;
      L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0;
    } else if (L.setPosition) {
      L.setPosition(pos.x, pos.y, pos.z); L.setOrientation(fwd.x, fwd.y, fwd.z, 0, 1, 0);
    }
    for (const c of chimes) {
      const d = Math.hypot(pos.x - c.pos[0], pos.z - c.pos[2]);
      c.next -= dt;
      if (d < 13 && c.next <= 0) {
        if (!c.panner) {
          const p = ctx.createPanner();
          p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 2.2; p.rolloffFactor = 1.4; p.maxDistance = 40;
          if (p.positionX) { p.positionX.value = c.pos[0]; p.positionY.value = c.pos[1]; p.positionZ.value = c.pos[2]; } else p.setPosition(...c.pos);
          p.connect(dry);
          c.panner = p;
        }
        bell(c.freq, 0.09, c.panner);
        if (Math.random() < 0.4) setTimeout(() => bell(c.freq * 1.5, 0.05, c.panner), 260);
        c.next = 4.5 + Math.random() * 4;
      }
    }
  }

  // Rising shimmer for the motto ignition.
  function swell(duration = 2.8) {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * (duration + 1));
    const nb = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = nb.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = nb;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.5;
    bp.frequency.setValueAtTime(260, now); bp.frequency.exponentialRampToValueAtTime(3200, now + duration);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.09, now + duration * 0.85); g.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.9);
    src.connect(bp); bp.connect(g); g.connect(dry); g.connect(wet.input);
    src.start(now); src.stop(now + duration + 1);
    ['D5', 'A5', 'F#5', 'D6'].forEach((n, i) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = N(n);
      const og = ctx.createGain(); const t0 = now + duration * 0.55 + i * 0.12;
      og.gain.setValueAtTime(0.0001, now); og.gain.setValueAtTime(0.0001, t0); og.gain.exponentialRampToValueAtTime(0.045, t0 + 0.4); og.gain.exponentialRampToValueAtTime(0.0001, t0 + 3.2);
      o.connect(og); og.connect(dry); og.connect(wet.input); o.start(now); o.stop(t0 + 3.3);
    });
    padGain.gain.setTargetAtTime(0.09, now, 0.8);
    padGain.gain.setTargetAtTime(0.055, now + duration + 0.5, 2.0);
  }

  function blip(freq = 880) { bell(freq, 0.05); }

  return {
    start,
    setRoom,
    tick,
    addChime,
    swell,
    blip,
    toggle() { if (!started) start(); muted = !muted; applyMute(); emit(); return muted; },
    isMuted: () => muted,
    // hush the hall while another page (the Jewelry Studio overlay) is open, and bring it back after
    pause(on) { if (!ctx) return; if (on) ctx.suspend(); else if (!muted && !document.hidden) ctx.resume(); },
    isStarted: () => started,
    onChange(f) { listeners.add(f); f({ muted, started }); },
    debug: () => ({ state: ctx ? ctx.state : 'none', muted, started, room, chimes: chimes.length })
  };
}
