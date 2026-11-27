// audio.js — tiny synthesized sound effects with the Web Audio API.
// No audio files, no network: every sound is an oscillator shaped in code.
// Everything is guarded, so a browser without audio (or a screenshot run
// with no user gesture) simply stays silent instead of throwing.
export function createAudio() {
  return { ctx: null, enabled: true, muted: false };
}

function ensureContext(audio) {
  if (audio.ctx) return audio.ctx;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audio.ctx = new Ctor();
    return audio.ctx;
  } catch (err) {
    return null;
  }
}

// Call once from the first user gesture: browsers only allow sound after one.
export function unlockAudio(audio) {
  const ctx = ensureContext(audio);
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

function blip(audio, freqStart, freqEnd, duration, type, volume) {
  if (!audio.enabled || audio.muted) return;
  const ctx = ensureContext(audio);
  if (!ctx || ctx.state !== 'running') return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), ctx.currentTime + duration);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch (err) {
    // Sound is garnish: never let it break the game.
  }
}

function jingle(audio, notes, noteLength, type, volume) {
  if (!audio.enabled || audio.muted) return;
  const ctx = ensureContext(audio);
  if (!ctx || ctx.state !== 'running') return;
  notes.forEach((freq, i) => {
    window.setTimeout(() => blip(audio, freq, freq, noteLength, type, volume), i * noteLength * 1000);
  });
}

export function playJump(audio) {
  blip(audio, 320, 640, 0.16, 'sine', 0.12);
}

export function playFlap(audio) {
  blip(audio, 420, 760, 0.12, 'triangle', 0.1);
}

export function playCorn(audio) {
  blip(audio, 880, 1320, 0.09, 'sine', 0.12);
}

export function playFeather(audio) {
  jingle(audio, [660, 880, 1100], 0.09, 'sine', 0.1);
}

export function playHit(audio) {
  blip(audio, 220, 70, 0.28, 'sawtooth', 0.16);
}

export function playShieldBreak(audio) {
  blip(audio, 1200, 300, 0.22, 'triangle', 0.14);
}

export function playCaught(audio) {
  jingle(audio, [392, 330, 262, 196], 0.22, 'triangle', 0.14);
}

export function playEscaped(audio) {
  jingle(audio, [523, 659, 784, 1047, 1319], 0.16, 'sine', 0.13);
}

export function playClick(audio) {
  blip(audio, 700, 900, 0.06, 'sine', 0.08);
}
