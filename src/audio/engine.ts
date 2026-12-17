/**
 * The sound engine: one audio context, a small wooden-box room, and two buses (music and effects) that can be
 * turned off separately. Everything is synthesised in the browser: there are no audio files.
 * On iPhone, audio can only start inside a tap: every tap wakes it up if needed.
 */

const KEYS = { music: 'kaelith:music', sfx: 'kaelith:sfx', voices: 'kaelith:voices', legacy: 'kaelith:sound' };
/** overall level: phone speakers are small */
const LOUDNESS = 1.5;

/** the heroes' voices: their make-believe French, or silence */
export type VoiceMode = 'babillage' | 'muettes';

export interface Prefs {
  music: boolean;
  sfx: boolean;
  voices: VoiceMode;
}

const muted: Prefs = { music: false, sfx: false, voices: 'muettes' };
const defaults: Prefs = { music: true, sfx: true, voices: 'babillage' };
let mix = readPrefs();
let prefs = mix;
try {
  if (localStorage.getItem('kaelith:muted') === '1') prefs = muted;
} catch { /* no stored preferences */ }
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicBus: GainNode | null = null;
let sfxBus: GainNode | null = null;
let voiceBus: GainNode | null = null;
const listeners = new Set<(p: Prefs) => void>();
const unlockListeners = new Set<() => void>();

function readPrefs(): Prefs {
  try {
    const legacyOff = localStorage.getItem(KEYS.legacy) === 'off';
    const m = localStorage.getItem(KEYS.music);
    const s = localStorage.getItem(KEYS.sfx);
    const v = localStorage.getItem(KEYS.voices);
    // ("lues", read aloud, was a choice for a while: it is the voices on)
    const voices: VoiceMode = v === 'muettes' || (!v && legacyOff) ? 'muettes' : 'babillage';
    return { music: m ? m === 'on' : !legacyOff, sfx: s ? s === 'on' : !legacyOff, voices };
  } catch {
    return defaults;
  }
}

export const getPrefs = () => prefs;
export const soundOn = () => prefs.music || prefs.sfx || prefs.voices !== 'muettes';

export function onSoundChange(f: (p: Prefs) => void) {
  listeners.add(f);
  return () => void listeners.delete(f);
}

/** Runs once the audio context exists (after the first tap), so the music can start. */
export function onUnlock(f: () => void) {
  unlockListeners.add(f);
}

export function setPrefs(p: Partial<Prefs>) {
  mix = { ...prefs, ...p };
  try {
    localStorage.removeItem('kaelith:muted');
    localStorage.setItem(KEYS.music, mix.music ? 'on' : 'off');
    localStorage.setItem(KEYS.sfx, mix.sfx ? 'on' : 'off');
    localStorage.setItem(KEYS.voices, mix.voices);
    localStorage.removeItem(KEYS.legacy);
  } catch {
    /* private browsing: the choice lasts for this visit */
  }
  applyMix(mix);
}

function applyMix(next: Prefs) {
  prefs = next;
  if (ctx && musicBus && sfxBus) {
    musicBus.gain.setTargetAtTime(prefs.music ? 1 : 0, ctx.currentTime, 0.05);
    sfxBus.gain.setTargetAtTime(prefs.sfx ? 1 : 0, ctx.currentTime, 0.05);
    voiceBus?.gain.setTargetAtTime(prefs.voices === 'muettes' ? 0 : 1, ctx.currentTime, 0.05);
    // a silent page gives the phone's audio back to other apps
    if (!soundOn()) setTimeout(() => !soundOn() && ctx?.state === 'running' && void ctx.suspend(), 250);
  }
  if (soundOn()) unlock();
  listeners.forEach((f) => f(prefs));
}

/** The speaker silences everything without overwriting individual choices. */
export const setSound = (v: boolean) => {
  if (v) return setPrefs(mix.music || mix.sfx || mix.voices !== 'muettes' ? mix : defaults);
  try {
    localStorage.setItem('kaelith:muted', '1');
  } catch { /* mute for this visit */ }
  applyMix(muted);
};

/** Called on every tap and key press: creates or resumes the audio context inside the gesture. */
export function unlock() {
  if (!soundOn()) return;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    // iPhone: play even when the ring switch is on silent, since sound is part of the gift
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession) nav.audioSession.type = 'playback';
    ctx = new AC();
    ctx.addEventListener('statechange', () => listeners.forEach((f) => f(prefs)));
    master = ctx.createGain();
    master.gain.value = LOUDNESS;
    // for phone speakers: nothing below what they can play, and a soft limiter so nothing ever crackles
    const low = ctx.createBiquadFilter();
    low.type = 'highpass';
    low.frequency.value = 95;
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -9;
    limit.knee.value = 6;
    limit.ratio.value = 10;
    limit.attack.value = 0.003;
    limit.release.value = 0.2;
    master.connect(low).connect(limit).connect(ctx.destination);
    const room = makeRoom(ctx, master);
    musicBus = ctx.createGain();
    musicBus.gain.value = prefs.music ? 1 : 0;
    musicBus.connect(room);
    sfxBus = ctx.createGain();
    sfxBus.gain.value = prefs.sfx ? 1 : 0;
    sfxBus.connect(room);
    // voices stay dry and close, as if said at the table
    voiceBus = ctx.createGain();
    voiceBus.gain.value = prefs.voices === 'muettes' ? 0 : 1;
    voiceBus.connect(master);
    // an empty buffer fully unlocks older iPhones
    const b = ctx.createBufferSource();
    b.buffer = ctx.createBuffer(1, 1, 22050);
    b.connect(ctx.destination);
    b.start();
    unlockListeners.forEach((f) => f());
  }
  if ((ctx.state as string) !== 'running') revive();
}

/**
 * Brings a sleeping context back: "suspended", or iOS's own "interrupted" (a call, the lock screen). If it still
 * does not run a moment later, it is suspended and resumed once more; if even that fails, it is closed, and the next
 * tap builds a new one (contexts stuck on "interrupted" are a known iOS problem).
 */
let reviving = false;
function revive() {
  if (!ctx || reviving) return;
  reviving = true;
  const c = ctx;
  void c.resume().catch(() => {});
  setTimeout(() => {
    if (ctx !== c || (c.state as string) === 'running' || document.hidden) return void (reviving = false);
    void c
      .suspend()
      .then(() => c.resume())
      .catch(() => {})
      .finally(() =>
        setTimeout(() => {
          reviving = false;
          if (ctx === c && (c.state as string) !== 'running' && !document.hidden) {
            // last resort: start again from nothing at the next tap
            void c.close().catch(() => {});
            ctx = null;
            master = musicBus = sfxBus = null;
            listeners.forEach((f) => f(prefs));
          }
        }, 400),
      );
  }, 300);
}

export function installUnlock() {
  // every kind of first touch: some browsers count only some of them as a gesture that may start sound
  for (const ev of ['pointerdown', 'mousedown', 'touchstart', 'pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(ev, unlock, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    // hidden, the music stops where it is (it does not rush to catch up on return)
    if (document.hidden) void ctx.suspend();
    else if (soundOn()) revive();
  });
  // back from another app, the lock screen or the browser's history
  for (const ev of ['pageshow', 'focus']) window.addEventListener(ev, () => ctx && soundOn() && !document.hidden && (ctx.state as string) !== 'running' && revive());
}

/** The music steps back for a moment, so a celebration is heard over it. */
export function duck(depth = 0.5, len = 0.35) {
  if (!ctx || !musicBus || !prefs.music) return;
  const g = musicBus.gain;
  const t = ctx.currentTime;
  g.cancelScheduledValues(t);
  g.setValueAtTime(g.value, t);
  g.linearRampToValueAtTime(depth, t + 0.04);
  g.setTargetAtTime(1, t + len, 0.15);
}

/** True once a tap has started the audio. */
export const audioReady = () => !!ctx;

/** Sound is wanted, but the browser has not let it start yet (it waits for one more tap). */
export const audioWaiting = () => soundOn() && !!ctx && ctx.state !== 'running' && !document.hidden;

export function sfxOut() {
  return prefs.sfx && ctx && sfxBus ? { c: ctx, out: sfxBus as AudioNode } : null;
}

export function voiceOut() {
  return prefs.voices !== 'muettes' && ctx && voiceBus ? { c: ctx, out: voiceBus as AudioNode } : null;
}

export function musicOut() {
  return prefs.music && ctx && musicBus ? { c: ctx, out: musicBus as AudioNode } : null;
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

/* ---------- instruments ---------- */

export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

function env(c: AudioContext, t: number, peak: number, end: number, attack = 0.004) {
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, end);
  return g;
}

function osc(c: AudioContext, type: OscillatorType, f: number) {
  const o = c.createOscillator();
  o.type = type;
  o.frequency.value = f;
  return o;
}

/** One tine of the music box: a bright attack and a long, soft ring. */
export function tine(c: AudioContext, out: AudioNode, midi: number, t: number, vol = 0.16, len = 1.6) {
  const f = hz(midi);
  for (const [ratio, amp] of [
    [1, 1],
    [2, 0.22],
    [3.01, 0.09],
    [4.2, 0.05],
  ] as const) {
    if (f * ratio > 12000) continue;
    const end = t + len / Math.sqrt(ratio);
    const o = osc(c, 'sine', f * ratio);
    o.connect(env(c, t, vol * amp, end)).connect(out);
    o.start(t);
    o.stop(end + 0.05);
  }
}

/** A wooden bar: marimba-like, short and round. */
export function pluck(c: AudioContext, out: AudioNode, midi: number, t: number, vol = 0.08, len = 0.45) {
  const f = hz(midi);
  for (const [ratio, amp, l] of [
    [1, 1, len],
    [3.99, 0.3, len * 0.22],
    [9.8, 0.06, 0.03],
  ] as const) {
    if (f * ratio > 12000) continue;
    const o = osc(c, 'sine', f * ratio);
    o.connect(env(c, t, vol * amp, t + l, 0.002)).connect(out);
    o.start(t);
    o.stop(t + l + 0.05);
  }
}

/** A plucked double bass, a little goofy. */
export function bass(c: AudioContext, out: AudioNode, midi: number, t: number, vol = 0.12, len = 0.4) {
  const o = osc(c, 'triangle', hz(midi));
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(1400, t);
  f.frequency.exponentialRampToValueAtTime(300, t + len);
  o.connect(f).connect(env(c, t, vol, t + len, 0.006)).connect(out);
  o.start(t);
  o.stop(t + len + 0.05);
}

/** A wood block. */
export function tok(c: AudioContext, out: AudioNode, t: number, vol = 0.06, pitch = 1) {
  const o = osc(c, 'sine', 1050 * pitch);
  // (anchored at t: a note scheduled ahead must not slide before it sounds)
  o.frequency.setValueAtTime(1050 * pitch, t);
  o.frequency.exponentialRampToValueAtTime(760 * pitch, t + 0.05);
  o.connect(env(c, t, vol, t + 0.07, 0.001)).connect(out);
  o.start(t);
  o.stop(t + 0.1);
}

/** A soft shaker. */
export function shaker(c: AudioContext, out: AudioNode, t: number, vol = 0.03) {
  const n = noise(c);
  const f = c.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = 6500;
  n.connect(f).connect(env(c, t, vol, t + 0.05, 0.01)).connect(out);
  n.start(t, Math.random());
  n.stop(t + 0.08);
}

/** A felt kick, barely there. */
export function kick(c: AudioContext, out: AudioNode, t: number, vol = 0.1) {
  const o = osc(c, 'sine', 120);
  o.frequency.setValueAtTime(120, t);
  o.frequency.exponentialRampToValueAtTime(45, t + 0.14);
  o.connect(env(c, t, vol, t + 0.18, 0.003)).connect(out);
  o.start(t);
  o.stop(t + 0.2);
}

let noiseBuf: AudioBuffer | null = null;
export function noise(c: AudioContext) {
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
export function hiss(c: AudioContext, out: AudioNode, t: number, len: number, from: number, to: number, vol: number, q = 1.2) {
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

export function blip(c: AudioContext, out: AudioNode, t: number, from: number, to: number, len: number, vol: number, type: OscillatorType = 'triangle') {
  const o = osc(c, type, from);
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + len);
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + len + 0.02);
}

/** A tin whistle: a soft sine with a breath at the start and a little vibrato once the note settles. */
export function whistle(c: AudioContext, out: AudioNode, midi: number, t: number, vol = 0.07, len = 0.6) {
  const f = hz(midi);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.05);
  g.gain.setValueAtTime(vol, t + Math.max(0.06, len - 0.12));
  g.gain.linearRampToValueAtTime(0.0001, t + len + 0.08);
  const o = osc(c, 'sine', f);
  const o2 = osc(c, 'triangle', f * 2);
  const g2 = c.createGain();
  g2.gain.value = 0.12;
  const lfo = osc(c, 'sine', 5.3);
  const depth = c.createGain();
  depth.gain.setValueAtTime(0, t);
  depth.gain.linearRampToValueAtTime(f * 0.006, t + Math.min(0.35, len * 0.6));
  lfo.connect(depth);
  depth.connect(o.frequency);
  depth.connect(o2.frequency);
  o.connect(g);
  o2.connect(g2).connect(g);
  g.connect(out);
  // the breath on the attack
  const n = noise(c);
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = f * 2;
  bp.Q.value = 1.4;
  n.connect(bp).connect(env(c, t, vol * 0.35, t + 0.09, 0.01)).connect(out);
  for (const x of [o, o2, lfo]) {
    x.start(t);
    x.stop(t + len + 0.12);
  }
  n.start(t, Math.random());
  n.stop(t + 0.12);
}

/** A lute string: bright when plucked, warming as it rings. */
export function lute(c: AudioContext, out: AudioNode, midi: number, t: number, vol = 0.05, len = 0.9) {
  const f = hz(midi);
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.Q.value = 0.7;
  lp.frequency.setValueAtTime(Math.min(9000, f * 9), t);
  lp.frequency.exponentialRampToValueAtTime(Math.max(300, f * 1.6), t + len * 0.7);
  const e = env(c, t, vol, t + len, 0.002);
  lp.connect(e).connect(out);
  for (const [type, ratio, amp] of [
    ['sawtooth', 1, 0.5],
    ['triangle', 1.003, 1],
  ] as const) {
    const o = osc(c, type, f * ratio);
    const g = c.createGain();
    g.gain.value = amp;
    o.connect(g).connect(lp);
    o.start(t);
    o.stop(t + len + 0.05);
  }
}

/** A harmonium breathing under the tune: slow to come, slow to go. */
export function pad(c: AudioContext, out: AudioNode, midi: number, t: number, vol = 0.02, len = 2) {
  const f = hz(midi);
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 1100;
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + Math.min(0.7, len * 0.4));
  g.gain.setValueAtTime(vol, t + len * 0.7);
  g.gain.linearRampToValueAtTime(0.0001, t + len + 0.6);
  lp.connect(g).connect(out);
  for (const ratio of [1, 1.004, 0.997]) {
    const o = osc(c, 'triangle', f * ratio);
    o.connect(lp);
    o.start(t);
    o.stop(t + len + 0.7);
  }
}

/** The crackle of an old record, or of the fire: a few tiny clicks. */
export function crackle(c: AudioContext, out: AudioNode, t: number, vol = 0.02) {
  const hp = c.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 2500;
  hp.connect(out);
  for (let k = 0; k < 3; k++) {
    if (Math.random() < 0.35) continue;
    const at = t + Math.random() * 0.6;
    const n = noise(c);
    n.connect(env(c, at, vol * (0.4 + Math.random()), at + 0.006 + Math.random() * 0.01, 0.0005)).connect(hp);
    n.start(at, Math.random());
    n.stop(at + 0.03);
  }
}
