import { describe, expect, it } from 'vitest';
import { chartOf, DOLLS } from '../src/art/dolls/index.ts';
import { ISLANDS } from '../src/data.ts';
import { currentWord, initialState, isComplete, typeLetter } from '../src/engine/puzzle.ts';
import { gridSig } from '../src/engine/regrid.ts';
import { loadSave, resetSave, saveGrid } from '../src/engine/progress.ts';
import { freshBadges, MAX_STARS, totalStars } from '../src/game/badges.ts';
import { goldCell } from '../src/game/gold.ts';
import { MINI } from '../src/game/mini.ts';
import { applyCode, travelCode } from '../src/game/passcode.ts';
import { decoratedTavern, homeRewards } from '../src/scenes/home.ts';
import { TAVERNE } from '../src/scenes/taverne.ts';
import { christmasDay } from '../src/ui/NightSky.tsx';

describe('the secret crossword', () => {
  const pz = MINI.puzzle;
  it('uses five new answers with valid intersections and no gold letter', () => {
    const main = ISLANDS.flatMap(i => i.puzzle.words.map(w => w.answer));
    expect(pz.words).toHaveLength(5);
    expect(new Set(pz.words.map(w => w.answer)).size).toBe(5);
    for (const word of pz.words) {
      expect(main).not.toContain(word.answer);
      expect(word.clue && word.hint).toBeTruthy();
      expect(word.cells.some(i => pz.cells[i]?.across && pz.cells[i]?.down)).toBe(true);
      expect(word.cells.map(i => pz.cells[i]?.solution).join('')).toBe(word.answer);
    }
    expect(goldCell(pz, -1)).toBeNull();
  });

  it('accepts whole words in order without awarding voyage stars or badges', () => {
    const before = applyCode({ islands: {} }, ISLANDS, [1, 2, 3, 1, 2, 3]);
    let st = initialState(pz);
    for (const word of pz.words) {
      expect(currentWord(pz, st).id).toBe(word.id);
      for (const key of word.answer) st = typeLetter(pz, st, key);
      expect(st.solved).toContain(word.id);
    }
    expect(isComplete(pz, st)).toBe(true);
    const bonus = saveGrid(undefined, st, true, pz);
    const after = loadSave(JSON.stringify({ ...before, bonus }));
    expect(after.bonus?.grid).toBe(gridSig(pz));
    expect(isComplete(pz, initialState(pz, after.bonus))).toBe(true);
    expect(after.islands).toEqual(before.islands);
    expect(travelCode(after, ISLANDS)).toBe(travelCode(before, ISLANDS));
    expect(totalStars(after)).toBe(12);
    expect(MAX_STARS).toBe(18);
    expect(freshBadges(after)).toEqual(freshBadges(before));
    expect(resetSave(after).bonus).toBeUndefined();
  });
});

describe('coming home', () => {
  it('adds exactly one keepsake per island and waits for the delivery and the final page', () => {
    for (let count = 0; count <= ISLANDS.length; count++) {
      const save = applyCode({ islands: {} }, ISLANDS, Array(count).fill(1));
      const home = homeRewards(save);
      expect(home.items.map(x => x.from)).toEqual(ISLANDS.slice(0, count).map(i => i.id));
      expect(home.clothes.jor).toBe(count >= 4 ? 'scarf' : undefined);
      expect(home.clothes.did).toBeUndefined();
      expect(home.sock).toBe(false);
    }
    const delivery = homeRewards({ islands: {}, seen: ['mail-enfers'] });
    expect(delivery.sock).toBe(true);
    expect(delivery.clothes.did).toBeUndefined();
  });

  it('keeps earned decorations across a new voyage but never changes the original film', () => {
    const badges = Object.fromEntries([...ISLANDS.map(i => i.id), 'sock', 'finale'].map(k => [k, 'done']));
    const home = homeRewards(resetSave({ islands: {}, badges }));
    expect(home.clothes).toEqual({ jor: 'scarf', did: 'xmas' });
    expect(home.items).toHaveLength(6);
    expect(decoratedTavern(home).label).toContain('bonnet de Noël');
    expect(TAVERNE.label).not.toContain('bonnet de Noël');
    expect(homeRewards({ islands: {} })).toEqual({ items: [], clothes: {}, sock: false });
  });

  for (const [who, accessory] of [['did', 'xmas'], ['jor', 'scarf']] as const) {
    it(`keeps the ${accessory} in its own cached pose`, () => {
      const original = chartOf(who, 'idle');
      const outfit = chartOf(who, 'idle', false, false, accessory);
      expect(outfit).not.toEqual(original);
      expect(chartOf(who, 'idle')).toBe(original);
      expect(DOLLS[who].off).toContain(accessory);
      expect(chartOf(who, 'idle', false, true, accessory)).toEqual(outfit.map(r => [...r].reverse().join('')));
    });
  }
});

it('snow falls on the two local Christmas dates, including midnight', () => {
  expect(christmasDay(new Date(2026, 11, 23, 23, 59))).toBe(false);
  expect(christmasDay(new Date(2026, 11, 24))).toBe(true);
  expect(christmasDay(new Date(2027, 11, 25, 23, 59))).toBe(true);
  expect(christmasDay(new Date(2026, 11, 26))).toBe(false);
  expect(christmasDay(new Date(2026, 10, 24))).toBe(false);
});
