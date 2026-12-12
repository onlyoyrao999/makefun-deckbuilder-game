// Synthesised WebAudio sound effects — no audio files, no network.
let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.16, slideTo = null, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noise(dur, gain = 0.12, freq = 900, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const len = Math.max(1, Math.floor(a.sampleRate * dur));
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(); src.buffer = buf;
  const filter = a.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const g = a.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(a.destination);
  src.start(t);
}

export const sfx = {
  click: () => tone(660, 0.07, 'triangle', 0.08),
  draw: () => noise(0.12, 0.05, 2400),
  playCard: () => { noise(0.16, 0.09, 1600); tone(440, 0.12, 'triangle', 0.07, 660); },
  hit: () => { noise(0.18, 0.2, 500); tone(160, 0.2, 'sawtooth', 0.12, 60); },
  bigHit: () => { noise(0.3, 0.26, 380); tone(110, 0.34, 'sawtooth', 0.16, 45); },
  block: () => { tone(320, 0.14, 'square', 0.06, 240); noise(0.08, 0.06, 3000); },
  burn: () => noise(0.35, 0.1, 700),
  heal: () => { tone(523, 0.18, 'sine', 0.1); tone(784, 0.24, 'sine', 0.1, null, 0.1); },
  gold: () => { tone(1320, 0.09, 'triangle', 0.09); tone(1760, 0.14, 'triangle', 0.09, null, 0.07); },
  power: () => { tone(392, 0.3, 'sine', 0.12, 784); noise(0.3, 0.05, 1200); },
  hurt: () => tone(220, 0.22, 'sawtooth', 0.13, 110),
  die: () => { tone(300, 0.5, 'sawtooth', 0.12, 50); noise(0.4, 0.12, 400); },
  victory: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, 'triangle', 0.13, null, i * 0.13)),
  defeat: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.12, null, i * 0.17)),
  turn: () => tone(880, 0.1, 'triangle', 0.07),
};

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }
