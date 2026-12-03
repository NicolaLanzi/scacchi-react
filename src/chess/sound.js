/* Suoni sintetizzati con WebAudio: nessun asset audio necessario. */

let ctx = null;
let master = null;

function ensureContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!ctx) {
    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.value = 0.2;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function unlockAudio() {
  ensureContext();
}

function tone({ freq, to, duration = 0.12, type = 'sine', delay = 0, volume = 1 }) {
  const audio = ensureContext();
  if (!audio || !master) return;
  const start = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), start + duration);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(master);
  osc.start(start);
  osc.stop(start + duration + 0.03);
}

function thump({ delay = 0, volume = 1, freq = 110, duration = 0.16 }) {
  tone({ freq, to: freq * 0.55, duration, type: 'sine', delay, volume });
  tone({ freq: freq * 2.4, to: freq * 1.2, duration: 0.05, type: 'triangle', delay, volume: volume * 0.25 });
}

export function playSound(kind, enabled = true) {
  if (!enabled) return;
  const audio = ensureContext();
  if (!audio) return;

  switch (kind) {
    case 'move':
      tone({ freq: 340, to: 220, duration: 0.07, type: 'triangle', volume: 0.5 });
      thump({ freq: 150, duration: 0.1, volume: 0.35 });
      break;
    case 'capture':
      thump({ freq: 95, duration: 0.18, volume: 0.6 });
      tone({ freq: 520, to: 240, duration: 0.06, type: 'square', volume: 0.12 });
      break;
    case 'castle':
      tone({ freq: 300, to: 260, duration: 0.06, type: 'triangle', volume: 0.4 });
      tone({ freq: 300, to: 260, duration: 0.06, type: 'triangle', volume: 0.4, delay: 0.09 });
      break;
    case 'promote':
      [523, 659, 784].forEach((freq, i) =>
        tone({ freq, duration: 0.16, type: 'triangle', volume: 0.4, delay: i * 0.07 }),
      );
      break;
    case 'check':
      tone({ freq: 740, duration: 0.1, type: 'square', volume: 0.16 });
      tone({ freq: 988, duration: 0.16, type: 'square', volume: 0.14, delay: 0.1 });
      break;
    case 'end':
      [392, 494, 587, 784].forEach((freq, i) =>
        tone({ freq, duration: 0.32, type: 'triangle', volume: 0.35, delay: i * 0.12 }),
      );
      break;
    case 'draw':
      [440, 415, 392].forEach((freq, i) =>
        tone({ freq, duration: 0.3, type: 'sine', volume: 0.3, delay: i * 0.13 }),
      );
      break;
    case 'illegal':
      tone({ freq: 160, to: 110, duration: 0.12, type: 'sawtooth', volume: 0.18 });
      break;
    case 'click':
      tone({ freq: 520, to: 480, duration: 0.04, type: 'triangle', volume: 0.2 });
      break;
    default:
      break;
  }
}
