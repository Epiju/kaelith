/**
 * The gold thread: one cell of each grid is stitched in gold. Finished, each island gives its gold letter to
 * the sampler on the map, and the six letters, in the islands' order, spell a secret word that signs
 * Jorren's Christmas letter. It never stands in the way of anything: it is only there to be noticed.
 *
 * To change the word: six letters, the i-th found somewhere in the i-th island's grid (the test checks it).
 */
import type { Puzzle } from '../engine/puzzle.ts';

/** as the grid spells it (no accents), and as the sampler shows it */
export const GOLD_WORD = 'ETOILE';
export const GOLD_SHOWN = 'ÉTOILE';

/**
 * The gold cell of the i-th island's grid: a cell holding its letter, where two words cross if one does
 * (it is seen from both clues), the one nearest the middle of the grid. Null if the grid lacks the letter.
 */
export function goldCell(pz: Puzzle, i: number): number | null {
  const letter = GOLD_WORD[i];
  if (!letter) return null;
  const cells = pz.cells.filter((c) => c?.solution === letter);
  if (!cells.length) return null;
  const crossing = cells.filter((c) => c!.across && c!.down);
  const pool = crossing.length ? crossing : cells;
  const mid = { r: (pz.height - 1) / 2, c: (pz.width - 1) / 2 };
  const d = (x: (typeof pool)[number]) => (x!.row - mid.r) ** 2 + (x!.col - mid.c) ** 2;
  return [...pool].sort((a, b) => d(a) - d(b) || a!.index - b!.index)[0]!.index;
}

/** The sampler's six slots: a letter for each island finished, null for the others. */
export function goldLetters(done: boolean[]): (string | null)[] {
  return [...GOLD_SHOWN].map((ch, i) => (done[i] ? ch : null));
}
