// Synthesized WebAudio sound effects: no audio files. Everything is a short
// oscillator/noise blip created on first use, so headless screenshots stay silent.
let context = null;
let muted = false;
let thrustNodes = null;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (muted) stopThrustHum();
  return muted;
}

function audioContext() {
  if (context) return context;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  context = new AudioCtx();
  return context;
}

function blip(freqStart, freqEnd, duration, type, gainValue) {
  if (muted) return;
  const ctx = audioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + duration);
  gain.gain.setValueAtTime(gainValue, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration);
}

export function playScanPing() {
  blip(880, 1320, 0.18, 'sine', 0.08);
}

export function playPickup() {
  blip(520, 940, 0.12, 'triangle', 0.09);
}

export function playDiscovery() {
  blip(523, 523, 0.12, 'sine', 0.1);
  setTimeout(() => blip(659, 659, 0.12, 'sine', 0.1), 110);
  setTimeout(() => blip(784, 1046, 0.28, 'sine', 0.11), 220);
}

export function playAlarm() {
  blip(220, 160, 0.25, 'square', 0.05);
}

export function playDock() {
  blip(392, 392, 0.14, 'sine', 0.09);
  setTimeout(() => blip(523, 523, 0.2, 'sine', 0.09), 130);
}

export function startThrustHum() {
  if (muted || thrustNodes) return;
  const ctx = audioContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.value = 55;
  gain.gain.value = 0.025;
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  thrustNodes = { osc, gain };
}

export function stopThrustHum() {
  if (!thrustNodes) return;
  try { thrustNodes.osc.stop(); } catch { /* already stopped */ }
  thrustNodes = null;
}
