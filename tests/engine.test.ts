import { describe, it, expect } from 'vitest';
import { normalizeAnswer, normalizeKey, enumeration, wordBreaks } from '../src/engine/normalize.ts';
import { generateLayout, type Layout } from '../src/engine/layout.ts';
import {
  buildPuzzle,
  initialState,
  typeLetter,
  backspace,
  selectCell,
  revealLetter,
  gotoWord,
  selectWord,
  currentWord,
  isComplete,
} from '../src/engine/puzzle.ts';
import { encode, decode } from '../src/engine/codec.ts';
import data from '../src/data/puzzles.json';
import { MINI } from '../src/game/mini.ts';
import { ISLANDS } from '../src/data.ts';

describe('typing across solved crossings', () => {
  for (const { id, puzzle: pz } of ISLANDS) {
    it(`accepts every whole answer on ${id} without spilling into the next one`, () => {
      let st = initialState(pz);
      for (const word of pz.words) {
        expect(currentWord(pz, st).id).toBe(word.id);
        const expected = [...st.entries];
        for (const i of word.cells) expected[i] = pz.cells[i]!.solution;
        for (const ch of word.answer) st = typeLetter(pz, st, ch);
        expect(st.entries, word.answer).toEqual(expected);
        expect(st.solved).toContain(word.id);
      }
      expect(isComplete(pz, st)).toBe(true);
    });
  }

  for (const { id, puzzle: pz } of [...ISLANDS, MINI]) {
    it(`accepts whole answers in reverse order after reopening ${id}`, () => {
      let state = initialState(pz);
      for (const word of [...pz.words].reverse()) {
        if (state.solved.includes(word.id)) continue;
        state = selectWord(pz, initialState(pz, state), word.id);
        const expected = [...state.entries];
        for (const index of word.cells) expected[index] = pz.cells[index]!.solution;
        for (const letter of word.answer) state = typeLetter(pz, state, letter);
        expect(state.entries, word.id).toEqual(expected);
        expect(state.solved).toContain(word.id);
      }
      expect(isComplete(pz, state)).toBe(true);
    });
  }

  it('allows skipping the last crossing and cancels the echo after explicit navigation', () => {
    const pz = ISLANDS[0]!.puzzle;
    const pick = (answer: string) => pz.words.find((w) => w.answer === answer)!;
    let st = selectWord(pz, initialState(pz), pick('CRISTAL').id);
    for (const ch of 'CRISTAL') st = typeLetter(pz, st, ch);
    st = selectWord(pz, st, pick('VENT').id);
    for (const ch of 'VEN') st = typeLetter(pz, st, ch);
    expect(currentWord(pz, st).answer).toBe('PLUME');
    expect(typeLetter(pz, st, 'T').entries).toEqual(st.entries);
    expect(typeLetter(pz, st, 'P').entries[st.cursor]).toBe('P');
    const explicit = selectWord(pz, st, pick('PLUME').id);
    expect(typeLetter(pz, explicit, 'T').entries[st.cursor]).toBe('T');
  });
});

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

  it('a tap on the word being played swaps to the word crossing it there, and back', () => {
    let st = initialState(pz); // playing CRISTAL, across
    expect(st.dir).toBe('across');
    st = selectCell(pz, st, 3); // its S, where SAFRAN crosses
    expect(st.dir).toBe('down');
    expect(st.cursor).toBe(3);
    st = selectCell(pz, st, 3);
    expect(st.dir).toBe('across');
    st = selectCell(pz, st, 1); // a square of CRISTAL that nothing crosses: just moves there
    expect(st.dir).toBe('across');
    expect(st.cursor).toBe(1);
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

  it('a hint on a right letter reveals the next wrong one, and only counts when it does', () => {
    let st = initialState(pz);
    st = typeLetter(pz, st, 'C'); // C is right, cursor moves to R
    st = { ...st, cursor: 0 }; // back on the right C, still playing CRISTAL
    const hinted = revealLetter(pz, st, () => 0);
    expect(hinted.revealed).toEqual([1]);
    expect(hinted.entries[1]).toBe('R');
    expect(hinted.cursor).toBe(2); // ready for the next letter
    let done = st;
    for (const ch of 'CRISTAL') done = typeLetter(pz, { ...done }, ch);
    done = selectCell(pz, { ...done, cursor: 0, dir: 'across' }, 0);
    expect(revealLetter(pz, { ...done, dir: 'across' })).toEqual({ ...done, dir: 'across' });
  });

  it('a hint picks any letter not yet right, and leaves the cursor on its open square', () => {
    const st = initialState(pz); // on the C of CRISTAL, everything empty
    const last = revealLetter(pz, st, () => 0.999);
    expect(last.revealed).toEqual([6]); // the L, the last of the seven
    expect(last.entries[6]).toBe('L');
    expect(last.cursor).toBe(st.cursor); // she was about to type the C: it is still hers to type
    const seen = new Set<number>();
    for (let k = 0; k < 40; k++) seen.add(revealLetter(pz, st).revealed[0]!);
    expect(seen.size).toBeGreaterThan(2); // not always the same square
    for (const i of seen) expect(pz.wordById.get('1a')?.cells ?? [0, 1, 2, 3, 4, 5, 6]).toContain(i);
  });

  it('a word can be typed whole over the letters already there, or only what is missing', () => {
    let st = initialState(pz);
    st = selectWord(pz, st, 'cafe');
    for (const ch of 'CAFE') st = typeLetter(pz, st, ch); // the C of CRISTAL is now there
    st = selectWord(pz, st, 'cristal');
    expect(st.cursor).toBe(1); // on the R, the C passed over
    st = typeLetter(pz, st, 'C'); // typed over the C: nothing moves
    expect(st.cursor).toBe(1);
    expect(st.echo).toBe(0);
    for (const ch of 'RISTAL') st = typeLetter(pz, st, ch);
    expect(st.solved).toContain('cristal');
    // SAFRAN, its S already there from CRISTAL: the whole word...
    let whole = selectWord(pz, st, 'safran');
    for (const ch of 'SAFRAN') whole = typeLetter(pz, whole, ch);
    expect(whole.solved).toContain('safran');
    // ...or only the missing letters
    let missing = selectWord(pz, st, 'safran');
    for (const ch of 'AFRAN') missing = typeLetter(pz, missing, ch);
    expect(missing.solved).toContain('safran');
  });

  it('a letter already there is passed over in the middle of a word too', () => {
    let st = initialState(pz);
    for (const ch of 'CRISTAL') st = typeLetter(pz, st, ch);
    st = selectWord(pz, st, 'cafe'); // C locked, cursor on the A
    st = typeLetter(pz, st, 'C');
    st = typeLetter(pz, st, 'A');
    expect(st.entries[7]).toBe('A');
    expect(st.cursor).toBe(14); // on to the F
  });

  it('a letter typed on a locked square goes in the next free one', () => {
    let st = initialState(pz);
    for (const ch of 'CRISTAL') st = typeLetter(pz, st, ch);
    st = selectCell(pz, st, 3); // the S of SAFRAN, locked by CRISTAL (still going down, as in CAFE)
    expect(currentWord(pz, st).id).toBe('safran');
    st = typeLetter(pz, st, 'A');
    expect(st.entries[3]).toBe('S');
    expect(st.entries[10]).toBe('A');
  });

  it('backspace steps over locked letters', () => {
    let st = initialState(pz);
    for (const ch of 'CRISTAL') st = typeLetter(pz, st, ch);
    st = { ...st, cursor: 10, dir: 'down' };
    st = typeLetter(pz, st, 'A');
    st = backspace(pz, st); // cursor on the empty F: erases the A
    expect(st.entries[10]).toBe('');
    st = backspace(pz, st); // nothing left to erase above: stays
    expect(st.entries[3]).toBe('S');
  });

  it('a clue picked from the list goes to its first empty square', () => {
    let st = initialState(pz);
    for (const ch of 'CRISTAL') st = typeLetter(pz, st, ch);
    st = selectWord(pz, st, 'safran');
    expect(st.dir).toBe('down');
    expect(st.cursor).toBe(10); // the S is already there, from CRISTAL
    expect(selectWord(pz, st, 'nope')).toBe(st);
  });

  it('restores a saved game', () => {
    let st = initialState(pz);
    for (const ch of 'CRISTAL') st = typeLetter(pz, st, ch);
    const again = initialState(pz, { entries: st.entries, revealed: [] });
    expect(again.solved).toEqual(['cristal']);
    expect(currentWord(pz, again).id).toBe('cafe');
  });
});

describe('word breaks in the grid', () => {
  it('finds where an answer of several words breaks, counted in grid letters', () => {
    expect(wordBreaks('Moi aussi')).toEqual([{ at: 2, kind: 'space' }]);
    expect(wordBreaks('Arc-en-ciel')).toEqual([
      { at: 2, kind: 'hyphen' },
      { at: 4, kind: 'hyphen' },
    ]);
    expect(wordBreaks('Latté doré')).toEqual([{ at: 4, kind: 'space' }]);
    expect(wordBreaks('Aujourd’hui')).toEqual([]);
    expect(wordBreaks('Parchemin')).toEqual([]);
  });
});

describe('resuming and retyping real answers', () => {
  for (const { id, puzzle } of [...ISLANDS, MINI]) {
    it(`${id} accepts whole answers and gaps after every correct prefix and crossing combination`, () => {
      for (const w of puzzle.words) {
        const crossings = w.cells.filter(i => puzzle.cells[i]!.across && puzzle.cells[i]!.down);
        for (let mask = 0; mask < 2 ** crossings.length; mask++) {
          const before = initialState(puzzle);
          crossings.forEach((cell, n) => {
            if (mask & (1 << n)) before.entries[cell] = puzzle.cells[cell]!.solution;
          });
          const expected = [...before.entries];
          for (const i of w.cells) expected[i] = puzzle.cells[i]!.solution;
          // Include every partial answer, even when no crossing is filled.
          for (const cell of w.cells) {
            if (before.entries[cell]) continue;
            const gaps = w.cells.filter(i => !before.entries[i]).map(i => expected[i]).join('');
            for (const keys of [gaps, w.answer]) {
              let state = selectWord(puzzle, initialState(puzzle, before), w.id);
              for (const key of keys) state = typeLetter(puzzle, state, key);
              // Comparing the entire board also catches spill into the next clue.
              const label = w.answer + ' missing ' + gaps + ' typed ' + keys;
              expect(state.entries, label).toEqual(expected);
              expect(state.solved, label).toContain(w.id);
            }
            before.entries[cell] = expected[cell]!;
          }
        }
      }
    });

    it(`${id} can correct a partial guess by retyping from the start`, () => {
      for (const w of puzzle.words) {
        for (let i = 0; i < w.answer.length - 1; i++) {
          let state = selectWord(puzzle, initialState(puzzle), w.id);
          const guess = w.answer.slice(0, i) + (w.answer[i] === 'X' ? 'Z' : 'X');
          for (const key of guess) state = typeLetter(puzzle, state, key);
          state = selectWord(puzzle, initialState(puzzle, state), w.id);
          for (const key of w.answer) state = typeLetter(puzzle, state, key);
          expect(state.solved, w.answer + ' after ' + guess).toContain(w.id);
          expect(state.entries.filter(Boolean)).toHaveLength(w.cells.length);
        }
      }
    });
  }
});
