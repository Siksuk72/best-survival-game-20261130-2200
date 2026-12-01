// Procedural sound: every effect is a small WebAudio synth — no audio files, no
// network. The context starts on the first key or click, so headless screenshot
// runs stay silent and never throw.

let ctx = null;
let muted = false;
let unlocked = false;

function audio() {
  // No sound until a real gesture unlocks it: headless screenshot runs stay silent
  // (and never spam autoplay warnings), and real players hear effects after their
  // first key or click.
  if (muted || !unlocked) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** Call from the first user gesture so later sounds are allowed to play. */
export function unlockAudio() {
  unlocked = true;
  audio();
}

export function muteAudio() {
  muted = true;
}

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null) {
  const ac = audio();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch {
    // Sound is garnish: never let it break the game.
  }
}

function noise(dur, gain = 0.06, freq = 1200) {
  const ac = audio();
  if (!ac) return;
  try {
    const len = Math.floor(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const g = ac.createGain();
    g.gain.value = gain;
    src.connect(filter);
    filter.connect(g);
    g.connect(ac.destination);
    src.start();
  } catch {
    // Sound is garnish: never let it break the game.
  }
}

export const sfx = {
  gather() { tone(520, 0.08, 'triangle', 0.06); },
  chop() { noise(0.09, 0.09, 700); tone(180, 0.08, 'square', 0.04, 90); },
  cook() { noise(0.35, 0.05, 2400); tone(320, 0.2, 'sine', 0.03, 480); },
  build() { tone(240, 0.12, 'square', 0.05); tone(360, 0.14, 'square', 0.05); },
  swing() { noise(0.12, 0.05, 900); },
  hit() { tone(140, 0.12, 'sawtooth', 0.07, 70); },
  bite() { tone(90, 0.25, 'sawtooth', 0.1, 55); noise(0.15, 0.07, 300); },
  growl() { tone(65, 0.5, 'sawtooth', 0.05, 48); },
  feat() { tone(660, 0.12, 'sine', 0.07); setTimeout(() => tone(880, 0.18, 'sine', 0.07), 110); },
  dawn() { tone(392, 0.25, 'sine', 0.06); setTimeout(() => tone(523, 0.3, 'sine', 0.06), 180); },
  dusk() { tone(220, 0.3, 'sine', 0.06, 160); },
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'sine', 0.07), i * 160)); },
  lose() { [330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'sine', 0.07), i * 220)); },
};
