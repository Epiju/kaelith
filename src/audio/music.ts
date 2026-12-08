/**
 * The music: two original pieces for music box and friends, and a director that plays the right one for
 * each screen, crossfading when it changes. Each screen says what it wants with useMusic(); the music
 * starts by itself at the first tap.
 */
import { useEffect } from 'preact/hooks';
import { bass, crackle, kick, lute, musicOut, onSoundChange, onUnlock, pad, pluck, shaker, tine, tok, whistle } from './engine.ts';

export type Inst = 'tine' | 'pluck' | 'bass' | 'tok' | 'shaker' | 'kick' | 'whistle' | 'lute' | 'pad' | 'crackle';

interface Ev {
  /** in beats */
  at: number;
  inst: Inst;
  midi: number;
  vol: number;
  /** ring length in seconds */
  len: number;
}

interface Track {
  /** seconds per beat */
  beat: number;
  intro: Ev[];
  introBeats: number;
  loop: Ev[];
  loopBeats: number;
}

type Note = [number | null, number];

/* ---------- "Kawaii Wizards", the title theme: bouncy, a little goofy, 116 bpm, swung eighths ---------- */

const SWING = 0.6;
/** eighth-note index within a bar → beats */
const e2b = (e: number, swing = SWING) => Math.floor(e / 2) + (e % 2 ? swing : 0);

const MEL_A: Note[][] = [
  [[67, 1], [72, 1], [76, 1], [79, 2], [76, 1], [72, 2]],
  [[69, 1], [72, 1], [76, 1], [81, 2], [79, 1], [76, 2]],
  [[77, 2], [76, 1], [74, 1], [72, 2], [69, 2]],
  [[71, 1], [72, 1], [74, 2], [67, 2], [null, 2]],
  [[67, 1], [72, 1], [76, 1], [79, 2], [76, 1], [72, 2]],
  [[69, 1], [72, 1], [76, 1], [81, 2], [83, 1], [84, 2]],
  [[86, 2], [83, 1], [79, 1], [77, 2], [74, 2]],
  [[72, 2], [67, 1], [72, 1], [null, 1], [84, 1], [null, 2]],
];
const MEL_B: Note[][] = [
  [[81, 3], [79, 1], [77, 2], [72, 2]],
  [[71, 1], [74, 1], [79, 2], [77, 1], [76, 1], [74, 2]],
  [[76, 3], [79, 1], [83, 2], [79, 2]],
  [[81, 2], [79, 1], [76, 1], [72, 2], [69, 2]],
  [[77, 1], [76, 1], [74, 1], [77, 1], [81, 2], [86, 2]],
  [[84, 1], [83, 1], [81, 1], [79, 1], [77, 2], [74, 2]],
  [[76, 2], [79, 2], [84, 3], [null, 1]],
  [[83, 1], [81, 1], [79, 1], [77, 1], [74, 1], [71, 1], [67, 2]],
];

const CHORD: Record<string, [number, number[]]> = {
  C: [48, [60, 64, 67]],
  Am: [45, [57, 60, 64]],
  F: [41, [57, 60, 65]],
  G: [43, [55, 59, 62]],
  Dm: [50, [57, 62, 65]],
  Em: [40, [55, 59, 64]],
};
const CHORDS_A: (string | [string, string])[] = ['C', 'Am', 'F', 'G', 'C', 'Am', ['Dm', 'G'], 'C'];
const CHORDS_B: (string | [string, string])[] = ['F', 'G', 'Em', 'Am', 'Dm', 'G', 'C', 'G'];

function melody(bars: Note[][], fromBar: number): Ev[] {
  const evs: Ev[] = [];
  bars.forEach((bar, b) => {
    let e = 0;
    for (const [m, n] of bar) {
      if (m !== null) {
        const at = (fromBar + b) * 4 + e2b(e);
        evs.push({ at, inst: 'tine', midi: m, vol: 0.12, len: 1.1 });
        evs.push({ at, inst: 'pluck', midi: m, vol: 0.05, len: 0.3 });
      }
      e += n;
    }
  });
  return evs;
}

function groove(chords: (string | [string, string])[], fromBar: number): Ev[] {
  const evs: Ev[] = [];
  chords.forEach((c, b) => {
    const bar = (fromBar + b) * 4;
    const [first, second] = Array.isArray(c) ? c : [c, c];
    const [r1, tri1] = CHORD[first]!;
    const [r2, tri2] = CHORD[second]!;
    // bass: root, fifth, and a goofy octave hop
    evs.push({ at: bar, inst: 'bass', midi: r1, vol: 0.13, len: 0.42 });
    evs.push({ at: bar + 2, inst: 'bass', midi: second === first ? r1 + 7 : r2, vol: 0.12, len: 0.42 });
    evs.push({ at: bar + e2b(6), inst: 'bass', midi: r2 + 12, vol: 0.08, len: 0.2 });
    // marimba chops on the off-beats of 2 and 4
    for (const m of tri1) evs.push({ at: bar + e2b(3), inst: 'pluck', midi: m, vol: 0.035, len: 0.25 });
    for (const m of tri2) evs.push({ at: bar + e2b(7), inst: 'pluck', midi: m, vol: 0.035, len: 0.25 });
    // percussion
    evs.push({ at: bar, inst: 'kick', midi: 0, vol: 0.09, len: 0 });
    evs.push({ at: bar + 2, inst: 'kick', midi: 0, vol: 0.07, len: 0 });
    evs.push({ at: bar + 1, inst: 'tok', midi: 0, vol: 0.045, len: 0 });
    evs.push({ at: bar + 3, inst: 'tok', midi: 0, vol: 0.045, len: 0 });
    for (let e = 0; e < 8; e++) evs.push({ at: bar + e2b(e), inst: 'shaker', midi: 0, vol: e % 2 ? 0.03 : 0.016, len: 0 });
  });
  return evs;
}

const TITLE_INTRO: Ev[] = [
  ...[72, 76, 79, 83, 84, 83, 79, 76].map((m, e) => ({ at: e / 2, inst: 'tine' as const, midi: m, vol: 0.09, len: 1.6 })),
  ...[71, 74, 77, 79, 83, 79, 77, 74].map((m, e) => ({ at: 4 + e / 2, inst: 'tine' as const, midi: m, vol: 0.09, len: 1.6 })),
  { at: 0, inst: 'bass', midi: 48, vol: 0.1, len: 1.8 },
  { at: 4, inst: 'bass', midi: 43, vol: 0.1, len: 1.8 },
  { at: 7, inst: 'tok', midi: 0, vol: 0.05, len: 0 },
  { at: 7.5, inst: 'tok', midi: 0, vol: 0.05, len: 0 },
];

const byTime = (a: Ev, b: Ev) => a.at - b.at;

const TITLE: Track = {
  beat: 60 / 116,
  intro: TITLE_INTRO.sort(byTime),
  introBeats: 8,
  loop: [...melody(MEL_A, 0), ...groove(CHORDS_A, 0), ...melody(MEL_B, 8), ...groove(CHORDS_B, 8)].sort(byTime),
  loopBeats: 64,
};

/* ---------- the lullaby, in three-four, for the letters and chapter 11 ---------- */

const LULL_MELODY: Note[] = [
  [69, 2], [72, 1], [77, 2], [76, 0.5], [74, 0.5], [72, 2], [69, 1], [67, 3],
  [69, 2], [72, 1], [74, 2], [72, 0.5], [70, 0.5], [69, 1], [67, 1], [65, 1], [67, 3],
  [69, 2], [72, 1], [77, 1.5], [79, 0.5], [81, 1], [79, 1], [77, 1], [74, 1], [72, 3],
  [70, 2], [74, 1], [72, 1], [69, 1], [65, 1], [67, 2], [69, 1], [65, 3],
];
const LULL_CHORDS: [number, number, number][] = [
  [53, 57, 60], [50, 53, 57], [53, 57, 60], [48, 52, 55],
  [53, 57, 60], [46, 50, 53], [48, 53, 57], [48, 52, 55],
  [53, 57, 60], [53, 57, 60], [43, 58, 62], [48, 52, 55],
  [46, 50, 53], [53, 57, 60], [48, 52, 55], [53, 57, 60],
];

function lullaby(): Ev[] {
  const evs: Ev[] = [];
  let at = 0;
  for (const [m, b] of LULL_MELODY) {
    if (m !== null) evs.push({ at, inst: 'tine', midi: m, vol: 0.15, len: 1.8 });
    at += b;
  }
  LULL_CHORDS.forEach(([b, x, y], bar) => {
    evs.push({ at: bar * 3, inst: 'tine', midi: b, vol: 0.1, len: 2.2 });
    evs.push({ at: bar * 3 + 1, inst: 'tine', midi: x, vol: 0.06, len: 1.4 });
    evs.push({ at: bar * 3 + 2, inst: 'tine', midi: y, vol: 0.06, len: 1.4 });
  });
  return evs.sort(byTime);
}

const LULLABY: Track = { beat: 0.66, intro: [], introBeats: 0, loop: lullaby(), loopBeats: 48 };

/* ---------- "La taverne du bout du monde": the opening film and the menu ----------
 * A tavern ballad in three-four, tin whistle and lute over a harmonium, an old record crackling under it.
 * Intro (4 bars): by the fire, the music box alone. A (8 bars): the tune, while her chapters pass by.
 * B (8 bars): it lifts, and the three of them walk in. Then A and B again, for the menu.
 */
const TAV_CHORD: Record<string, [number, number[]]> = {
  D: [50, [62, 66, 69]],
  'A/C#': [49, [61, 64, 69]],
  Bm: [47, [62, 66, 71]],
  G: [43, [62, 67, 71]],
  A: [45, [61, 64, 69]],
  'D/F#': [42, [62, 66, 69]],
  Em: [40, [64, 67, 71]],
};
const TAV_INTRO = ['Bm', 'G', 'D', 'A'];
const TAV_A = ['D', 'A/C#', 'Bm', 'G', 'D', 'A', 'G', 'A'];
const TAV_B = ['G', 'D/F#', 'Em', 'Bm', 'G', 'D', 'Em', 'A'];
const TAV_MEL_A: Note[][] = [
  [[78, 1.5], [76, 0.5], [74, 1]],
  [[73, 1], [76, 1], [81, 1]],
  [[78, 2], [74, 1]],
  [[79, 1.5], [78, 0.5], [76, 1]],
  [[78, 1.5], [81, 0.5], [83, 1]],
  [[81, 2], [78, 1]],
  [[79, 1], [78, 1], [76, 1]],
  [[76, 2], [null, 1]],
];
const TAV_MEL_B: Note[][] = [
  [[83, 1.5], [81, 0.5], [79, 1]],
  [[78, 2], [74, 1]],
  [[76, 1], [79, 1], [83, 1]],
  [[81, 2], [78, 1]],
  [[79, 1], [81, 1], [83, 1]],
  [[86, 2], [85, 0.5], [83, 0.5]],
  [[81, 1], [79, 1], [76, 1]],
  [[78, 1.5], [76, 0.5], [73, 1]],
];

function tavern(): { intro: Ev[]; loop: Ev[] } {
  const bar = (chords: string[], from: number, part: 'intro' | 'a' | 'b') => {
    const evs: Ev[] = [];
    chords.forEach((name, k) => {
      const at = (from + k) * 3;
      const [root, tri] = TAV_CHORD[name]!;
      evs.push({ at, inst: 'crackle', midi: 0, vol: 0.02, len: 0 });
      evs.push({ at: at + 1.5, inst: 'crackle', midi: 0, vol: 0.016, len: 0 });
      for (const m of tri) evs.push({ at, inst: 'pad', midi: m - 12, vol: part === 'intro' ? 0.016 : 0.012, len: 3 * 0.714 });
      if (part === 'intro') {
        // the music box, alone by the fire
        [tri[0]! + 12, tri[1]! + 12, tri[2]! + 12, tri[1]! + 12].forEach((m, i) => evs.push({ at: at + i * 0.75, inst: 'tine', midi: m, vol: 0.07, len: 1.8 }));
        evs.push({ at, inst: 'bass', midi: root, vol: 0.07, len: 1.6 });
        return;
      }
      evs.push({ at, inst: 'bass', midi: root, vol: 0.1, len: 0.9 });
      evs.push({ at: at + 2, inst: 'bass', midi: root + 7, vol: 0.05, len: 0.6 });
      // the lute: root, then the chord rolled on the beats
      [tri[0]! - 12, tri[1]!, tri[2]!, tri[1]!, tri[0]!].forEach((m, i) => evs.push({ at: at + [0, 1, 1.5, 2, 2.5][i]!, inst: 'lute', midi: m, vol: i ? 0.032 : 0.045, len: 0.9 }));
      // a frame drum, felt more than heard
      evs.push({ at, inst: 'kick', midi: 0, vol: part === 'b' ? 0.06 : 0.04, len: 0 });
      if (part === 'b') {
        evs.push({ at: at + 2, inst: 'tok', midi: 0, vol: 0.025, len: 0 });
        for (let e = 0; e < 6; e++) evs.push({ at: at + e / 2, inst: 'shaker', midi: 0, vol: e % 2 ? 0.014 : 0.008, len: 0 });
      }
    });
    return evs;
  };
  const tune = (bars: Note[][], from: number, lift: boolean) => {
    const evs: Ev[] = [];
    bars.forEach((b, k) => {
      let at = (from + k) * 3;
      for (const [m, d] of b) {
        if (m !== null) {
          evs.push({ at, inst: 'whistle', midi: m, vol: lift ? 0.065 : 0.055, len: d * 0.714 * 0.92 });
          // the music box doubles the tune an octave up, quietly, when it lifts
          if (lift) evs.push({ at, inst: 'tine', midi: m + 12, vol: 0.03, len: 1.2 });
        }
        at += d;
      }
    });
    return evs;
  };
  return {
    intro: bar(TAV_INTRO, 0, 'intro').sort(byTime),
    loop: [...bar(TAV_A, 0, 'a'), ...tune(TAV_MEL_A, 0, false), ...bar(TAV_B, 8, 'b'), ...tune(TAV_MEL_B, 8, true)].sort(byTime),
  };
}

const TAVERN_PARTS = tavern();
const TAVERN: Track = { beat: 60 / 84, intro: TAVERN_PARTS.intro, introBeats: 12, loop: TAVERN_PARTS.loop, loopBeats: 48 };
/** The film is cut on the tavern ballad: its intro, then the tune (A), then the lift (B). */
export const TAVERN_BAR_S = 3 * TAVERN.beat;
export const TAVERN_INTRO_S = TAVERN.introBeats * TAVERN.beat;

/** Seconds from the start of the title theme (with its intro) to the first beat of the bouncy part. */
export const TITLE_INTRO_S = TITLE.introBeats * TITLE.beat;
export const TITLE_BAR_S = 4 * TITLE.beat;

/* ---------- playing ---------- */

const TRACKS = { title: TITLE, lullaby: LULLABY, tavern: TAVERN };
export type TrackId = keyof typeof TRACKS;

function play(c: AudioContext, out: AudioNode, ev: Ev, t: number) {
  switch (ev.inst) {
    case 'tine':
      return tine(c, out, ev.midi, t, ev.vol, ev.len);
    case 'pluck':
      return pluck(c, out, ev.midi, t, ev.vol, ev.len);
    case 'bass':
      return bass(c, out, ev.midi, t, ev.vol, ev.len);
    case 'tok':
      return tok(c, out, t, ev.vol);
    case 'shaker':
      return shaker(c, out, t, ev.vol);
    case 'kick':
      return kick(c, out, t, ev.vol);
    case 'whistle':
      return whistle(c, out, ev.midi, t, ev.vol, ev.len);
    case 'lute':
      return lute(c, out, ev.midi, t, ev.vol, ev.len);
    case 'pad':
      return pad(c, out, ev.midi, t, ev.vol, ev.len);
    case 'crackle':
      return crackle(c, out, t, ev.vol);
  }
}

/**
 * How the ballad is played right now. Each island has its own band (the same tune, other instruments),
 * which grows as the words are found; with one word left, a single instrument holds the tune alone.
 * Instruments are named as written in the score: those in `drop` sit out, those in `swap` are played by
 * another instrument, at a gain.
 */
export interface Voicing {
  drop?: Inst[];
  swap?: Partial<Record<Inst, [Inst, number]>>;
}
let voicing: Voicing = {};
/** Changes the band within the next bar's notes (they are scheduled a little ahead). Null plays the score as written. */
export function setVoicing(v: Voicing | null) {
  voicing = v ?? {};
}
function voiced(ev: Ev): Ev | null {
  if (voicing.drop?.includes(ev.inst)) return null;
  const sw = voicing.swap?.[ev.inst];
  return sw ? { ...ev, inst: sw[0], vol: ev.vol * sw[1] } : ev;
}

/** Plays a track: its intro once (if asked), then its loop forever. Notes are scheduled a little ahead.
 * `from` starts it that many seconds in (the notes before are skipped), to follow a film that jumps ahead. */
function start(c: AudioContext, out: AudioNode, tr: Track, withIntro: boolean, volume: number, from = 0) {
  const bus = c.createGain();
  bus.gain.setValueAtTime(0.0001, c.currentTime);
  bus.gain.linearRampToValueAtTime(volume, c.currentTime + 0.25);
  bus.connect(out);
  const t0 = c.currentTime + 0.12 - from;
  let inIntro = withIntro && tr.intro.length > 0;
  const loopFrom = inIntro ? tr.introBeats : 0;
  let i = 0;
  let rep = 0;
  const tick = () => {
    const horizon = c.currentTime + 0.7;
    for (;;) {
      const list = inIntro ? tr.intro : tr.loop;
      const e = list[i]!;
      const beats = inIntro ? e.at : loopFrom + rep * tr.loopBeats + e.at;
      const t = t0 + beats * tr.beat;
      if (t > horizon) return;
      if (t >= c.currentTime - 0.05) {
        // only the ballad changes its band: the other pieces are always played as written
        const v = tr === TAVERN ? voiced(e) : e;
        if (v) play(c, bus, v, t);
      }
      if (++i >= list.length) {
        i = 0;
        if (inIntro) inIntro = false;
        else rep++;
      }
    }
  };
  tick();
  const id = setInterval(tick, 120);
  return {
    t0,
    loopFrom,
    hadIntro: withIntro && tr.intro.length > 0,
    bus,
    stop() {
      clearInterval(id);
      bus.gain.cancelScheduledValues(c.currentTime);
      bus.gain.setTargetAtTime(0.0001, c.currentTime, 0.3);
      setTimeout(() => bus.disconnect(), 2500);
    },
  };
}

let want: { id: TrackId | null; volume: number; intro: boolean; restart?: boolean; from?: number } = { id: null, volume: 1, intro: false };
let current: { id: TrackId; bus: GainNode; stop: () => void; t0: number; loopFrom: number; hadIntro: boolean } | null = null;

/**
 * The chord the tavern ballad is playing right now (its notes, around middle C), or null if it is not playing:
 * the letters typed follow it, so a word typed fast becomes a little tune over the band.
 */
export function harmony(): number[] | null {
  const a = musicOut();
  if (!a || current?.id !== 'tavern' || current.bus.context !== a.c) return null;
  const beats = (a.c.currentTime - current.t0) / TAVERN.beat;
  if (beats < 0) return null;
  if (current.hadIntro && beats < TAVERN.introBeats) return TAV_CHORD[TAV_INTRO[Math.floor(beats / 3)]!]![1];
  const bar = Math.floor((((beats - current.loopFrom) % TAVERN.loopBeats) + TAVERN.loopBeats) % TAVERN.loopBeats / 3);
  return TAV_CHORD[bar < 8 ? TAV_A[bar]! : TAV_B[bar - 8]!]![1];
}

/** Seconds until the next sixteenth note of the music (0 when no music plays): stingers land on the beat. */
export function untilNextSixteenth(): number {
  const a = musicOut();
  if (!a || !current || current.bus.context !== a.c) return 0;
  const tr = TRACKS[current.id];
  const step = tr.beat / 4;
  const since = a.c.currentTime - current.t0;
  if (since < 0) return 0;
  const left = step - (since % step);
  return left < 0.02 ? 0 : left;
}

function apply() {
  const a = musicOut();
  if (!a || !want.id) {
    current?.stop();
    current = null;
    return;
  }
  // (a rebuilt audio context means the old piece is gone: start it again there)
  if (current?.id === want.id && !want.restart && current.bus.context === a.c) {
    current.bus.gain.setTargetAtTime(want.volume, a.c.currentTime, 0.4);
    return;
  }
  current?.stop();
  const tr = TRACKS[want.id];
  current = { id: want.id, ...start(a.c, a.out, tr, want.intro, want.volume, want.from) };
  want = { ...want, intro: false, restart: false, from: 0 };
}

onUnlock(apply);
onSoundChange(apply);

/**
 * Ask for a piece (or silence). The same piece keeps playing across screens, only its volume changes,
 * unless `restart` asks for it from the top (the opening is timed on it).
 */
export function music(id: TrackId | null, opts: { volume?: number; intro?: boolean; restart?: boolean; from?: number } = {}) {
  want = { id, volume: opts.volume ?? 1, intro: opts.intro ?? false, restart: opts.restart, from: opts.from };
  apply();
}

/** The music a screen wants while it is shown. */
export function useMusic(id: TrackId | null, opts: { volume?: number; intro?: boolean } = {}) {
  useEffect(() => music(id, opts), [id, opts.volume]);
}
