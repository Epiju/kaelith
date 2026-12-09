/**
 * The heroes' voices: a make-believe French, sung rather than spoken, that never says a real word. A hero says the gist
 * of a line (a phrase of a dozen syllables at most), never the whole page: the text is there to be read.
 * Every syllable of the line becomes a little round note (an ocarina for Jorren, a flute for Ashaël, a "bip" for
 * Diddy), with a soft click or hush for its consonant. The notes follow French: even syllables, the last one of a
 * phrase held, a voice that climbs through a phrase, rises at a comma or a question and settles at a full stop.
 * Every note is taken from a major pentatonic scale, so whatever the words, it always sounds cheerful.
 * One hero speaks at a time; their mouth opens and closes with the notes, and the music steps back while they talk.
 */
import { hush, speak, type Who } from '../art/dolls/index.ts';
import { duck, voiceOut } from './engine.ts';

export type Speaker = 'jorren' | 'ashael' | 'diddy';
const DOLL: Record<Speaker, Who> = { jorren: 'jor', ashael: 'ash', diddy: 'did' };

// ---------- French syllables ----------
// French spellings of vowels, longest first
const GRAPHEMES: [RegExp, string][] = [
  [/^(eau)/, 'o'],
  [/^(au)/, 'o'],
  [/^(oy)/, 'a'],
  [/^(ou|où|oû)/, 'ou'],
  [/^(oi)/, 'a'],
  [/^(ain|ein)(?![aeiouyéèêàâîôû])/, 'in'],
  [/^(ai|ei)/, 'è'],
  [/^(œu|eu)/, 'eu'],
  [/^(an|am|en|em)(?![aeiouyéèêàâîôûnm])/, 'an'],
  [/^(on|om)(?![aeiouyéèêàâîôûnm])/, 'on'],
  [/^(in|im|un|yn)(?![aeiouyéèêàâîôûnm])/, 'in'],
  [/^[aàâ]/, 'a'],
  [/^[é]/, 'é'],
  [/^[èêë]/, 'è'],
  [/^[iîïy]/, 'i'],
  [/^[oô]/, 'o'],
  [/^[uùû]/, 'u'],
  [/^e/, 'eu'],
];
const PLOSIVE = /[ptkbdgcq]/;
const FRICATIVE = /[sfzvjxç]|ch/;

export interface Syl {
  /** the vowel said */
  v: string;
  onset: 'plosive' | 'fricative' | 'soft' | 'none';
  /** the last syllable of a word (French leans on it) */
  wordEnd: boolean;
  /** the punctuation that ends a phrase after it, if any */
  stop?: ',' | '.' | '?' | '!' | '…';
}

/** Splits a French line into spoken syllables (good enough for a song: vowel groups, silent final e, nasals). */
export function syllables(text: string): Syl[] {
  const out: Syl[] = [];
  const re = /([\p{L}’']+)|([,;:]+)|([.!?…]+)/gu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m[2] || m[3]) {
      const last = out[out.length - 1];
      if (last) last.stop = m[2] ? ',' : m[3]!.includes('?') ? '?' : m[3]!.includes('!') ? '!' : m[3]!.includes('…') || m[3]!.length > 1 ? '…' : '.';
      continue;
    }
    let w = m[1]!.toLowerCase().replace(/’|'/g, ' ');
    // little words said their own way
    if (w === 'et') w = 'é ';
    else if (/^[ldmtsc]es$|^est$/.test(w)) w = `${w[0]}è `;
    // a silent e at the end ("ensemble" drops its e, "aussi" keeps its i)
    if (w.length > 3) w = w.replace(/(e|es|ent)$/, (x) => ' '.repeat(x.length));
    // the u of qu and gu is not said
    w = w.replace(/([qg])u(?=[eiéèêy])/g, '$1 ');
    let i = 0;
    let onset = '';
    const first = out.length;
    while (i < w.length) {
      const rest = w.slice(i);
      const g = GRAPHEMES.find(([r]) => r.test(rest));
      if (!g) {
        onset += w[i];
        i++;
        continue;
      }
      const on = onset.trim();
      out.push({ v: g[1], onset: !on ? 'none' : FRICATIVE.test(on) ? 'fricative' : PLOSIVE.test(on) ? 'plosive' : 'soft', wordEnd: false });
      onset = '';
      i += rest.match(g[0])![0].length;
    }
    if (out.length > first) out[out.length - 1]!.wordEnd = true;
  }
  return out;
}

// ---------- the song of a line ----------
interface VoiceSpec {
  /** the note the voice comes home to, Hz */
  home: number;
  /** seconds per syllable */
  beat: number;
  vol: number;
  wave: OscillatorType;
  /** how bright the vowels are */
  bright: number;
  /** how many scale steps above home the voice may climb */
  range: number;
  /** a little upward "bip" on each note (Diddy) */
  chirp: number;
  /** a soft octave above, for a flute's air */
  air: number;
}
// G major pentatonic everywhere: Jorren from G3, Ashaël from D4, Diddy from D5
const G3 = 196;
const VOICE: Record<Speaker, VoiceSpec> = {
  jorren: { home: G3, beat: 0.1, vol: 0.2, wave: 'triangle', bright: 0.8, range: 4, chirp: 0, air: 0.08 },
  ashael: { home: G3 * 2 ** (7 / 12), beat: 0.09, vol: 0.17, wave: 'triangle', bright: 1.1, range: 5, chirp: 0, air: 0.2 },
  diddy: { home: G3 * 2 ** (19 / 12), beat: 0.07, vol: 0.12, wave: 'sine', bright: 1.3, range: 3, chirp: 0.16, air: 0 },
};
/** steps of the major pentatonic scale, in semitones */
const PENTA = [0, 2, 4, 7, 9];
const onScale = (home: number, home0: number, deg: number) => {
  // degrees count from the voice's home note, which is itself on the G scale
  const base = Math.round(12 * Math.log2(home / home0));
  const idx = PENTA.indexOf(((base % 12) + 12) % 12);
  const d = idx + deg;
  const oct = Math.floor(d / 5);
  const semis = oct * 12 + PENTA[((d % 5) + 5) % 5]! - PENTA[idx]!;
  return home * 2 ** (semis / 12);
};

/** each vowel's colour: how far the sound opens (a soft low-pass) */
const OPEN: Record<string, number> = { i: 3000, é: 2600, è: 2300, in: 2100, a: 1900, u: 1800, eu: 1600, an: 1400, o: 1200, on: 1100, ou: 950 };

export interface Note {
  /** seconds from the start of the line */
  t: number;
  len: number;
  f: number;
  v: string;
  onset: Syl['onset'];
  vol: number;
}

/** A seeded random, so a line always sounds the same. */
function seeded(text: string) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => (h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) / 4294967296;
}

/** At most this many syllables a line: a hero says something, they do not read the page out. */
const MOST: Record<Speaker, number> = { jorren: 12, ashael: 12, diddy: 9 };

/**
 * The gist of a long line: its first phrase (and the next ones while they are very short), long phrases kept by their
 * beginning and their end so their tune is whole, and the line's own ending (a question still rises, a cry still lifts).
 */
export function gist(syl: Syl[], most: number): Syl[] {
  if (syl.length <= most) return syl;
  const phrases: Syl[][] = [];
  let cur: Syl[] = [];
  for (const s of syl) {
    cur.push(s);
    if (s.stop) (phrases.push(cur), (cur = []));
  }
  if (cur.length) phrases.push(cur);
  const out: Syl[] = [];
  for (const ph of phrases) {
    const room = most - out.length;
    if (ph.length <= room) out.push(...ph);
    else if (room >= 6) out.push(...ph.slice(0, room - 3), ...ph.slice(-3));
    else if (!out.length) out.push(...ph.slice(0, most - 3), ...ph.slice(-3));
    else break;
    if (out.length >= 4) break;
  }
  const said = out.map((s) => ({ ...s }));
  const ending = syl[syl.length - 1]!.stop;
  said[said.length - 1]!.stop = ending === '?' || ending === '!' ? ending : '.';
  return said;
}

/** The notes of a line, in a hero's voice, and how long it lasts (seconds). Pure: the same line, the same song. */
export function song(who: Speaker, text: string): { notes: Note[]; total: number } {
  const v = VOICE[who];
  const syl = gist(syllables(text), MOST[who]);
  const rand = seeded(`${who}${text}`);
  const notes: Note[] = [];
  let t = 0;
  let deg = 0;
  let phraseStart = 0;
  syl.forEach((s, k) => {
    // where this phrase ends, and how
    let end = k;
    while (end < syl.length - 1 && !syl[end]!.stop) end++;
    const stop = syl[end]!.stop ?? '.';
    const shout = stop === '!';
    const fromEnd = end - k;
    if (k === phraseStart) deg = shout ? 2 : rand() < 0.5 ? 0 : 1;
    else {
      // the voice wanders up a little through the phrase, a step at a time
      const r = rand();
      deg += r < 0.28 ? -1 : r < 0.6 ? 0 : 1;
      deg = Math.max(-1, Math.min(v.range, deg));
    }
    let d = deg;
    let len = v.beat * (0.88 + rand() * 0.24) * (s.wordEnd ? 1.15 : 1);
    if (fromEnd === 0) {
      // the end of a phrase: held, and it rises (a comma, a question) or settles home (a full stop)
      len *= stop === '…' ? 2 : 1.6;
      d = stop === ',' ? deg + 1 : stop === '?' ? deg + 3 : shout ? Math.max(deg, 3) : 0;
    } else if (fromEnd === 1 && stop === '?') d = deg + 1;
    // never shrill: at most two steps over the voice's range
    d = Math.min(d, v.range + 2);
    const f = onScale(v.home, G3, d);
    notes.push({ t, len, f, v: s.v, onset: s.onset, vol: v.vol * (shout ? 1.15 : 1) * (0.9 + rand() * 0.15) });
    t += len + (s.stop ? (s.stop === ',' ? 0.12 : s.stop === '…' ? 0.38 : 0.24) : 0.012);
    if (s.stop) phraseStart = k + 1;
  });
  return { notes, total: t };
}

// ---------- playing it ----------
let noiseBuf: AudioBuffer | null = null;
function hush1(c: BaseAudioContext, out: AudioNode, t: number, len: number, type: BiquadFilterType, freq: number, vol: number) {
  if (!noiseBuf || noiseBuf.sampleRate !== c.sampleRate) {
    noiseBuf = c.createBuffer(1, Math.ceil(c.sampleRate * 0.1), c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const n = c.createBufferSource();
  n.buffer = noiseBuf;
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = 0.8;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + Math.min(0.006, len / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  n.connect(f).connect(g).connect(out);
  n.start(t);
  n.stop(t + len + 0.02);
}

function note(c: BaseAudioContext, out: AudioNode, t0: number, n: Note, v: VoiceSpec) {
  const t = t0 + n.t;
  // a consonant: the faintest click, or a soft hush
  if (n.onset === 'plosive') hush1(c, out, t, 0.012, 'highpass', 2600, n.vol * 0.22);
  if (n.onset === 'fricative') hush1(c, out, t, 0.03, 'bandpass', 4200, n.vol * 0.1);
  const start = t + (n.onset === 'fricative' ? 0.02 : n.onset === 'plosive' ? 0.006 : 0);
  const end = start + n.len;
  const o = c.createOscillator();
  o.type = v.wave;
  // a little scoop into the note, like a voice; Diddy's goes up at the end, a "bip"
  o.frequency.setValueAtTime(n.f * 0.95, start);
  o.frequency.exponentialRampToValueAtTime(n.f, start + 0.03);
  o.frequency.exponentialRampToValueAtTime(n.f * (1 + v.chirp), end);
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = (OPEN[n.v] ?? 1600) * v.bright;
  lp.Q.value = 0.7;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.linearRampToValueAtTime(n.vol, start + 0.012);
  g.gain.setValueAtTime(n.vol, start + n.len * 0.55);
  g.gain.exponentialRampToValueAtTime(0.0001, end);
  o.connect(lp).connect(g).connect(out);
  o.start(start);
  o.stop(end + 0.03);
  if (v.air) {
    const o2 = c.createOscillator();
    o2.type = 'sine';
    o2.frequency.setValueAtTime(n.f * 2 * 0.95, start);
    o2.frequency.exponentialRampToValueAtTime(n.f * 2, start + 0.03);
    const g2 = c.createGain();
    g2.gain.value = v.air;
    o2.connect(g2).connect(lp);
    o2.start(start);
    o2.stop(end + 0.03);
  }
}

/** Schedules a line's notes on any audio context (the game's, or an offline one to listen to it), from t0. */
export function sing(c: BaseAudioContext, out: AudioNode, who: Speaker, text: string, t0: number) {
  const s = song(who, text);
  for (const n of s.notes) note(c, out, t0, n, VOICE[who]);
  return s;
}

// ---------- one line at a time ----------
interface Speech {
  who: Speaker;
  stop: () => void;
}
let current: Speech | null = null;
/** counts every line started and every stop, so a sequence of lines knows when it was interrupted */
let gen = 0;

/** Silences whoever is speaking (or only this hero, if they are the one speaking). */
export function stopVoice(who?: Speaker) {
  const c = current;
  if (!c || (who && c.who !== who)) return;
  gen++;
  current = null;
  c.stop();
}

/** How long a line takes to say, in ms (0 when the voices are off). */
export function lineLength(who: Speaker, text: string): number {
  return voiceOut() ? Math.round(song(who, text).total * 1000) : 0;
}

/** Says a line in a hero's voice. Resolves when it has been said, or cut short. */
export function say(who: Speaker, text: string): Promise<void> {
  stopVoice();
  gen++;
  const out = voiceOut();
  if (!out || !text.trim()) return Promise.resolve();
  if (!song(who, text).notes.length) return Promise.resolve();
  const { c } = out;
  // every line goes through its own gain, so it can be faded out at once
  const gate = c.createGain();
  gate.connect(out.out);
  const { notes, total } = sing(c, gate, who, text, c.currentTime + 0.04);
  speak(DOLL[who], total * 1000 + 40, (s) => notes.some((n) => s >= n.t && s < n.t + n.len * 0.85), performance.now() + 40);
  duck(0.6, total);
  let finish: () => void = () => {};
  const done = new Promise<void>((res) => (finish = res));
  let ended = false;
  const end = () => {
    if (ended) return;
    ended = true;
    clearTimeout(timer);
    hush(DOLL[who]);
    gate.gain.setTargetAtTime(0, c.currentTime, 0.02);
    setTimeout(() => gate.disconnect(), 300);
    if (current === me) current = null;
    finish();
  };
  const timer = setTimeout(end, (total + 0.12) * 1000);
  const me: Speech = { who, stop: end };
  current = me;
  return done;
}

/** Says lines one after the other; stops as soon as anything else is said, or the voice is stopped. */
export async function sayAll(who: Speaker, texts: string[]) {
  for (const t of texts) {
    const line = say(who, t);
    const mine = gen;
    await line;
    if (gen !== mine) return;
  }
}

/**
 * Says lines in turn, each no earlier than its moment (seconds from now) and never over the one before.
 * Returns what stops the reading (for a page that closes).
 */
export function sayInTurn(lines: [Speaker, string, number][]): () => void {
  let alive = true;
  const t0 = performance.now();
  void (async () => {
    for (const [who, text, at] of lines) {
      const wait = at * 1000 - (performance.now() - t0);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      if (!alive) return;
      const line = say(who, text);
      const mine = gen;
      await line;
      if (!alive || gen !== mine) return;
    }
  })();
  return () => {
    if (!alive) return;
    alive = false;
    stopVoice();
  };
}
