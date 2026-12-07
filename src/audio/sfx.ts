/** The sound effects, named after what happens in the story. They play on the effects bus only. */
import { blip, hiss, kick, noise, pluck, sfxOut, tine, tok } from './engine.ts';

const SPARKLE = [84, 86, 88, 91, 93, 96, 98];
const PENTA = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96];

export const sfx = {
  /**
   * a key of the keyboard: a needle through the cloth, and a soft note that climbs the scale
   * with each letter of the word (the title theme is in C, so the notes are its pentatonic)
   */
  key(step = -1) {
    const a = sfxOut();
    if (!a) return;
    const t = a.c.currentTime;
    const p = 1 + (Math.random() - 0.5) * 0.12;
    blip(a.c, a.out, t, 1500 * p, 950 * p, 0.045, 0.05);
    hiss(a.c, a.out, t, 0.03, 5200, 4200, 0.025, 2);
    if (step >= 0) pluck(a.c, a.out, PENTA[Math.min(step, PENTA.length - 1)]!, t, 0.05, 0.3);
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
    const t = a.c.currentTime + 0.02;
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
  /** a line said in an island's ending: low for Jorren, high for Ashaël */
  voice(who: 'jorren' | 'ashael') {
    const a = sfxOut();
    if (!a) return;
    tine(a.c, a.out, who === 'jorren' ? 69 : 81, a.c.currentTime, 0.08, 1.6);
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
  /** Maki says hello */
  bark() {
    const a = sfxOut();
    if (!a) return;
    const { c, out } = a;
    for (const [dt, f0] of [
      [0, 1],
      [0.16, 1.12],
    ] as const) {
      const t = c.currentTime + dt;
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
