import { describe, expect, it } from 'vitest';
import { compose, placed, TOP, type Doll } from '../src/art/dolls/model.ts';
import ash from '../src/art/dolls/ash.json';
import did from '../src/art/dolls/did.json';
import jor from '../src/art/dolls/jor.json';
import index from '../src/audio/voices.json';
import { lineKey, spokenText } from '../src/audio/voiceKey.ts';
import book from '../content/islands.json';
import { CHAPTER_CARDS, DIDDY_LETTERS, FINALE, OUTROS } from '../src/story/text.ts';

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
  const idx = index as unknown as Record<string, [number, string]>;
  it('names a line by its words, whatever the quotes, spaces and gold markers', () => {
    expect(spokenText('« Elle les retrouvera,  dit-il. »')).toBe('Elle les retrouvera, dit-il.');
    expect(lineKey('jorren', 'le [[grimoire]] l’attendait')).toBe(lineKey('jorren', "le grimoire l'attendait"));
    expect(lineKey('jorren', 'Oui.')).not.toBe(lineKey('ashael', 'Oui.'));
  });
  it('has a recording for every scripted line (after a text change: npm run voices)', () => {
    const missing: string[] = [];
    const need = (who: 'jorren' | 'ashael' | 'diddy', text: string) => !idx[lineKey(who, text)] && missing.push(`${who}: ${text.slice(0, 50)}`);
    for (const isl of (book as { islands: { words: { hint?: string; fragment?: string }[] }[] }).islands)
      for (const w of isl.words) {
        if (w.hint) need('diddy', w.hint);
        if (w.fragment) need('ashael', w.fragment);
      }
    for (const c of Object.values(CHAPTER_CARDS)) for (const l of c.lines) need('ashael', l);
    for (const o of Object.values(OUTROS)) for (const b of o.beats) need(b.voice ?? 'ashael', b.text);
    for (const f of FINALE) need('jorren', f.text);
    for (const l of Object.values(DIDDY_LETTERS)) for (const t of l) need('diddy', t);
    expect(missing).toEqual([]);
  });
});
