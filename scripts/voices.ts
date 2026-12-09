/**
 * Reads every scripted line of the game aloud, once, at build time: a French speech synthesizer (eSpeak NG with the
 * MBROLA fr1 and fr4 voices), pitched for each hero, then crunched like an old game (a small speaker's band, fewer
 * bits). Each line becomes public/voix/<key>.mp3, and src/audio/voices.json lists them with their length and their
 * loudness every 50 ms, so the heroes' mouths move with the words without the phone having to listen.
 *
 * Only new or changed lines are rendered; recordings of lines that no longer exist are removed.
 * Needs espeak-ng, mbrola (mbrola-fr1, mbrola-fr4) and ffmpeg:   npm run voices
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CHAPTER_CARDS, DIDDY_LETTERS, FINALE, LAST_SPELL, OUTROS, SPELLS, TITLE_LINES } from '../src/story/text.ts';
import { lineKey, spokenText, type Speaker } from '../src/audio/voiceKey.ts';

const ROOT = new URL('..', import.meta.url).pathname;
const OUT = join(ROOT, 'public/voix');
const INDEX = join(ROOT, 'src/audio/voices.json');

// ---------- every line, and who says it ----------
const lines: { who: Speaker; text: string }[] = [];
const add = (who: Speaker, text: string) => text.trim() && lines.push({ who, text });

const book = JSON.parse(readFileSync(join(ROOT, 'content/islands.json'), 'utf8')) as { islands: { words: { hint?: string; fragment?: string }[] }[] };
for (const isl of book.islands)
  for (const w of isl.words) {
    // Diddy gives the hints; Ashaël, who writes their adventures, reads the story
    if (w.hint) add('diddy', w.hint);
    if (w.fragment) add('ashael', w.fragment);
  }
for (const card of Object.values(CHAPTER_CARDS)) for (const l of card.lines) add('ashael', l);
for (const o of Object.values(OUTROS)) for (const b of o.beats) add(b.voice ?? 'ashael', b.text);
for (const s of Object.values(SPELLS)) add('ashael', s.text);
add('ashael', LAST_SPELL);
// chapter 11 is Jorren's page: he reads it
for (const f of FINALE) add('jorren', f.text);
for (const l of Object.values(DIDDY_LETTERS)) for (const t of l) add('diddy', t);
for (const t of TITLE_LINES.ash) add('ashael', t);
for (const t of TITLE_LINES.jor) add('jorren', t);
// the opening film: Jorren tells the story at the tavern
const film = readFileSync(join(ROOT, 'src/ui/IntroFilm.tsx'), 'utf8');
for (const m of film.matchAll(/caption: '((?:[^'\\]|\\.)*)'/g)) add('jorren', m[1]!.replace(/\\'/g, "'"));

// ---------- how each hero sounds ----------
const VOICES: Record<Speaker, { voice: string; pitch: number; speed: number; rate: number; bits: number }> = {
  jorren: { voice: 'mb-fr1', pitch: 32, speed: 128, rate: 1.0, bits: 6 },
  ashael: { voice: 'mb-fr4', pitch: 52, speed: 138, rate: 1.0, bits: 6 },
  diddy: { voice: 'mb-fr4', pitch: 85, speed: 150, rate: 1.32, bits: 5 },
};

/** the words as the synthesizer should say them: French names it would otherwise read in English */
function forTheVoice(text: string) {
  return spokenText(text)
    .replace(/\bDiddy\b/g, 'Didi')
    .replace(/\bKaelith\b/g, 'Kaélite')
    .replace(/\bKawaii\b/g, 'Kawaï')
    .replace(/\bWizards\b/g, 'Ouizardze')
    .replace(/\bWou+f\b/gi, 'Wouf')
    .replace(/\b(\p{Lu}{4,})\b/gu, (w) => w.toLowerCase())
    .replace(/\.\.\./g, '…');
}

// ---------- render ----------
mkdirSync(OUT, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), 'voix-'));
const index: Record<string, [number, string]> = {};
const old = existsSync(INDEX) ? (JSON.parse(readFileSync(INDEX, 'utf8')) as Record<string, [number, string]>) : {};
let made = 0;
for (const { who, text } of lines) {
  const key = lineKey(who, text);
  if (index[key]) continue;
  const mp3 = join(OUT, `${key}.mp3`);
  if (!existsSync(mp3) || !old[key]) {
    const v = VOICES[who];
    const wav = join(tmp, `${key}.wav`);
    execFileSync('espeak-ng', ['-v', v.voice, '-p', String(v.pitch), '-s', String(v.speed), '-w', wav, forTheVoice(text)], {
      stdio: ['ignore', 'ignore', 'ignore'],
    });
    const crush = `acrusher=bits=${v.bits}:mode=log:samples=2:aa=${v.bits === 5 ? 0.2 : 0.3}`;
    // the hero's pitch, a small speaker's band, fewer bits; then a light, small file
    const af = `asetrate=16000*${v.rate},aresample=16000,highpass=f=260,lowpass=f=3600,${crush},volume=1.4,afade=t=in:d=0.01,areverse,afade=t=in:d=0.04,areverse`;
    execFileSync('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y', '-i', wav, '-af', af, '-ac', '1', '-ar', '16000', '-b:a', '24k', mp3]);
    made++;
  }
  // loudness every 50 ms, 0–9, for the mouth
  const pcm = execFileSync('ffmpeg', ['-nostdin', '-loglevel', 'error', '-i', mp3, '-f', 's16le', '-ac', '1', '-ar', '8000', '-'], { maxBuffer: 64 << 20 });
  const samples = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.byteLength >> 1);
  const hop = 400;
  const rms: number[] = [];
  for (let i = 0; i < samples.length; i += hop) {
    let s = 0;
    const n = Math.min(hop, samples.length - i);
    for (let j = 0; j < n; j++) s += samples[i + j]! ** 2;
    rms.push(Math.sqrt(s / n));
  }
  const peak = Math.max(1, ...rms);
  const env = rms.map((r) => Math.min(9, Math.round((r / peak) * 12))).join('');
  index[key] = [Math.round((samples.length / 8000) * 1000), env];
}
rmSync(tmp, { recursive: true, force: true });

// recordings of lines that are gone
let removed = 0;
for (const f of readdirSync(OUT))
  if (f.endsWith('.mp3') && !index[f.slice(0, -4)]) {
    unlinkSync(join(OUT, f));
    removed++;
  }
writeFileSync(INDEX, `${JSON.stringify(index)}\n`);
const ms = Object.values(index).reduce((n, [d]) => n + d, 0);
const bytes = readdirSync(OUT).reduce((n, f) => n + readFileSync(join(OUT, f)).length, 0);
console.log(`${Object.keys(index).length} lines (${made} new, ${removed} removed), ${(ms / 60000).toFixed(1)} min, ${(bytes / 1e6).toFixed(2)} MB`);
