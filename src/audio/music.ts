/**
 * The music: two original pieces for music box and friends, and a director that plays the right one for
 * each screen, crossfading when it changes. Each screen says what it wants with useMusic(); the music
 * starts by itself at the first tap.
 */
import { useEffect } from 'preact/hooks';
import { bass, kick, musicOut, onSoundChange, onUnlock, pluck, shaker, tine, tok } from './engine.ts';

type Inst = 'tine' | 'pluck' | 'bass' | 'tok' | 'shaker' | 'kick';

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

/** Seconds from the start of the title theme (with its intro) to the first beat of the bouncy part. */
export const TITLE_INTRO_S = TITLE.introBeats * TITLE.beat;
export const TITLE_BAR_S = 4 * TITLE.beat;

/* ---------- playing ---------- */

const TRACKS = { title: TITLE, lullaby: LULLABY };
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
  }
}

/** Plays a track: its intro once (if asked), then its loop forever. Notes are scheduled a little ahead. */
function start(c: AudioContext, out: AudioNode, tr: Track, withIntro: boolean, volume: number) {
  const bus = c.createGain();
  bus.gain.setValueAtTime(0.0001, c.currentTime);
  bus.gain.linearRampToValueAtTime(volume, c.currentTime + 0.25);
  bus.connect(out);
  const t0 = c.currentTime + 0.12;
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
      if (t >= c.currentTime - 0.05) play(c, bus, e, t);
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
    bus,
    stop() {
      clearInterval(id);
      bus.gain.cancelScheduledValues(c.currentTime);
      bus.gain.setTargetAtTime(0.0001, c.currentTime, 0.3);
      setTimeout(() => bus.disconnect(), 2500);
    },
  };
}

let want: { id: TrackId | null; volume: number; intro: boolean; restart?: boolean } = { id: null, volume: 1, intro: false };
let current: { id: TrackId; bus: GainNode; stop: () => void } | null = null;

function apply() {
  const a = musicOut();
  if (!a || !want.id) {
    current?.stop();
    current = null;
    return;
  }
  if (current?.id === want.id && !want.restart) {
    current.bus.gain.setTargetAtTime(want.volume, a.c.currentTime, 0.4);
    return;
  }
  current?.stop();
  const tr = TRACKS[want.id];
  current = { id: want.id, ...start(a.c, a.out, tr, want.intro, want.volume) };
  want = { ...want, intro: false, restart: false };
}

onUnlock(apply);
onSoundChange(apply);

/**
 * Ask for a piece (or silence). The same piece keeps playing across screens, only its volume changes,
 * unless `restart` asks for it from the top (the opening is timed on it).
 */
export function music(id: TrackId | null, opts: { volume?: number; intro?: boolean; restart?: boolean } = {}) {
  want = { id, volume: opts.volume ?? 1, intro: opts.intro ?? false, restart: opts.restart };
  apply();
}

/** The music a screen wants while it is shown. */
export function useMusic(id: TrackId | null, opts: { volume?: number; intro?: boolean } = {}) {
  useEffect(() => music(id, opts), [id, opts.volume]);
}
