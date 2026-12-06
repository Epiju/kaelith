/**
 * Sound, made in the browser: no audio files. A little music box and a few effects, all synthesised.
 * On iPhone, audio can only start after a tap: every tap wakes it up if needed.
 * The toggle is kept between visits.
 */

const KEY = 'kaelith:sound';
/** overall level: phone speakers are small */
const LOUDNESS = 1.5;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
/** everything goes through a small wooden-box room before the master */
let room: AudioNode | null = null;
let on = readOn();
const listeners = new Set<(on: boolean) => void>();

function readOn() {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
}

export function soundOn() {
  return on;
}

export function onSoundChange(f: (on: boolean) => void) {
  listeners.add(f);
  return () => void listeners.delete(f);
}

export function setSound(v: boolean) {
  on = v;
  try {
    localStorage.setItem(KEY, v ? 'on' : 'off');
  } catch {
    /* private browsing: the choice lasts for this visit */
  }
  if (ctx && master) {
    master.gain.setTargetAtTime(v ? LOUDNESS : 0, ctx.currentTime, 0.04);
    // a silent page gives the phone's audio back to other apps
    if (!v) setTimeout(() => !on && ctx?.state === 'running' && void ctx.suspend(), 200);
  }
  if (v) unlock();
  listeners.forEach((f) => f(v));
}

/** Called on every tap and key press: creates or resumes the audio context inside the gesture. */
export function unlock() {
  if (!on) return;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    // iPhone: let the music play even when the ring switch is on silent, since she asked for sound
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession) nav.audioSession.type = 'playback';
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = LOUDNESS;
    master.connect(ctx.destination);
    room = makeRoom(ctx, master);
    // an empty buffer fully unlocks older iPhones
    const b = ctx.createBufferSource();
    b.buffer = ctx.createBuffer(1, 1, 22050);
    b.connect(ctx.destination);
    b.start();
  }
  if (ctx.state !== 'running') void ctx.resume();
}

export function installUnlock() {
  for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(ev, unlock, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) void ctx.suspend();
    else if (on) void ctx.resume();
  });
}

/** A short, warm reflection, like a music box in a wooden case. */
function makeRoom(c: AudioContext, out: AudioNode) {
  const input = c.createGain();
  const dry = c.createGain();
  dry.gain.value = 0.86;
  input.connect(dry).connect(out);
  const wet = c.createGain();
  wet.gain.value = 0.22;
  for (const [t, fb] of [
    [0.071, 0.32],
    [0.113, 0.26],
  ] as const) {
    const d = c.createDelay(1);
    d.delayTime.value = t;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 2600;
    const g = c.createGain();
    g.gain.value = fb;
    input.connect(d);
    d.connect(f).connect(g).connect(d);
    f.connect(wet);
  }
  wet.connect(out);
  return input;
}

function live() {
  return on && ctx && room ? { c: ctx, out: room } : null;
}

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** One tine of the music box: a bright attack and a long, soft ring. */
function tine(c: AudioContext, out: AudioNode, midi: number, t: number, vol = 0.16, len = 1.6) {
  const f = hz(midi);
  for (const [ratio, amp] of [
    [1, 1],
    [2, 0.22],
    [3.01, 0.09],
    [4.2, 0.05],
  ] as const) {
    if (f * ratio > 12000) continue;
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.value = f * ratio;
    const g = c.createGain();
    const peak = vol * amp;
    const end = t + len / Math.sqrt(ratio);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(end + 0.05);
  }
}

let noiseBuf: AudioBuffer | null = null;
function noise(c: AudioContext) {
  if (!noiseBuf || noiseBuf.sampleRate !== c.sampleRate) {
    noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = c.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = true;
  return s;
}

/** A breath of filtered noise: paper, wind, a whoosh. */
function hiss(c: AudioContext, out: AudioNode, t: number, len: number, from: number, to: number, vol: number, q = 1.2) {
  const n = noise(c);
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + len);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + len * 0.35);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  n.connect(f).connect(g).connect(out);
  n.start(t, Math.random());
  n.stop(t + len + 0.05);
}

function blip(c: AudioContext, out: AudioNode, t: number, from: number, to: number, len: number, vol: number, type: OscillatorType = 'triangle') {
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + len);
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + len + 0.02);
}

const SPARKLE = [84, 86, 88, 91, 93, 96, 98];

/** The sound effects, named after what happens in the story. */
export const sfx = {
  /** a key of the keyboard: a needle through the cloth */
  key() {
    const a = live();
    if (!a) return;
    const t = a.c.currentTime;
    const p = 1 + (Math.random() - 0.5) * 0.12;
    blip(a.c, a.out, t, 1500 * p, 950 * p, 0.045, 0.05);
    hiss(a.c, a.out, t, 0.03, 5200, 4200, 0.025, 2);
  },
  back() {
    const a = live();
    if (!a) return;
    blip(a.c, a.out, a.c.currentTime, 760, 520, 0.06, 0.05);
  },
  /** a full word that is not the right one: a soft, low "hmm" */
  wrong() {
    const a = live();
    if (!a) return;
    const t = a.c.currentTime;
    tine(a.c, a.out, 64, t, 0.09, 0.5);
    tine(a.c, a.out, 60, t + 0.16, 0.09, 0.7);
  },
  /** a word found: a little run of bells, never quite the same */
  word() {
    const a = live();
    if (!a) return;
    const t = a.c.currentTime + 0.02;
    const start = Math.floor(Math.random() * 3);
    for (let k = 0; k < 5; k++) tine(a.c, a.out, SPARKLE[start + k]! - 12, t + k * 0.075, 0.12, 1.4);
    tine(a.c, a.out, SPARKLE[start + 4]!, t + 0.42, 0.06, 1.8);
  },
  /** the hint of each island: Diddy sneezes, a pearl pops, a quill scratches */
  hint(island: string) {
    const a = live();
    if (!a) return;
    const t = a.c.currentTime;
    if (island === 'tapis') {
      hiss(a.c, a.out, t, 0.28, 700, 1500, 0.06, 3); // a-…
      hiss(a.c, a.out, t + 0.32, 0.22, 4200, 1800, 0.2, 0.8); // …tchoum
      blip(a.c, a.out, t + 0.32, 220, 90, 0.12, 0.12, 'sine');
      for (let k = 0; k < 4; k++) tine(a.c, a.out, SPARKLE[k + 2]!, t + 0.5 + k * 0.06, 0.06, 1);
    } else if (island === 'perles') {
      blip(a.c, a.out, t, 420, 1300, 0.08, 0.14, 'sine');
      tine(a.c, a.out, 88, t + 0.08, 0.08, 1);
    } else {
      for (let k = 0; k < 5; k++) hiss(a.c, a.out, t + k * 0.07 + Math.random() * 0.02, 0.06, 3800, 5200, 0.07, 4);
      tine(a.c, a.out, 81, t + 0.4, 0.07, 1.2);
    }
  },
  /** a page turns, a card opens */
  page() {
    const a = live();
    if (!a) return;
    hiss(a.c, a.out, a.c.currentTime, 0.4, 900, 3400, 0.16, 0.9);
  },
  /** the parchment unfolds: a few crinkles */
  unfold() {
    const a = live();
    if (!a) return;
    const t = a.c.currentTime;
    for (let k = 0; k < 7; k++) hiss(a.c, a.out, t + k * 0.07 + Math.random() * 0.04, 0.07, 2400 + Math.random() * 2400, 1800, 0.15, 2.5);
  },
  /** the wind of Oriandre; returns a function that lets it die down */
  wind(len = 4.5) {
    const a = live();
    if (!a) return () => {};
    const { c, out } = a;
    const t = c.currentTime;
    const n = noise(c);
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 2.2;
    f.frequency.value = 520;
    const lfo = c.createOscillator();
    lfo.frequency.value = 0.35;
    const depth = c.createGain();
    depth.gain.value = 260;
    lfo.connect(depth).connect(f.frequency);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.38, t + 1.2);
    g.gain.setTargetAtTime(0.0001, t + len - 1.4, 0.5);
    n.connect(f).connect(g).connect(out);
    n.start(t);
    lfo.start(t);
    n.stop(t + len + 1);
    lfo.stop(t + len + 1);
    return () => {
      g.gain.cancelScheduledValues(c.currentTime);
      g.gain.setTargetAtTime(0.0001, c.currentTime, 0.25);
    };
  },
  /** Diddy flies to the next island, leaving crumbs of sun */
  voyage(len: number) {
    const a = live();
    if (!a) return;
    const t = a.c.currentTime;
    hiss(a.c, a.out, t, len, 300, 1600, 0.14, 1.4);
    for (let k = 0; k < 9; k++) tine(a.c, a.out, SPARKLE[k % SPARKLE.length]!, t + 0.2 + ((k + 1) / 10) * len, 0.05, 0.9);
  },
  /** the mist lifts from an island */
  mist() {
    const a = live();
    if (!a) return;
    const t = a.c.currentTime;
    hiss(a.c, a.out, t, 2.2, 400, 2600, 0.07, 0.7);
    [65, 69, 72, 76].forEach((m, k) => tine(a.c, a.out, m + 12, t + 0.3 + k * 0.18, 0.06, 2.2));
  },
  /** the last word of an island: the end of the theme, a little faster */
  island() {
    const a = live();
    if (!a) return;
    playNotes(a.c, a.out, PHRASE_END, a.c.currentTime + 0.05, 0.3, 0.9);
  },
  /** a line said in an island's ending: low for Jorren, high for Ashaël */
  voice(who: 'jorren' | 'ashael') {
    const a = live();
    if (!a) return;
    const m = who === 'jorren' ? 69 : 81;
    tine(a.c, a.out, m, a.c.currentTime, 0.08, 1.6);
  },
  start() {
    const a = live();
    if (!a) return;
    [77, 81, 84].forEach((m, k) => tine(a.c, a.out, m, a.c.currentTime + k * 0.09, 0.08, 1.4));
  },
};

/* ---------- The music box theme ---------- */

/** One note: midi pitch (or null for a rest) and length in beats. */
type Note = [number | null, number];

// An original lullaby in F major, in three-four time.
const MELODY: Note[] = [
  [69, 2], [72, 1],
  [77, 2], [76, 0.5], [74, 0.5],
  [72, 2], [69, 1],
  [67, 3],
  [69, 2], [72, 1],
  [74, 2], [72, 0.5], [70, 0.5],
  [69, 1], [67, 1], [65, 1],
  [67, 3],
  [69, 2], [72, 1],
  [77, 1.5], [79, 0.5], [81, 1],
  [79, 1], [77, 1], [74, 1],
  [72, 3],
  [70, 2], [74, 1],
  [72, 1], [69, 1], [65, 1],
  [67, 2], [69, 1],
  [65, 3],
];

// One chord per bar: bass, then two notes on the second and third beats.
const CHORDS: [number, number, number][] = [
  [53, 57, 60], [50, 53, 57], [53, 57, 60], [48, 52, 55],
  [53, 57, 60], [46, 50, 53], [48, 53, 57], [48, 52, 55],
  [53, 57, 60], [53, 57, 60], [43, 58, 62], [48, 52, 55],
  [46, 50, 53], [53, 57, 60], [48, 52, 55], [53, 57, 60],
];

interface Ev {
  at: number; // in beats
  midi: number;
  vol: number;
  len: number;
}

function themeEvents(): Ev[] {
  const evs: Ev[] = [];
  let at = 0;
  for (const [m, b] of MELODY) {
    if (m !== null) evs.push({ at, midi: m, vol: 0.15, len: 1.8 });
    at += b;
  }
  CHORDS.forEach(([bass, x, y], bar) => {
    evs.push({ at: bar * 3, midi: bass, vol: 0.1, len: 2.2 });
    evs.push({ at: bar * 3 + 1, midi: x, vol: 0.06, len: 1.4 });
    evs.push({ at: bar * 3 + 2, midi: y, vol: 0.06, len: 1.4 });
  });
  return evs.sort((p, q) => p.at - q.at);
}

const THEME = themeEvents();
const THEME_BEATS = CHORDS.length * 3;
const PHRASE_END: Ev[] = THEME.filter((e) => e.at >= 36).map((e) => ({ ...e, at: e.at - 36 }));

function playNotes(c: AudioContext, out: AudioNode, evs: Ev[], t0: number, beat: number, gain = 1) {
  for (const e of evs) tine(c, out, e.midi, t0 + e.at * beat, e.vol * gain, e.len);
  const last = evs[evs.length - 1]!;
  [77, 81, 84, 89].forEach((m, k) => tine(c, out, m, t0 + (last.at + 1) * beat + k * 0.05, 0.05 * gain, 2));
}

/**
 * Plays the theme, once or over and over. Returns a function that fades it out.
 * Notes are scheduled a little ahead of time, so a busy page never makes it stumble.
 */
export function playTheme({ loop = false, volume = 1, beat = 0.66 } = {}) {
  const a = live();
  if (!a) return () => {};
  const { c } = a;
  const bus = c.createGain();
  bus.gain.value = volume;
  bus.connect(a.out);
  const t0 = c.currentTime + 0.15;
  let next = 0; // index into THEME, counting repeats
  const total = THEME.length;
  const tick = () => {
    const horizon = c.currentTime + 0.6;
    for (;;) {
      const rep = Math.floor(next / total);
      if (!loop && rep > 0) return;
      const e = THEME[next % total]!;
      const t = t0 + (rep * THEME_BEATS + e.at) * beat;
      if (t > horizon) return;
      if (t >= c.currentTime - 0.05) tine(c, bus, e.midi, t, e.vol, e.len);
      next++;
    }
  };
  tick();
  const id = setInterval(tick, 150);
  return () => {
    clearInterval(id);
    bus.gain.setTargetAtTime(0.0001, c.currentTime, 0.35);
    setTimeout(() => bus.disconnect(), 2500);
  };
}
