/** The sound effects, named after what happens in the story. They play on the effects bus only. */
import { bass, blip, duck, hiss, kick, noise, pluck, sfxOut, tine, tok } from './engine.ts';
import { harmony, untilNextSixteenth } from './music.ts';

const SPARKLE = [84, 86, 88, 91, 93, 96, 98];
/** D major pentatonic, the ballad's key, for when no chord is playing */
const PENTA = [74, 76, 78, 81, 83, 86, 88, 90, 93, 95, 98];

/** The notes a word climbs: the chord playing now, an octave up, then the octave above. */
function climb(): number[] {
  const ch = harmony();
  if (!ch) return PENTA;
  const tones = [...ch].sort((a, b) => a - b).map((m) => m + 12);
  return [...tones, ...tones.map((m) => m + 12), ...tones.map((m) => m + 24)];
}

/**
 * A voice: a buzz shaped by two vowel formants, its pitch gliding from f0 to f1, with a little vibrato.
 * For the tavern crowd and the heroes' babble.
 */
function vowel(c: AudioContext, out: AudioNode, t: number, len: number, f0: number, f1: number, formants: readonly [number, number], vol: number, attack = 0.03) {
  const o = c.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + len);
  const lfo = c.createOscillator();
  lfo.frequency.value = 5 + Math.random() * 1.5;
  const depth = c.createGain();
  depth.gain.value = f0 * 0.025;
  lfo.connect(depth).connect(o.frequency);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.setValueAtTime(vol, t + len * 0.55);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  formants.forEach((F, k) => {
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = F;
    bp.Q.value = 5;
    const fg = c.createGain();
    fg.gain.value = k ? 0.55 : 1;
    o.connect(bp).connect(fg).connect(g);
  });
  g.connect(out);
  o.start(t);
  lfo.start(t);
  o.stop(t + len + 0.05);
  lfo.stop(t + len + 0.05);
}

const VOWELS = {
  a: [800, 1200],
  e: [500, 1800],
  i: [320, 2400],
  o: [450, 800],
  u: [330, 900],
} as const;

/** The tavern crowd, offstage: `n` voices at once, each a little off. */
function crowd(c: AudioContext, out: AudioNode, t: number, n: number, len: number, low: number, high: number, glide: number, v: keyof typeof VOWELS, vol: number) {
  for (let k = 0; k < n; k++) {
    const f0 = low + Math.random() * (high - low);
    vowel(c, out, t + Math.random() * 0.09, len * (0.85 + Math.random() * 0.3), f0, f0 * glide, VOWELS[v], vol, 0.05);
  }
}

/** A round of applause, stitched out of short bursts of noise. */
function claps(c: AudioContext, out: AudioNode, t: number, len: number, vol: number) {
  const n = Math.round(len * 26);
  for (let k = 0; k < n; k++) {
    const at = t + Math.random() * len;
    const fade = 1 - (at - t) / len;
    hiss(c, out, at, 0.035, 1400 + Math.random() * 1400, 1100, vol * (0.4 + 0.6 * fade), 1.6);
  }
}

/**
 * The fanfare that ends an island: a run up the ballad's key (D), a big chord, and Diddy barking on the downbeat.
 * Each island's band plays it its own way.
 */
function fanfare(c: AudioContext, out: AudioNode, t: number, kind: 'box' | 'band' | 'bells' | 'harp' | 'pipes' | 'chimes') {
  const run = [69, 74, 78, 81, 86];
  const step = kind === 'harp' ? 0.07 : 0.12;
  const up = kind === 'bells' || kind === 'chimes' ? 12 : 0;
  run.forEach((m, k) => {
    const at = t + k * step;
    if (kind === 'box' || kind === 'bells' || kind === 'chimes') tine(c, out, m + up, at, 0.1, 1.2);
    else pluck(c, out, m, at, 0.1, 0.5);
    if (kind === 'band' || kind === 'pipes') tine(c, out, m + 12, at, 0.05, 0.8);
  });
  const down = t + run.length * step + 0.06;
  // the chord, held
  [62, 66, 69, 74].forEach((m) => tine(c, out, m + 12 + up, down, 0.08, 2.4));
  [62, 69].forEach((m) => pluck(c, out, m, down, 0.09, 1.2));
  bass(c, out, 38, down, 0.16, 1.4);
  kick(c, out, down, 0.16);
  if (kind === 'band' || kind === 'pipes') {
    // a drum roll into it, and the session stamping along after
    for (let k = 0; k < 6; k++) tok(c, out, down - 0.36 + k * 0.06, 0.05, 0.7 + k * 0.05);
    for (let k = 1; k < 4; k++) kick(c, out, down + k * 0.36, 0.1);
  }
  if (kind === 'harp') for (let k = 0; k < 10; k++) pluck(c, out, 74 + [0, 2, 4, 7, 9][k % 5]! + 12 * Math.floor(k / 5), down + 0.25 + k * 0.045, 0.05, 0.6);
  if (kind === 'chimes') for (let k = 0; k < 5; k++) tine(c, out, 93 + k * 2, down + 0.3 + k * 0.09, 0.04, 1.6);
  // sparkles on top
  [86, 90, 93, 98].forEach((m, k) => tine(c, out, m + up, down + 0.08 + k * 0.05, 0.05, 1.8));
  return down;
}

export const sfx = {
  /**
   * a key of the keyboard: a needle through the cloth, and a soft note that climbs the scale
   * with each letter of the word (the title theme is in C, so the notes are its pentatonic)
   */
  key(step = -1, island = '') {
    const a = sfxOut();
    if (!a) return;
    const t = a.c.currentTime;
    const p = 1 + (Math.random() - 0.5) * 0.1;
    // the needle meets each island's material: mist, wood, porcelain, paper, stone, water
    if (island === 'tapis') tok(a.c, a.out, t, 0.04, 0.82 * p);
    else if (island === 'perles') tine(a.c, a.out, 100 + Math.round(Math.random() * 2), t, 0.018, 0.12);
    else if (island === 'grimoire') hiss(a.c, a.out, t, 0.06, 3000 * p, 5500, 0.035, 1.5);
    else if (island === 'chardons') {
      tok(a.c, a.out, t, 0.035, 0.55 * p);
      hiss(a.c, a.out, t, 0.025, 2500, 1800, 0.02, 2);
    } else if (island === 'enfers') blip(a.c, a.out, t, 380 * p, 1100 * p, 0.05, 0.05, 'sine');
    else if (island === 'brume') hiss(a.c, a.out, t, 0.08, 1400 * p, 900, 0.03, 0.9);
    else {
      blip(a.c, a.out, t, 1500 * p, 950 * p, 0.045, 0.05);
      hiss(a.c, a.out, t, 0.03, 5200, 4200, 0.025, 2);
    }
    if (step >= 0) {
      const notes = climb();
      const m = notes[Math.min(step, notes.length - 1)]!;
      if (island === 'grimoire') tine(a.c, a.out, m, t, 0.05, 0.6);
      else pluck(a.c, a.out, m, t, 0.05, 0.3);
    }
  },
  /** sleigh bells and a little run: the Christmas tree on the title screen */
  jingle() {
    const a = sfxOut();
    if (!a) return;
    const t = a.c.currentTime;
    for (let k = 0; k < 6; k++) hiss(a.c, a.out, t + k * 0.09, 0.07, 7000, 9000, 0.05, 6);
    [79, 84, 88, 91, 96].forEach((m, k) => tine(a.c, a.out, m, t + 0.05 + k * 0.08, 0.06, 1.2));
  },
  /** a shooting star: a falling glissando of bells */
  shoot() {
    const a = sfxOut();
    if (!a) return;
    const t = a.c.currentTime;
    hiss(a.c, a.out, t, 0.7, 6000, 1500, 0.05, 2);
    [100, 96, 93, 91, 88, 84].forEach((m, k) => tine(a.c, a.out, m, t + k * 0.07, 0.045, 1));
  },
  back() {
    const a = sfxOut();
    if (!a) return;
    blip(a.c, a.out, a.c.currentTime, 760, 520, 0.06, 0.05);
  },
  /** a button of the interface */
  tap() {
    const a = sfxOut();
    if (!a) return;
    pluck(a.c, a.out, 79, a.c.currentTime, 0.09, 0.25);
  },
  /** a full word that is not the right one: a soft, low "hmm" */
  wrong() {
    const a = sfxOut();
    if (!a) return;
    const t = a.c.currentTime;
    tine(a.c, a.out, 64, t, 0.09, 0.5);
    tine(a.c, a.out, 60, t + 0.16, 0.09, 0.7);
  },
  /** a word found: a little run of bells, climbing higher with each word in a row */
  word(combo = 1) {
    const a = sfxOut();
    if (!a) return;
    // it lands on the next sixteenth of the band, and the band steps back to let it ring
    const t = a.c.currentTime + 0.02 + untilNextSixteenth();
    duck(0.45, 0.5);
    const start = Math.min(2, combo - 1);
    for (let k = 0; k < 5; k++) tine(a.c, a.out, SPARKLE[start + k]! - 12, t + k * 0.075, 0.12, 1.4);
    tine(a.c, a.out, SPARKLE[start + 4]!, t + 0.42, 0.06, 1.8);
    if (combo >= 2) for (let k = 0; k < combo && k < 4; k++) tine(a.c, a.out, 96 + k * 2, t + 0.55 + k * 0.06, 0.04, 0.8);
  },
  /** Diddy sneezes sparkles */
  sneeze() {
    const a = sfxOut();
    if (!a) return;
    const t = a.c.currentTime;
    hiss(a.c, a.out, t, 0.28, 700, 1500, 0.06, 3); // a-…
    hiss(a.c, a.out, t + 0.32, 0.22, 4200, 1800, 0.2, 0.8); // …tchoum
    blip(a.c, a.out, t + 0.32, 220, 90, 0.12, 0.12, 'sine');
    for (let k = 0; k < 4; k++) tine(a.c, a.out, SPARKLE[k + 2]!, t + 0.5 + k * 0.06, 0.06, 1);
  },
  /** the hint of each island: a gust, Diddy sneezes, a pearl pops, a quill scratches, a die rolls, a bubble of the hells */
  hint(island: string) {
    const a = sfxOut();
    if (!a) return;
    const t = a.c.currentTime;
    if (island === 'tapis') sfx.sneeze();
    else if (island === 'brume') {
      hiss(a.c, a.out, t, 0.7, 500, 2600, 0.12, 0.7);
      tine(a.c, a.out, 84, t + 0.45, 0.06, 1.2);
    } else if (island === 'chardons') {
      // the die clatters on the table, slower and slower, and lands
      [0, 0.09, 0.17, 0.24, 0.32, 0.43].forEach((d, k) => blip(a.c, a.out, t + d, 900 + (k % 2) * 380, 600, 0.03, 0.05, 'square'));
      tine(a.c, a.out, 88, t + 0.55, 0.08, 1.2);
    } else if (island === 'enfers') {
      blip(a.c, a.out, t, 180, 520, 0.09, 0.16, 'sine');
      blip(a.c, a.out, t + 0.13, 240, 700, 0.07, 0.12, 'sine');
      tine(a.c, a.out, 86, t + 0.3, 0.07, 1);
    } else if (island === 'perles') {
      blip(a.c, a.out, t, 420, 1300, 0.08, 0.14, 'sine');
      tine(a.c, a.out, 88, t + 0.08, 0.08, 1);
    } else {
      for (let k = 0; k < 5; k++) hiss(a.c, a.out, t + k * 0.07 + Math.random() * 0.02, 0.06, 3800, 5200, 0.07, 4);
      tine(a.c, a.out, 81, t + 0.4, 0.07, 1.2);
    }
  },
  /** a little secret of a scene is touched: each one has its own sound */
  secret(id: string) {
    const a = sfxOut();
    if (!a) return;
    const t = a.c.currentTime;
    if (id === 'diddy') sfx.bark();
    else if (id === 'die') sfx.hint('chardons');
    else if (id === 'gun') {
      // a distant cannon: a thump and a rumble
      kick(a.c, a.out, t, 0.3);
      hiss(a.c, a.out, t, 1.2, 300, 120, 0.12, 0.6);
    } else if (id === 'piper') [67, 71, 74, 72, 71, 67].forEach((m, k) => tine(a.c, a.out, m, t + k * 0.16, 0.06, 0.5));
    else if (id === 'unicorn' || id === 'lantern' || id === 'moon') sfx.wand();
    else if (id === 'books') sfx.page();
    else if (id === 'glasses' || id === 'eggs') sfx.pop(1.4);
    else if (id === 'cloud' || id === 'tub') sfx.puff();
    else if (id === 'flag') sfx.whoosh();
    else sfx.boing(0.8);
  },
  /** a page turns, a card opens */
  page() {
    const a = sfxOut();
    if (!a) return;
    hiss(a.c, a.out, a.c.currentTime, 0.4, 900, 3400, 0.16, 0.9);
  },
  /** the parchment unfolds: a few crinkles */
  unfold() {
    const a = sfxOut();
    if (!a) return;
    const t = a.c.currentTime;
    for (let k = 0; k < 7; k++) hiss(a.c, a.out, t + k * 0.07 + Math.random() * 0.04, 0.07, 2400 + Math.random() * 2400, 1800, 0.15, 2.5);
  },
  /** the wind of Oriandre; returns a function that lets it die down */
  wind(len = 4.5) {
    const a = sfxOut();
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
    const a = sfxOut();
    if (!a) return;
    const t = a.c.currentTime;
    hiss(a.c, a.out, t, len, 300, 1600, 0.14, 1.4);
    for (let k = 0; k < 9; k++) tine(a.c, a.out, SPARKLE[k % SPARKLE.length]!, t + 0.2 + ((k + 1) / 10) * len, 0.05, 0.9);
  },
  /** the mist lifts from an island */
  mist() {
    const a = sfxOut();
    if (!a) return;
    const t = a.c.currentTime;
    hiss(a.c, a.out, t, 2.2, 400, 2600, 0.07, 0.7);
    [65, 69, 72, 76].forEach((m, k) => tine(a.c, a.out, m + 12, t + 0.3 + k * 0.18, 0.06, 2.2));
  },
  /** the last word of an island: a little fanfare on the music box */
  island() {
    const a = sfxOut();
    if (!a) return;
    const t = a.c.currentTime + 0.05;
    [72, 76, 79, 84, 79, 84, 88].forEach((m, k) => tine(a.c, a.out, m, t + k * 0.11, 0.11, 1.2));
    [60, 64, 67].forEach((m) => pluck(a.c, a.out, m, t + 0.77, 0.08, 0.9));
    [84, 88, 91, 96].forEach((m, k) => tine(a.c, a.out, m, t + 0.8 + k * 0.05, 0.06, 2));
  },
  /**
   * A line said aloud, in the heroes' own babble: one little vowel for every other letter of what they say,
   * low and slow for Jorren, higher and quicker for Ashaël; a question goes up at the end.
   */
  babble(who: 'jorren' | 'ashael' | 'diddy', text: string) {
    const a = sfxOut();
    if (!a) return;
    const { c, out } = a;
    const letters = text
      .normalize('NFD')
      .toLowerCase()
      .replace(/[^a-z]/g, '');
    // Diddy yaps: higher, quicker, shorter, and only in round vowels (a wouf, more or less)
    const VOICES: Record<typeof who, [number, number, number, number]> = { jorren: [150, 0.085, 0.3, 12], ashael: [265, 0.072, 0.26, 12], diddy: [410, 0.062, 0.22, 9] };
    const [base, gap, vol, most] = VOICES[who];
    const syl = [...letters].filter((_, i) => i % 2 === 0).slice(0, most);
    const ask = text.includes('?');
    const t0 = c.currentTime + 0.02;
    syl.forEach((ch, k) => {
      const v = (who === 'diddy' ? 'oua'[ch.charCodeAt(0) % 3]! : 'aeiou'.includes(ch) ? ch : 'aeiou'[ch.charCodeAt(0) % 5]!) as keyof typeof VOWELS;
      const last = k === syl.length - 1;
      const f = base * (1 + (Math.random() - 0.5) * 0.1) * (1 + Math.sin(k * 1.7) * 0.07) * (last && ask ? 1.25 : 1);
      vowel(c, out, t0 + k * gap, gap * 0.95, f, f * (last ? (ask ? 1.3 : 0.82) : 1.03), VOWELS[v], vol, 0.008);
    });
  },
  start() {
    const a = sfxOut();
    if (!a) return;
    [77, 81, 84].forEach((m, k) => tine(a.c, a.out, m, a.c.currentTime + k * 0.09, 0.08, 1.4));
  },
  /** something pops into view */
  pop(pitch = 1) {
    const a = sfxOut();
    if (!a) return;
    const t = a.c.currentTime;
    blip(a.c, a.out, t, 320 * pitch, 980 * pitch, 0.09, 0.12, 'sine');
    tine(a.c, a.out, 88 + Math.round(Math.log2(pitch) * 12), t + 0.05, 0.05, 0.6);
  },
  /** a puff of magic dust: a character appears */
  puff(high = false) {
    const a = sfxOut();
    if (!a) return;
    const t = a.c.currentTime;
    hiss(a.c, a.out, t, 0.35, 2600, 600, 0.16, 0.8);
    blip(a.c, a.out, t, 180, 60, 0.18, 0.1, 'sine');
    const base = high ? 2 : 0;
    for (let k = 0; k < 4; k++) tine(a.c, a.out, SPARKLE[base + k]!, t + 0.12 + k * 0.05, 0.05, 0.9);
  },
  /** a goofy spring */
  boing(size = 1) {
    const a = sfxOut();
    if (!a) return;
    const { c, out } = a;
    const t = c.currentTime;
    const o = c.createOscillator();
    o.type = 'triangle';
    const len = 0.42 * size;
    const curve = new Float32Array(32);
    for (let i = 0; i < curve.length; i++) {
      const u = i / (curve.length - 1);
      curve[i] = (170 + 420 * Math.sqrt(u)) * (1 + 0.12 * Math.sin(u * 40) * (1 - u)) / Math.sqrt(size);
    }
    o.frequency.setValueCurveAtTime(curve, t, len);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + len + 0.05);
  },
  /** Diddy says hello (in `at` seconds) */
  bark(at = 0) {
    const a = sfxOut();
    if (!a) return;
    const { c, out } = a;
    for (const [dt, f0] of [
      [0, 1],
      [0.16, 1.12],
    ] as const) {
      const t = c.currentTime + at + dt;
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(330 * f0, t);
      o.frequency.exponentialRampToValueAtTime(190 * f0, t + 0.11);
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1100;
      bp.Q.value = 1.4;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
      o.connect(bp).connect(g).connect(out);
      o.start(t);
      o.stop(t + 0.15);
    }
  },
  /** a magic wand flourish */
  wand() {
    const a = sfxOut();
    if (!a) return;
    const t = a.c.currentTime;
    hiss(a.c, a.out, t, 0.3, 1200, 5200, 0.06, 2);
    [84, 88, 91, 96, 100].forEach((m, k) => tine(a.c, a.out, m, t + k * 0.045, 0.05, 0.8));
  },
  /** a star lights up; the k-th one rings higher */
  star(k = 0) {
    const a = sfxOut();
    if (!a) return;
    const t = a.c.currentTime;
    const m = [76, 79, 84][k] ?? 84;
    tine(a.c, a.out, m, t, 0.13, 1.6);
    tine(a.c, a.out, m + 12, t + 0.04, 0.05, 1.2);
    blip(a.c, a.out, t, 600, 1400, 0.06, 0.05, 'sine');
  },
  /** a star goes out (a hint was used) */
  starLost() {
    const a = sfxOut();
    if (!a) return;
    const t = a.c.currentTime;
    blip(a.c, a.out, t, 900, 300, 0.35, 0.06, 'sine');
  },
  /** a badge is embroidered */
  badge() {
    const a = sfxOut();
    if (!a) return;
    const t = a.c.currentTime + 0.03;
    [72, 79, 76, 84].forEach((m, k) => pluck(a.c, a.out, m, t + k * 0.09, 0.1, 0.5));
    [84, 88, 91].forEach((m) => tine(a.c, a.out, m, t + 0.38, 0.07, 1.8));
    tok(a.c, a.out, t + 0.38, 0.05, 1.3);
  },
  /** a screen changes: a stitch pulled through */
  whoosh() {
    const a = sfxOut();
    if (!a) return;
    hiss(a.c, a.out, a.c.currentTime, 0.32, 500, 2600, 0.16, 1);
  },
  /** a run of stitches being sewn, for the logo */
  stitches(n = 6, gap = 0.07) {
    const a = sfxOut();
    if (!a) return;
    const t = a.c.currentTime;
    for (let k = 0; k < n; k++) {
      hiss(a.c, a.out, t + k * gap, 0.035, 5000, 3500, 0.09, 3);
      blip(a.c, a.out, t + k * gap, 1900 + k * 60, 1300, 0.03, 0.05);
    }
  },
  /**
   * An island's last word: the over-the-top payoff, timed on the scene. The wind-up starts now, the gag lands
   * `beat` seconds later (when the scene's progress lets go), then the fanfare.
   */
  finale(island: string, beat = 1.2) {
    const a = sfxOut();
    if (!a) return;
    const { c, out } = a;
    const t = c.currentTime + 0.02;
    const T = t + beat;
    duck(0.35, beat + 3.2);
    let down = 0;
    if (island === 'brume') {
      // a… a… ATCHOUM: the last of the mist blown out to sea
      hiss(c, out, t + 0.3, 0.32, 700, 1400, 0.05, 3);
      hiss(c, out, t + 0.72, 0.36, 800, 1700, 0.07, 3);
      hiss(c, out, T - 0.04, 0.26, 4200, 1800, 0.24, 0.8);
      blip(c, out, T - 0.04, 230, 85, 0.14, 0.14, 'sine');
      hiss(c, out, T + 0.1, 2.2, 2600, 380, 0.08, 0.7);
      down = fanfare(c, out, T + 0.45, 'box');
    } else if (island === 'tapis') {
      // something knocks under the carpet, closer and closer, and the bump sends Diddy flying
      [0.25, 0.55, 0.78, 0.95, 1.08].forEach((d, k) => tok(c, out, t + d, 0.05 + k * 0.012, 0.45));
      blip(c, out, T, 140, 620, 0.45, 0.18, 'triangle');
      blip(c, out, T + 0.05, 420, 1700, 0.9, 0.05, 'sine');
      sfx.bark(T - c.currentTime + 0.25);
      hiss(c, out, T + 1.55, 0.25, 900, 300, 0.12, 0.8);
      kick(c, out, T + 1.6, 0.14);
      down = fanfare(c, out, T + 0.6, 'band');
    } else if (island === 'perles') {
      // every lantern catches at once (fwoosh), and the sky lanterns go up, one note each
      hiss(c, out, T - 0.05, 0.6, 500, 2800, 0.16, 0.8);
      for (let k = 0; k < 9; k++) tine(c, out, [74, 78, 81, 86, 90, 93, 98, 102, 105][k]!, T + 0.15 + k * 0.11, 0.06, 1.4);
      down = fanfare(c, out, T + 0.5, 'bells');
    } else if (island === 'grimoire') {
      // pages riffle faster and faster, then the book slams shut in a puff of letters
      for (let k = 0; k < 14; k++) hiss(c, out, t + 0.1 + k * (0.08 - k * 0.003), 0.05, 4200, 2600, 0.05 + k * 0.004, 2.5);
      kick(c, out, T, 0.3);
      blip(c, out, T, 130, 38, 0.3, 0.22, 'sine');
      hiss(c, out, T, 0.5, 1800, 300, 0.2, 0.6);
      for (let k = 0; k < 7; k++) tine(c, out, 98 - k * 2, T + 0.12 + k * 0.06, 0.05, 0.9);
      down = fanfare(c, out, T + 0.55, 'harp');
    } else if (island === 'chardons') {
      // the die rattles across the table... clack: twenty! and the bards' crowd goes wild
      for (let k = 0; k < 11; k++) tok(c, out, t + 0.1 + Math.sqrt(k / 11) * (beat - 0.15), 0.04, 0.8 + Math.random() * 0.5);
      tok(c, out, T, 0.12, 1.3);
      tine(c, out, 98, T + 0.02, 0.09, 1.2);
      crowd(c, out, T + 0.12, 7, 0.75, 190, 330, 1.3, 'e', 0.24);
      crowd(c, out, T + 0.85, 6, 0.6, 210, 340, 1.25, 'a', 0.2);
      claps(c, out, T + 0.3, 2.4, 0.08);
      down = fanfare(c, out, T + 0.4, 'pipes');
    } else {
      // the bath bubbles... bloop: the moon pops out of the water and bobs, squeaking like a bath duck
      for (let k = 0; k < 7; k++) blip(c, out, t + 0.15 + k * 0.14 + Math.random() * 0.05, 180 + Math.random() * 120, 420 + Math.random() * 260, 0.08, 0.06, 'sine');
      blip(c, out, T, 140, 980, 0.22, 0.16, 'sine');
      hiss(c, out, T + 0.05, 0.45, 3200, 700, 0.1, 0.9);
      [0.35, 0.52].forEach((d) => blip(c, out, T + d, 1100, 1500, 0.09, 0.05, 'square'));
      down = fanfare(c, out, T + 0.55, 'chimes');
    }
    // Diddy, on the downbeat, every time
    sfx.bark(down - c.currentTime);
  },
  /** the gold thread catches the light: a little glissando of bells, up and back */
  gold() {
    const a = sfxOut();
    if (!a) return;
    const t = a.c.currentTime;
    [86, 90, 93, 98, 102, 98].forEach((m, k) => tine(a.c, a.out, m, t + k * 0.05, 0.05, 1.4));
    hiss(a.c, a.out, t, 0.5, 6000, 9000, 0.03, 4);
  },
  /** The crowd offstage at a wrong last word: ohhhh. */
  groan() {
    const a = sfxOut();
    if (!a) return;
    const { c, out } = a;
    const t = c.currentTime + 0.18;
    duck(0.5, 1.2);
    crowd(c, out, t, 7, 1.15, 140, 250, 0.72, 'o', 0.13);
  },
  /** ta-da */
  tada() {
    const a = sfxOut();
    if (!a) return;
    const t = a.c.currentTime;
    kick(a.c, a.out, t, 0.12);
    [60, 64, 67, 72].forEach((m) => pluck(a.c, a.out, m, t, 0.07, 1));
    [84, 88, 91, 96, 100].forEach((m, k) => tine(a.c, a.out, m, t + 0.05 + k * 0.04, 0.05, 2));
  },
};
