/**
 * The heroes' voices. A scripted line (a story fragment, Diddy's hint, Jorren's chapter) has been read in advance by a
 * French speech synthesizer, pitched for each hero and crunched like an old game (scripts/voices.ts): it is played as
 * it was recorded. Anything else, or every line when the player prefers it, is babbled: one little sung vowel for
 * each French syllable, a click or a hiss for its consonant, pauses at commas, a question that rises.
 * One hero speaks at a time; their mouth opens and closes with the sound, and the music steps back while they talk.
 */
import { hush, speak, type Who } from '../art/dolls/index.ts';
import { duck, voiceOut } from './engine.ts';
import INDEX from './voices.json';
import { lineKey, type Speaker } from './voiceKey.ts';

export type { Speaker } from './voiceKey.ts';

const DOLL: Record<Speaker, Who> = { jorren: 'jor', ashael: 'ash', diddy: 'did' };
/** key → [length in ms, loudness every 50 ms as digits 0–9] */
const LINES = INDEX as unknown as Record<string, [number, string]>;

/** whether a line has its recording */
export const recorded = (who: Speaker, text: string) => !!LINES[lineKey(who, text)];

// ---------- recordings ----------
const buffers = new Map<string, Promise<AudioBuffer | null>>();
function load(c: AudioContext, key: string): Promise<AudioBuffer | null> {
  let p = buffers.get(key);
  if (!p) {
    p = fetch(`${import.meta.env.BASE_URL}voix/${key}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((b) => new Promise<AudioBuffer>((res, rej) => void c.decodeAudioData(b, res, rej)))
      .catch(() => {
        buffers.delete(key);
        return null;
      });
    buffers.set(key, p);
    // keep the last few dozen lines decoded, no more
    if (buffers.size > 30) buffers.delete(buffers.keys().next().value!);
  }
  return p;
}

/** Fetches a line ahead of time, so it starts at once when it is needed. */
export function prepareLine(who: Speaker, text: string) {
  const out = voiceOut();
  const key = lineKey(who, text);
  if (out?.mode === 'lues' && LINES[key]) void load(out.c, key);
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

/** How long a line will take when read aloud, in ms; 0 when it will be babbled or not said. */
export function readLength(who: Speaker, text: string): number {
  const out = voiceOut();
  if (out?.mode !== 'lues') return 0;
  return LINES[lineKey(who, text)]?.[0] ?? 0;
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
 * Says a line in a hero's voice: its recording if there is one and the voices are read, otherwise a babble.
 * Resolves when the line has been said, or cut short.
 */
export function say(who: Speaker, text: string): Promise<void> {
  stopVoice();
  gen++;
  const out = voiceOut();
  if (!out || !text.trim()) return Promise.resolve();
  const { c } = out;
  // every line goes through its own gain, so it can be faded out at once
  const gate = c.createGain();
  gate.connect(out.out);
  let ended = false;
  let finish: () => void = () => {};
  const done = new Promise<void>((res) => (finish = res));
  const end = () => {
    if (ended) return;
    ended = true;
    hush(DOLL[who]);
    gate.gain.setTargetAtTime(0, c.currentTime, 0.02);
    setTimeout(() => gate.disconnect(), 300);
    if (current === me) current = null;
    finish();
  };
  const me: Speech = { who, stop: end };
  current = me;

  const key = lineKey(who, text);
  const rec = out.mode === 'lues' ? LINES[key] : undefined;
  if (rec) {
    void load(c, key).then((buf) => {
      if (ended) return;
      if (!buf) return void babble(c, gate, who, text).then(end);
      const src = c.createBufferSource();
      src.buffer = buf;
      src.connect(gate);
      src.onended = end;
      src.start();
      const env = rec[1];
      speak(DOLL[who], buf.duration * 1000, (s) => (env.charCodeAt(Math.floor(s * 20)) || 48) - 48 >= 3);
      duck(0.5, buf.duration);
    });
  } else void babble(c, gate, who, text).then(end);
  return done;
}

// ---------- babble: French syllables, sung ----------
const F: Record<string, readonly [number, number]> = {
  a: [760, 1350],
  é: [400, 2050],
  è: [560, 1800],
  i: [300, 2300],
  o: [430, 870],
  ou: [320, 800],
  u: [300, 1800],
  eu: [460, 1450],
  an: [650, 1100],
  on: [440, 850],
  in: [600, 1600],
};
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

interface Syl {
  v: string;
  onset: 'plosive' | 'fricative' | 'soft' | 'none';
  /** pause after it, in seconds, and whether a phrase ends there */
  pause: number;
  phraseEnd: boolean;
}

/** Splits a French line into spoken syllables (good enough for a babble: vowel groups, silent final e, nasals). */
export function syllables(text: string): Syl[] {
  const out: Syl[] = [];
  const re = /([\p{L}’']+)|([,;:]+)|([.!?…]+)/gu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m[2] || m[3]) {
      const last = out[out.length - 1];
      if (last) {
        last.pause = m[2] ? 0.2 : m[3]!.includes('…') ? 0.5 : 0.34;
        last.phraseEnd = true;
      }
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
    while (i < w.length) {
      const rest = w.slice(i);
      const g = GRAPHEMES.find(([r]) => r.test(rest));
      if (!g) {
        onset += w[i];
        i++;
        continue;
      }
      const on = onset.trim();
      out.push({ v: g[1], onset: !on ? 'none' : FRICATIVE.test(on) ? 'fricative' : PLOSIVE.test(on) ? 'plosive' : 'soft', pause: 0, phraseEnd: false });
      onset = '';
      i += rest.match(g[0])![0].length;
    }
  }
  return out;
}

const VOICE: Record<Speaker, { f0: number; dur: number; vol: number; wobble: number; most: number }> = {
  jorren: { f0: 128, dur: 0.135, vol: 0.32, wobble: 0.05, most: 60 },
  ashael: { f0: 228, dur: 0.118, vol: 0.28, wobble: 0.07, most: 60 },
  diddy: { f0: 420, dur: 0.088, vol: 0.24, wobble: 0.12, most: 40 },
};

function vowel(
  c: AudioContext,
  out: AudioNode,
  t: number,
  len: number,
  f0: number,
  f1: number,
  formants: readonly number[],
  vol: number,
  from?: readonly number[],
) {
  const o = c.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + len);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.012);
  g.gain.setValueAtTime(vol, t + len * 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  formants.forEach((Fq, k) => {
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    // the mouth moves from the previous vowel to this one
    bp.frequency.setValueAtTime(from?.[k] ?? Fq, t);
    bp.frequency.linearRampToValueAtTime(Fq, t + Math.min(0.04, len * 0.4));
    bp.Q.value = 6;
    const fg = c.createGain();
    fg.gain.value = k ? 0.6 : 1;
    o.connect(bp).connect(fg).connect(g);
  });
  g.connect(out);
  o.start(t);
  o.stop(t + len + 0.05);
}

let noiseBuf: AudioBuffer | null = null;
function hiss(c: AudioContext, out: AudioNode, t: number, len: number, freq: number, vol: number) {
  if (!noiseBuf || noiseBuf.sampleRate !== c.sampleRate) {
    noiseBuf = c.createBuffer(1, Math.ceil(c.sampleRate * 0.1), c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const n = c.createBufferSource();
  n.buffer = noiseBuf;
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = freq;
  bp.Q.value = 1.2;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + len);
  n.connect(bp).connect(g).connect(out);
  n.start(t);
  n.stop(t + len + 0.02);
}

/** A seeded random, so a line always sounds the same. */
function seeded(text: string) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => (h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) / 4294967296;
}

function babble(c: AudioContext, out: AudioNode, who: Speaker, text: string): Promise<void> {
  const v = VOICE[who];
  const syl = syllables(text).slice(0, v.most);
  if (!syl.length) return Promise.resolve();
  const rand = seeded(text);
  const ask = /\?\s*$/.test(text);
  const shout = /!/.test(text);
  const start = c.currentTime + 0.05;
  let t = start;
  let prev: readonly number[] | undefined;
  /** when the mouth is open, in seconds from the start */
  const open: [number, number][] = [];
  syl.forEach((s, k) => {
    const pos = k / Math.max(1, syl.length - 1);
    // the voice falls gently through a statement, rises at the end of a question
    let f = v.f0 * (1.08 - 0.16 * pos) * (1 + (rand() - 0.5) * v.wobble) * (shout ? 1.12 : 1);
    const lastQ = ask && k === syl.length - 1;
    if (lastQ) f *= 1.15;
    // French holds the last syllable of a phrase
    const len = v.dur * (s.phraseEnd ? 1.7 : 1) * (0.9 + rand() * 0.2);
    if (s.onset === 'plosive') hiss(c, out, t, 0.018, 2500, v.vol * 0.5);
    if (s.onset === 'fricative') hiss(c, out, t, 0.05, 5200, v.vol * 0.35);
    const vt = t + (s.onset === 'fricative' ? 0.035 : s.onset === 'plosive' ? 0.012 : 0);
    const fv = who === 'diddy' && rand() < 0.5 ? F.ou! : F[s.v]!;
    vowel(c, out, vt, len, f, f * (lastQ ? 1.3 : s.phraseEnd ? 0.85 : 1.02), fv, v.vol, prev);
    prev = fv;
    open.push([vt - start, vt - start + len * 0.8]);
    t = vt + len + s.pause;
  });
  const total = t - start;
  speak(DOLL[who], total * 1000 + 50, (s) => open.some(([a, b]) => s >= a && s < b), performance.now() + 50);
  duck(0.6, total);
  return new Promise((res) => setTimeout(res, (total + 0.1) * 1000));
}
