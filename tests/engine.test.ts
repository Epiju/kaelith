import { describe, it, expect } from 'vitest';
import { normalizeAnswer, normalizeKey, enumeration } from '../src/engine/normalize.ts';
import { generateLayout, type Layout } from '../src/engine/layout.ts';
import {
  buildPuzzle,
  initialState,
  typeLetter,
  backspace,
  selectCell,
  revealLetter,
  gotoWord,
  currentWord,
  isComplete,
} from '../src/engine/puzzle.ts';
import { encode, decode } from '../src/engine/codec.ts';
import data from '../src/data/puzzles.json';

describe('normalize', () => {
  it('drops accents, cedillas, spaces and splits ligatures', () => {
    expect(normalizeAnswer('Latté doré')).toBe('LATTEDORE');
    expect(normalizeAnswer('cœur')).toBe('COEUR');
    expect(normalizeAnswer('Ça va')).toBe('CAVA');
    expect(normalizeAnswer('arc-en-ciel')).toBe('ARCENCIEL');
    expect(normalizeAnswer('Ashaël')).toBe('ASHAEL');
  });
  it('maps typed keys to letters', () => {
    expect(normalizeKey('é')).toBe('E');
    expect(normalizeKey('a')).toBe('A');
    expect(normalizeKey('1')).toBeNull();
    expect(normalizeKey('Enter')).toBeNull();
  });
  it('prints word lengths', () => {
    expect(enumeration('Latté doré')).toBe('(5, 4)');
    expect(enumeration('Arc-en-ciel')).toBe('(3-2-4)');
    expect(enumeration('Thé')).toBe('(3)');
  });
});

describe('codec', () => {
  it('round-trips accented text', () => {
    for (const s of ['TAPIS', 'Lumière', 'Œuf à la coque']) expect(decode(encode(s))).toBe(s);
    expect(encode('TAPIS')).not.toContain('TAPIS');
  });
});

function grid(l: Layout) {
  const g = new Map<string, string>();
  for (const p of l.placements) {
    for (let i = 0; i < p.answer.length; i++) {
      const r = p.row + (p.dir === 'down' ? i : 0);
      const c = p.col + (p.dir === 'across' ? i : 0);
      const k = `${r},${c}`;
      const prev = g.get(k);
      expect(prev === undefined || prev === p.answer[i]).toBe(true);
      g.set(k, p.answer[i]!);
    }
  }
  return g;
}

/** Every maximal run of letters, across and down, must be one of the words. */
function runs(l: Layout, g: Map<string, string>) {
  const out: string[] = [];
  for (const [dr, dc] of [
    [0, 1],
    [1, 0],
  ] as const) {
    for (let r = 0; r < l.height; r++) {
      for (let c = 0; c < l.width; c++) {
        if (!g.has(`${r},${c}`) || g.has(`${r - dr},${c - dc}`)) continue;
        let s = '';
        let rr = r;
        let cc = c;
        while (g.has(`${rr},${cc}`)) {
          s += g.get(`${rr},${cc}`);
          rr += dr;
          cc += dc;
        }
        if (s.length > 1) out.push(s);
      }
    }
  }
  return out.sort();
}

describe('layout', () => {
  const words = ['TAPIS', 'LATTE', 'BOSSE', 'CRISTAL', 'PARCHEMIN', 'SAFRAN', 'BRUME', 'DIDDY'].map((a, i) => ({
    id: String(i),
    answer: a,
  }));
  const l = generateLayout(words, { maxCols: 9, maxRows: 11 });

  it('fits a phone-width grid', () => {
    expect(l.width).toBeLessThanOrEqual(9);
    expect(l.height).toBeLessThanOrEqual(11);
  });
  it('creates no accidental words', () => {
    expect(runs(l, grid(l))).toEqual(words.map((w) => w.answer).sort());
  });
  it('is deterministic', () => {
    expect(generateLayout(words, { maxCols: 9, maxRows: 11 })).toEqual(l);
  });
  it('connects every word', () => {
    expect(l.crossings).toBeGreaterThanOrEqual(words.length - 1);
  });
  it('says clearly when words cannot cross', () => {
    expect(() => generateLayout([{ id: 'a', answer: 'ABC' }, { id: 'b', answer: 'XYZ' }])).toThrow(/croiser/);
  });
});

describe('shipped puzzles', () => {
  for (const isl of data.islands) {
    it(`${isl.id} has clues for every word and no accidental words`, () => {
      const placements = isl.puzzle.placements.map((p) => ({ ...p, answer: decode(p.answer) })) as Layout['placements'];
      const l: Layout = { width: isl.puzzle.width, height: isl.puzzle.height, placements, crossings: 0 };
      expect(runs(l, grid(l))).toEqual(placements.map((p) => p.answer).sort());
      for (const w of isl.puzzle.words) expect(w.clue.length).toBeGreaterThan(3);
    });
    it(`${isl.id} gives every word its line of the story, scrambled like the answers`, () => {
      for (const w of isl.puzzle.words) {
        const answer = decode(w.display);
        expect(decode(w.fragment).length).toBeGreaterThan(10);
        expect(w.fragment.toLowerCase()).not.toContain(answer.toLowerCase());
      }
    });
  }
});

describe('play', () => {
  // C R I S T A L
  // A . . A . . .
  // F . . F . . .
  // E . . R . . .
  // . . . A . . .
  // . . . N . . .
  const pz = buildPuzzle({
    id: 't',
    width: 7,
    height: 6,
    placements: [
      { id: 'cristal', answer: 'CRISTAL', row: 0, col: 0, dir: 'across' },
      { id: 'cafe', answer: 'CAFE', row: 0, col: 0, dir: 'down' },
      { id: 'safran', answer: 'SAFRAN', row: 0, col: 3, dir: 'down' },
    ],
    words: [
      { id: 'cristal', display: 'Cristal', clue: 'c', enumeration: '(7)' },
      { id: 'cafe', display: 'Café', clue: 'c', enumeration: '(4)' },
      { id: 'safran', display: 'Safran', clue: 's', enumeration: '(6)' },
    ],
  });

  it('numbers cells row by row', () => {
    expect(pz.cells[0]!.number).toBe(1);
    expect(pz.cells[3]!.number).toBe(2);
    expect(pz.words.map((w) => `${w.number}${w.dir[0]}`)).toEqual(['1a', '1d', '2d']);
  });

  it('types along the word and jumps to the next open word', () => {
    let st = initialState(pz);
    expect(currentWord(pz, st).id).toBe('cristal');
    for (const ch of 'CRISTAL') st = typeLetter(pz, st, ch);
    expect(st.solved).toContain('cristal');
    expect(currentWord(pz, st).id).toBe('cafe');
    expect(st.cursor).toBe(7); // the A under the C
  });

  it('flags a wrong full word and keeps solved letters locked', () => {
    let st = initialState(pz);
    for (const ch of 'CRISTAL') st = typeLetter(pz, st, ch);
    st = selectCell(pz, st, 7);
    for (const ch of 'XYZ') st = typeLetter(pz, st, ch);
    expect(st.wrong).toBe('cafe');
    st = backspace(pz, st);
    st = backspace(pz, st);
    st = backspace(pz, st);
    st = backspace(pz, st);
    expect(st.entries[0]).toBe('C'); // the shared C stays, it belongs to a solved word
    expect(st.entries[7]).toBe('');
  });

  it('tapping the selected crossing turns the direction', () => {
    let st = initialState(pz);
    st = selectCell(pz, st, 3);
    expect(st.dir).toBe('across');
    st = selectCell(pz, st, 3);
    expect(st.dir).toBe('down');
  });

  it('reveals a letter and finishes the grid', () => {
    let st = initialState(pz);
    for (const w of pz.words) {
      st = gotoWord(pz, { ...st, cursor: w.cells[0]!, dir: w.dir }, 1);
      st = { ...st, cursor: w.cells[0]!, dir: w.dir };
      for (const i of w.cells) st = revealLetter(pz, { ...st, cursor: i });
    }
    expect(isComplete(pz, st)).toBe(true);
  });

  it('restores a saved game', () => {
    let st = initialState(pz);
    for (const ch of 'CRISTAL') st = typeLetter(pz, st, ch);
    const again = initialState(pz, { entries: st.entries, revealed: [] });
    expect(again.solved).toEqual(['cristal']);
    expect(currentWord(pz, again).id).toBe('cafe');
  });
});
