// Gobble Run — every sound is synthesized with the Web Audio API.
// No audio files: a handful of oscillators, a noise buffer and a little
// scheduling make the blips, the chimes, the farmer's shout and the bassline.

export function createAudio() {
  return {
    ctx: null,
    master: null,
    muted: false,
    musicTimer: null,
    musicStep: 0,
    started: false,
  };
}

function ensureContext(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    return audio.ctx;
  }
  const Ctor = window.AudioContext ?? window.webkitAudioContext;
  if (!Ctor) return null;
  const ctx = new Ctor();
  audio.ctx = ctx;
  audio.master = ctx.createGain();
  audio.master.gain.value = audio.muted ? 0 : 0.5;
  audio.master.connect(ctx.destination);
  return ctx;
}

function tone(audio, { freq, freqEnd, type, dur, vol, when = 0 }) {
  const ctx = ensureContext(audio);
  if (!ctx || audio.muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(audio, { dur, vol, freq, when = 0 }) {
  const ctx = ensureContext(audio);
  if (!ctx || audio.muted) return;
  const t0 = ctx.currentTime + when;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(audio.master);
  source.start(t0);
}

/** Play one named game event. Safe to call before any user gesture. */
export function playSound(audio, name) {
  if (audio.muted) return;
  switch (name) {
    case 'jump':
      tone(audio, { freq: 320, freqEnd: 640, type: 'sine', dur: 0.16, vol: 0.25 });
      break;
    case 'corn':
      tone(audio, { freq: 880, type: 'sine', dur: 0.09, vol: 0.2 });
      tone(audio, { freq: 1320, type: 'sine', dur: 0.12, vol: 0.16, when: 0.05 });
      break;
    case 'feather':
      tone(audio, { freq: 660, freqEnd: 1320, type: 'triangle', dur: 0.3, vol: 0.22 });
      tone(audio, { freq: 990, freqEnd: 1980, type: 'sine', dur: 0.3, vol: 0.12, when: 0.08 });
      break;
    case 'pie':
      tone(audio, { freq: 523, type: 'triangle', dur: 0.12, vol: 0.2 });
      tone(audio, { freq: 659, type: 'triangle', dur: 0.12, vol: 0.2, when: 0.1 });
      tone(audio, { freq: 784, type: 'triangle', dur: 0.2, vol: 0.2, when: 0.2 });
      break;
    case 'hit':
      noise(audio, { dur: 0.2, vol: 0.4, freq: 500 });
      tone(audio, { freq: 160, freqEnd: 60, type: 'sawtooth', dur: 0.25, vol: 0.25 });
      break;
    case 'shout':
      tone(audio, { freq: 220, freqEnd: 140, type: 'sawtooth', dur: 0.28, vol: 0.16 });
      tone(audio, { freq: 180, freqEnd: 110, type: 'square', dur: 0.22, vol: 0.08, when: 0.05 });
      break;
    case 'search':
      // A puzzled two-tone "hmm?" while the farmer looks around.
      tone(audio, { freq: 330, type: 'sine', dur: 0.14, vol: 0.14 });
      tone(audio, { freq: 262, type: 'sine', dur: 0.22, vol: 0.14, when: 0.15 });
      break;
    case 'lunge':
      noise(audio, { dur: 0.18, vol: 0.2, freq: 1200 });
      tone(audio, { freq: 180, freqEnd: 520, type: 'sawtooth', dur: 0.18, vol: 0.12 });
      break;
    case 'sizzle':
      noise(audio, { dur: 0.5, vol: 0.14, freq: 3200 });
      break;
    case 'knifeStick':
      tone(audio, { freq: 1800, freqEnd: 300, type: 'square', dur: 0.08, vol: 0.1 });
      noise(audio, { dur: 0.08, vol: 0.15, freq: 2400 });
      break;
    case 'stage':
      tone(audio, { freq: 523, type: 'triangle', dur: 0.14, vol: 0.2 });
      tone(audio, { freq: 784, type: 'triangle', dur: 0.2, vol: 0.2, when: 0.12 });
      break;
    case 'caught':
      tone(audio, { freq: 392, freqEnd: 98, type: 'sawtooth', dur: 0.7, vol: 0.25 });
      tone(audio, { freq: 196, freqEnd: 65, type: 'square', dur: 0.7, vol: 0.12, when: 0.1 });
      break;
    case 'escaped':
      [523, 659, 784, 1047].forEach((freq, i) =>
        tone(audio, { freq, type: 'triangle', dur: 0.28, vol: 0.22, when: i * 0.13 }),
      );
      break;
    default:
      break;
  }
}

// A simple two-bar bassline in A minor, looped with a lookahead timer.
const BASSLINE = [55, 0, 55, 65.41, 55, 0, 49, 55, 55, 0, 55, 65.41, 82.41, 0, 73.42, 65.41];

export function startMusic(audio) {
  if (audio.started || audio.muted) return;
  ensureContext(audio);
  if (!audio.ctx) return;
  audio.started = true;
  audio.musicStep = 0;
  audio.musicTimer = window.setInterval(() => {
    if (audio.muted || !audio.ctx) return;
    const freq = BASSLINE[audio.musicStep % BASSLINE.length];
    audio.musicStep += 1;
    if (freq > 0) tone(audio, { freq, type: 'triangle', dur: 0.22, vol: 0.1 });
  }, 240);
}

export function stopMusic(audio) {
  if (audio.musicTimer) {
    window.clearInterval(audio.musicTimer);
    audio.musicTimer = null;
  }
  audio.started = false;
}

export function setMuted(audio, muted) {
  audio.muted = muted;
  if (audio.master) audio.master.gain.value = muted ? 0 : 0.5;
  if (muted) stopMusic(audio);
}
