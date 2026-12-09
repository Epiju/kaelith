import { describe, expect, it } from 'vitest';
import { compose, placed, TOP, type Doll } from '../src/art/dolls/model.ts';
import ash from '../src/art/dolls/ash.json';
import did from '../src/art/dolls/did.json';
import jor from '../src/art/dolls/jor.json';
import { gist, song, syllables, type Speaker } from '../src/audio/voice.ts';
import book from '../content/islands.json';
import { CHAPTER_CARDS, CHRISTMAS, DIDDY_LETTERS, FINALE, OUTROS, PROLOGUE } from '../src/story/text.ts';

const DOLLS = [jor, ash, did] as unknown as Doll[];

describe('the heroes as dolls', () => {
  it('every pose uses pieces that exist, and every variant replaces a real piece', () => {
    for (const d of DOLLS) {
      for (const [name, p] of Object.entries(d.pieces)) if (p.of) expect(d.pieces[p.of], `${d.id}: ${name} replaces ${p.of}`).toBeDefined();
      for (const [pose, spec] of Object.entries(d.poses)) {
        for (const [slot, name] of Object.entries(spec.swap ?? {})) {
          expect(d.pieces[slot], `${d.id} ${pose}: slot ${slot}`).toBeDefined();
          expect(d.pieces[name], `${d.id} ${pose}: piece ${name}`).toBeDefined();
        }
        for (const name of Object.keys(spec.move ?? {})) expect(d.pieces[name], `${d.id} ${pose}: moves ${name}`).toBeDefined();
      }
    }
  });
  it('every pose fits its frame: same size, feet on the bottom row, nothing cut off at the top', () => {
    for (const d of DOLLS)
      for (const pose of Object.keys(d.poses)) {
        const rows = compose(d, pose);
        expect(rows.length).toBe(d.h + TOP);
        expect(rows.every((r) => r.length === d.w)).toBe(true);
        expect(/[^.]/.test(rows[rows.length - 1]!), `${d.id} ${pose}: feet`).toBe(true);
        for (const { p, dy, name } of placed(d, pose)) expect(p.y + dy + TOP, `${d.id} ${pose}: ${name} above the frame`).toBeGreaterThanOrEqual(0);
      }
  });
  it('walks, talks and blinks', () => {
    for (const d of DOLLS) for (const pose of ['stepL', 'stepR', 'talk', 'blink']) expect(d.poses[pose], `${d.id} ${pose}`).toBeDefined();
  });
});

describe('the voices', () => {
  /** every line the heroes say, with who says it */
  const lines: [Speaker, string][] = [];
  for (const isl of (book as { islands: { words: { hint?: string; fragment?: string }[] }[] }).islands)
    for (const w of isl.words) {
      if (w.hint) lines.push(['diddy', w.hint]);
      if (w.fragment) lines.push(['ashael', w.fragment]);
    }
  for (const c of Object.values(CHAPTER_CARDS)) for (const l of c.lines) lines.push(['ashael', l]);
  for (const o of Object.values(OUTROS)) for (const b of o.beats) lines.push([b.voice ?? 'ashael', b.text]);
  for (const f of FINALE) lines.push(['jorren', f.text]);
  for (const l of Object.values(DIDDY_LETTERS)) for (const t of l) lines.push(['diddy', t]);
  for (const L of [PROLOGUE, CHRISTMAS]) for (const t of [L.greeting, ...L.lines, L.signature]) lines.push(['jorren', t]);

  it('hears French syllables, word ends and phrase ends', () => {
    const s = syllables('Joyeux Noël, mon amour ?');
    expect(s.map((x) => x.v).join(' ')).toBe('a eu o è on a ou');
    expect(s.filter((x) => x.wordEnd).length).toBe(4);
    expect(s.map((x) => x.stop ?? '').join('')).toBe(',?');
  });
  it('sings every line on a cheerful scale, never too low nor shrill, and the same way every time', () => {
    const G = [0, 2, 4, 7, 9];
    for (const [who, text] of lines) {
      const { notes } = song(who, text);
      expect(notes.length, text).toBeGreaterThan(0);
      for (const n of notes) {
        const semis = Math.round(12 * Math.log2(n.f / 196));
        expect(G, `${who} ${n.f.toFixed(0)} Hz in "${text.slice(0, 30)}"`).toContain(((semis % 12) + 12) % 12);
        expect(n.f).toBeGreaterThanOrEqual(150);
        expect(n.f).toBeLessThanOrEqual(1200);
      }
      expect(song(who, text)).toEqual(song(who, text));
    }
  });
  it('says the gist of a line, not the whole page: a second or two at most', () => {
    for (const [who, text] of lines) {
      const { total } = song(who, text);
      expect(total, text.slice(0, 40)).toBeLessThan(2.2);
    }
  });
  it('keeps short lines whole, and a long line its tune: a question still rises at the end', () => {
    expect(song('jorren', 'Par ma barbe de trois jours !').notes.length).toBe(6);
    const g = gist(syllables('Elle était dans la serviette du bain, elle sent un peu le soufre, tu crois que je peux la garder ?'), 9);
    expect(g.length).toBeLessThanOrEqual(9);
    expect(g[g.length - 1]!.stop).toBe('?');
  });
});
