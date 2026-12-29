// Web Audio gem tones. Off until a tap (browsers require a gesture).
import { S } from './state.js';

let ctx = null;
export const MODE_NAME = 'Lakeshore mode';
export const MODE = [293.66, 349.23, 392.0, 440.0, 523.25]; // D F G A C (a five-note mode)
export const NOTE_NAMES = ['D', 'F', 'G', 'A', 'C'];

function ac() {
  if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function tone(freq, { dur = 1.2, delay = 0, late = false, vol = 0.22 } = {}) {
  if (!S().settings.sound) return;
  const a = ac(); if (!a) return;
  const t0 = a.currentTime + delay + (late ? 0.12 : 0);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + (late ? 0.18 : 0.01));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  g.connect(a.destination);
  [1, 2.01, 3.98].forEach((m, i) => {
    const o = a.createOscillator();
    o.type = i === 0 ? 'sine' : 'triangle';
    o.frequency.value = freq * m;
    const og = a.createGain(); og.gain.value = [1, 0.25, 0.08][i];
    o.connect(og); og.connect(g);
    o.start(t0); o.stop(t0 + dur + 0.05);
  });
}

export function gemTone(i, opts = {}) { tone(MODE[i], { late: i === 4, ...opts }); }

export function chime() { [0, 2, 4].forEach((n, i) => gemTone(n, { delay: i * 0.12, dur: 0.9, vol: 0.12 })); }
export function thud() { tone(110, { dur: 0.35, vol: 0.15 }); }
