// The Clockwork Lighthouse — synthesized sounds.
//
// Every sound is built from WebAudio oscillators and filtered noise; the game
// ships no audio files. The context is created lazily on the first user
// gesture (browsers block audio before that), and M toggles mute.

let ctx = null;
let master = null;
let muted = false;
let rainNodes = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startRain();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(freq, dur, type = 'sine', vol = 0.2, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  click() { tone(660, 0.06, 'square', 0.08); },
  pickup() { tone(523, 0.12, 'sine', 0.18); tone(784, 0.18, 'sine', 0.18, 0.09); },
  unlock() { tone(180, 0.15, 'triangle', 0.25, 0, 90); tone(1200, 0.08, 'square', 0.08, 0.12); },
  error() { tone(220, 0.2, 'sawtooth', 0.08, 0, 160); },
  step() { tone(140, 0.05, 'triangle', 0.05); },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'sine', 0.2, i * 0.13));
    tone(1319, 0.7, 'sine', 0.15, 0.55);
  },
  lose() { tone(392, 0.4, 'sine', 0.18, 0, 196); tone(262, 0.7, 'sine', 0.15, 0.35); },
  thunder() { tone(70, 1.2, 'sawtooth', 0.06, 0, 40); },
};

/** A quiet rain loop: looped noise through a low-pass filter. */
function startRain() {
  if (!ctx || rainNodes) return;
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  const gain = ctx.createGain();
  gain.gain.value = 0.035;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start();
  rainNodes = { src, gain };
}
