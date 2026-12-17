import { describe, it, expect } from 'vitest';
import { BADGES, freshBadges, islandStars, starsFor, totalStars, MAX_STARS } from '../src/game/badges.ts';
import { resetSave, withStats, type Save } from '../src/engine/progress.ts';
import { KEY_ROWS } from '../src/ui/prefs.ts';

describe('on-screen keyboards', () => {
  for (const [name, rows] of Object.entries(KEY_ROWS)) {
    it(`${name} has every letter exactly once`, () => {
      expect(rows[0]).toMatch(new RegExp('^' + name, 'i'));
      expect([...rows.join('')].sort().join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
    });
  }
});

const isl = (revealed: number, done = true) => ({ entries: [], revealed: Array.from({ length: revealed }, (_, i) => i), doneAt: done ? 'x' : undefined });

describe('stars', () => {
  it('gives three without help, two with a little, one with more', () => {
    expect([0, 1, 2, 3, 9].map(starsFor)).toEqual([3, 2, 2, 1, 1]);
  });
  it('counts nothing until an island is finished', () => {
    const s: Save = { islands: { tapis: isl(0, false), perles: isl(1) } };
    expect(islandStars(s, 'tapis')).toBe(0);
    expect(islandStars(s, 'perles')).toBe(2);
    expect(totalStars(s)).toBe(2);
  });
});

describe('badges', () => {
  it('has eighteen, with unique ids', () => {
    expect(BADGES).toHaveLength(18);
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(18);
  });
  it('awards from the save, and only once', () => {
    let s: Save = withStats({ islands: {} }, () => ({ words: 1, bestCombo: 3 }));
    expect(freshBadges(s).map((b) => b.id)).toEqual(['first', 'fairy']);
    s = { ...s, badges: { first: 'd', fairy: 'd' } };
    expect(freshBadges(s)).toEqual([]);
  });
  it('gives the constellation for all eighteen stars of the six islands', () => {
    const all = ['brume', 'tapis', 'perles', 'grimoire', 'chardons', 'enfers'];
    const s = withStats({ islands: Object.fromEntries(all.map((id) => [id, isl(0)])) }, () => ({ unassisted: true }));
    expect(MAX_STARS).toBe(18);
    expect(totalStars(s)).toBe(MAX_STARS);
    expect(freshBadges(s).map((b) => b.id)).toEqual(['nowand', ...all, 'stars']);
  });
  it('keeps the souvenirs when the voyage starts again', () => {
    const s: Save = { islands: { tapis: isl(0) }, seen: ['opening', 'prologue', 'tapis'], badges: { tapis: 'd' }, stats: withStats({ islands: {} }, () => ({ pets: 4 })).stats };
    const r = resetSave(s);
    expect(r.islands).toEqual({});
    expect(r.seen).toEqual(['opening']);
    expect(r.badges).toEqual({ tapis: 'd' });
    expect(r.stats?.pets).toBe(4);
  });
});

describe('share', () => {
  it('writes one line of stars per island, then the totals', async () => {
    const { shareText } = await import('../src/game/share.ts');
    const { ISLANDS } = await import('../src/data.ts');
    const s: Save = withStats({ islands: { brume: isl(0), tapis: isl(3) }, badges: { first: 'd' } }, () => ({ bestCombo: 4 }));
    const lines = shareText(s, ISLANDS, 'Titre').split('\n');
    expect(lines[0]).toBe('Titre');
    expect(lines[2]).toBe(`★★★  ${ISLANDS[0]!.name}`);
    expect(lines[3]).toBe(`★☆☆  ${ISLANDS[1]!.name}`);
    expect(lines[4]).toBe(`☆☆☆  ${ISLANDS[2]!.name} (en cours)`);
    expect(lines[ISLANDS.length + 3]).toBe(`4/18 étoiles · 1/18 badges brodés · combo ×4`);
  });
});

describe('travel codes', () => {
  it('every voyage has its own two words, and they read back', async () => {
    const { CODE_WORDS, travelCode, readCode } = await import('../src/game/passcode.ts');
    const { ISLANDS } = await import('../src/data.ts');
    expect(new Set(CODE_WORDS).size).toBe(CODE_WORDS.length);
    const { MINI } = await import('../src/game/mini.ts');
    const answers = new Set([...ISLANDS, MINI].flatMap(({ puzzle }) => puzzle.words.map(w => w.answer)));
    expect(CODE_WORDS.filter(word => answers.has(word))).toEqual([]);
    const seen = new Set<string>();
    // every number of islands done, every way of getting their stars
    for (let k = 1; k <= ISLANDS.length; k++) {
      for (let n = 0; n < 3 ** k; n++) {
        const stars = Array.from({ length: k }, (_, i) => (Math.floor(n / 3 ** i) % 3) + 1);
        const s: Save = { islands: Object.fromEntries(ISLANDS.slice(0, k).map((x, i) => [x.id, isl(stars[i] === 3 ? 0 : stars[i] === 2 ? 1 : 3)])) };
        const code = travelCode(s, ISLANDS)!;
        expect(seen.has(code)).toBe(false);
        seen.add(code);
        expect(readCode(code, ISLANDS.length)).toEqual(stars);
        // Codes from both earlier vocabularies retain the same stars.
        const old = code.replaceAll('BRIOCHE', 'BISCUIT');
        expect(readCode(old, ISLANDS.length)).toEqual(stars);
        expect(readCode(old.replaceAll('FLOCON', 'MIEL'), ISLANDS.length)).toEqual(stars);
        expect(readCode(code.replaceAll('FLOCON', 'MIEL'), ISLANDS.length)).toEqual(stars);
      }
    }
    expect(seen.size).toBe(1092);
  });
  it('reads codes typed any old way, and refuses the wrong ones', async () => {
    const { readCode } = await import('../src/game/passcode.ts');
    expect(readCode('  miel -  neige ', 6)).toEqual([2]);
    expect(readCode('Cerise · Fougère', 6)).not.toBeNull();
    expect(readCode('miel', 6)).toBeNull();
    expect(readCode('miel chat', 6)).toBeNull();
    expect(readCode('orTIE ortie', 6)).toBeNull(); // past the last voyage
  });
  it('has no code before the first island, and brings a voyage back with its stars', async () => {
    const { travelCode, readCode, applyCode } = await import('../src/game/passcode.ts');
    const { ISLANDS } = await import('../src/data.ts');
    expect(travelCode({ islands: {} }, ISLANDS)).toBeNull();
    const from: Save = { islands: { brume: isl(0), tapis: isl(1), perles: isl(5) } };
    const stars = readCode(travelCode(from, ISLANDS)!, ISLANDS.length)!;
    expect(stars).toEqual([3, 2, 1]);
    const back = applyCode({ islands: {}, badges: { first: 'd' } }, ISLANDS, stars);
    expect(ISLANDS.map((x) => islandStars(back, x.id))).toEqual([3, 2, 1, 0, 0, 0]);
    expect(back.badges).toEqual({ first: 'd' });
    expect(back.seen).toContain('prologue');
    const { isComplete, initialState } = await import('../src/engine/puzzle.ts');
    expect(isComplete(ISLANDS[1]!.puzzle, initialState(ISLANDS[1]!.puzzle, back.islands.tapis))).toBe(true);
  });
});

describe('travel codes merge', () => {
  it('never takes away stars or islands this device already has', async () => {
    const { applyCode } = await import('../src/game/passcode.ts');
    const { ISLANDS } = await import('../src/data.ts');
    const here: Save = { islands: { brume: isl(0), tapis: isl(0), perles: isl(0) } };
    const back = applyCode(here, ISLANDS, [1, 2]);
    expect(ISLANDS.slice(0, 3).map((x) => islandStars(back, x.id))).toEqual([3, 3, 3]);
    const more = applyCode({ islands: { brume: isl(5) } }, ISLANDS, [3]);
    expect(islandStars(more, 'brume')).toBe(3);
  });
});

describe('the gold thread', () => {
  it('finds its letter in every grid, in the islands’ order', async () => {
    const { ISLANDS } = await import('../src/data.ts');
    const { GOLD_WORD, GOLD_SHOWN, goldCell } = await import('../src/game/gold.ts');
    expect(GOLD_WORD.length).toBe(ISLANDS.length);
    expect(GOLD_SHOWN.normalize('NFD').replace(/[̀-ͯ]/g, '')).toBe(GOLD_WORD);
    ISLANDS.forEach((isl, i) => {
      const at = goldCell(isl.puzzle, i);
      expect(at, isl.id).not.toBeNull();
      expect(isl.puzzle.cells[at!]!.solution).toBe(GOLD_WORD[i]);
    });
  });
  it('fills the sampler as the islands are finished', async () => {
    const { goldLetters } = await import('../src/game/gold.ts');
    expect(goldLetters([true, false, true, false, false, false])).toEqual(['É', null, 'O', null, null, null]);
  });
});

describe('saves made on an older version of a grid', () => {
  it('keep a finished island finished, with its stars, and restart an unfinished one', async () => {
    const { ISLANDS } = await import('../src/data.ts');
    const { fitSaves, fitsGrid, gridSig } = await import('../src/engine/regrid.ts');
    const { initialState, isComplete } = await import('../src/engine/puzzle.ts');
    const { islandStars } = await import('../src/game/badges.ts');
    const [a, b] = ISLANDS;
    // letters of another grid's size: they do not belong here
    const old = Array.from({ length: a!.puzzle.cells.length + 9 }, () => 'Z');
    const save = {
      islands: {
        [a!.id]: { entries: old, revealed: [0, 1], doneAt: 'hier' },
        [b!.id]: { entries: old, revealed: [] },
      },
    };
    const fitted = fitSaves(save, ISLANDS);
    const done = fitted.islands[a!.id]!;
    expect(done.doneAt).toBe('hier');
    expect(isComplete(a!.puzzle, initialState(a!.puzzle, done))).toBe(true);
    expect(islandStars(fitted, a!.id)).toBe(islandStars(save, a!.id));
    expect(fitted.islands[b!.id]!.entries).toEqual(b!.puzzle.cells.map(() => ''));
    expect(fitted.islands[b!.id]!.grid).toBe(gridSig(b!.puzzle));
    // a save that belongs to its grid is left alone
    expect(fitsGrid(a!.puzzle, done)).toBe(true);
    expect(fitSaves(fitted, ISLANDS)).toBe(fitted);
  });
  it('the fingerprint changes with the grid and does not spell the answers', async () => {
    const { ISLANDS } = await import('../src/data.ts');
    const { gridSig } = await import('../src/engine/regrid.ts');
    const sigs = ISLANDS.map((i) => gridSig(i.puzzle));
    expect(new Set(sigs).size).toBe(ISLANDS.length);
    for (const s of sigs) expect(s.length).toBeLessThan(10);
  });
});

describe('chapter 11', () => {
  it('stitches in gold only words she found in the grids', async () => {
    const { FINALE } = await import('../src/story/text.ts');
    const data = (await import('../src/data/puzzles.json')).default as { islands: { puzzle: { words: { display: string }[] } }[] };
    const { decode } = await import('../src/engine/codec.ts');
    const { normalizeAnswer } = await import('../src/engine/normalize.ts');
    const answers = new Set(data.islands.flatMap((i) => i.puzzle.words.map((w) => normalizeAnswer(decode(w.display)))));
    const marked = FINALE.flatMap((p) => [...p.text.matchAll(/\[\[(.+?)\]\]/g)].map((m) => normalizeAnswer(m[1]!)));
    expect(marked.length).toBeGreaterThan(20);
    for (const w of marked) expect(answers.has(w) || answers.has(w.replace(/[SX]$/, ''))).toBe(true);
  });
});

describe('a grid started over', () => {
  it('leaves the island finished, with its best stars', async () => {
    const { withIsland } = await import('../src/engine/progress.ts');
    const st = (revealed: number[], entries: string[] = ['A']) => ({ entries, revealed, cursor: 0, dir: 'across' as const, solved: [], wrong: null });
    let save: Save = { islands: {} };
    save = withIsland(save, 'brume', st([1]), true); // finished with one letter given: two stars
    expect(islandStars(save, 'brume')).toBe(2);
    save = withIsland(save, 'brume', st([], ['']), false); // started over: empty, not finished this round
    expect(save.islands.brume!.doneAt).toBeTruthy();
    expect(islandStars(save, 'brume')).toBe(2);
    save = withIsland(save, 'brume', st([]), true); // finished again, no help: three
    expect(islandStars(save, 'brume')).toBe(3);
    save = withIsland(save, 'brume', st([1, 2, 3]), true); // a worse round never takes stars away
    expect(islandStars(save, 'brume')).toBe(3);
  });
  it('keeps the stars of an island finished before stars were remembered', async () => {
    const { withIsland } = await import('../src/engine/progress.ts');
    let save: Save = { islands: { tapis: { entries: ['A'], revealed: [1, 2, 3], doneAt: 'x' } } };
    save = withIsland(save, 'tapis', { entries: [''], revealed: [], cursor: 0, dir: 'across', solved: [], wrong: null }, false);
    expect(islandStars(save, 'tapis')).toBe(1);
  });
});

describe('round history', () => {
  it('requires an actual unassisted finish, even after a restart, reload or import', async () => {
    const { withIsland, loadSave } = await import('../src/engine/progress.ts');
    const { applyCode } = await import('../src/game/passcode.ts');
    const { ISLANDS } = await import('../src/data.ts');
    const { initialState } = await import('../src/engine/puzzle.ts');
    const { id, puzzle } = ISLANDS[0]!;
    const entries = puzzle.cells.map(c => c?.solution ?? '');
    const hasBadge = (s: Save) => freshBadges(s).some(b => b.id === 'nowand');
    expect(hasBadge(applyCode({ islands: {} }, ISLANDS, [3]))).toBe(false);
    const complete = initialState(puzzle, { entries });
    const assisted = withIsland({ islands: {} }, id, { ...complete, revealed: [12] }, true, puzzle);
    let save = withIsland(assisted, id, initialState(puzzle), false, puzzle);
    expect(hasBadge(save)).toBe(false);
    expect(islandStars(save, id)).toBe(2);
    save = withIsland(save, id, { ...initialState(puzzle), usedClue: true }, false, puzzle);
    const restored = initialState(puzzle, loadSave(JSON.stringify(save)).islands[id]);
    save = withIsland(save, id, { ...complete, usedClue: restored.usedClue }, true, puzzle);
    expect(islandStars(save, id)).toBe(3);
    expect(hasBadge(save)).toBe(false);
    save = withIsland(save, id, initialState(puzzle), false, puzzle);
    expect(hasBadge(save)).toBe(false);
    save = withIsland(save, id, complete, true, puzzle);
    expect(hasBadge(save)).toBe(true);
    expect(hasBadge(withIsland(save, id, initialState(puzzle), false, puzzle))).toBe(true);
  });

  it('keeps words discovered before a restart, including older saves without a notebook', async () => {
    const { ISLANDS } = await import('../src/data.ts');
    const { initialState } = await import('../src/engine/puzzle.ts');
    const { withIsland } = await import('../src/engine/progress.ts');
    const { id, puzzle } = ISLANDS[0]!;
    const [one, two] = puzzle.words;
    const entries = puzzle.cells.map(c => c && one!.cells.includes(c.index) ? c.solution : '');
    const legacy: Save = { islands: { [id]: { entries, revealed: [] } } };
    const restarted = withIsland(legacy, id, initialState(puzzle), false, puzzle);
    expect(restarted.islands[id]!.found).toEqual([one!.id]);
    expect(restarted.islands[id]!.lastFound).toEqual(one!.id);
    const next = withIsland(restarted, id, { ...initialState(puzzle), solved: [two!.id] }, false, puzzle);
    expect(next.islands[id]!.found).toEqual([one!.id, two!.id]);
    expect(next.islands[id]!.lastFound).toEqual(two!.id);
  });

  it('remembers discovery order independently of grid order, including repeat solves', async () => {
    const { ISLANDS } = await import('../src/data.ts');
    const { initialState } = await import('../src/engine/puzzle.ts');
    const { withIsland, loadSave } = await import('../src/engine/progress.ts');
    const { id, puzzle } = ISLANDS[0]!;
    const [one, two] = puzzle.words;
    let save: Save = { islands: {} };
    const play = (...solved: string[]) => {
      const entries = puzzle.cells.map(c => c && solved.some(key => puzzle.wordById.get(key)!.cells.includes(c.index)) ? c.solution : '');
      save = withIsland(save, id, initialState(puzzle, { entries }), false, puzzle);
      return loadSave(JSON.stringify(save)).islands[id]!.lastFound;
    };
    expect(play(two!.id)).toBe(two!.id);
    expect(play(one!.id, two!.id)).toBe(one!.id);
    expect(play()).toBe(one!.id);
    expect(play(two!.id)).toBe(two!.id);
  });

  it('starting a new voyage removes the bookmark', () => {
    expect(resetSave({ islands: {}, finalePage: 9 }).finalePage).toBeUndefined();
  });
});
