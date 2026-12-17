/**
 * When a grid changes (new words for a chapter, now or in a later update), saves made on the old grid must not
 * scatter their letters over the new one. Each saved island remembers a fingerprint of its grid; a save that does
 * not match is fitted to the new grid: a finished island stays finished (shown complete, with the same stars),
 * an unfinished one starts that grid over. Nothing else in the save changes.
 */
import type { IslandSave, Save } from './progress.ts';
import type { Puzzle } from './puzzle.ts';

/** A short fingerprint of a grid: its size and its letters (hashed, so the save does not spell the answers). */
export function gridSig(pz: Puzzle): string {
  const text = `${pz.width}x${pz.height}:${pz.cells.map((c) => c?.solution ?? '.').join('')}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

/** Was this island saved on this grid? Saves from before fingerprints are judged by their shape. */
export function fitsGrid(pz: Puzzle, saved: IslandSave): boolean {
  if (saved.grid && saved.grid !== gridSig(pz)) return false;
  return (
    saved.entries.length === pz.cells.length &&
    saved.entries.every((e, i) => !e || !!pz.cells[i]) &&
    new Set(saved.revealed).size === saved.revealed.length &&
    saved.revealed.every((i) => !!pz.cells[i] && saved.entries[i] === pz.cells[i]!.solution)
  );
}

/** Every saved island fitted to the grid it is played on now. Returns the same save when nothing had to change. */
export function fitSaves(save: Save, islands: { id: string; puzzle: Puzzle }[]): Save {
  let changed = false;
  const fitted: Record<string, IslandSave> = { ...save.islands };
  for (const { id, puzzle: pz } of islands) {
    const saved = save.islands[id];
    if (!saved || fitsGrid(pz, saved)) continue;
    changed = true;
    if (saved.doneAt) {
      // finished: shown complete on the new grid; as many letters marked as revealed, so the stars stay
      const lettered = pz.cells.flatMap((c, k) => (c ? [k] : []));
      fitted[id] = { entries: pz.cells.map((c) => c?.solution ?? ''), revealed: lettered.slice(0, saved.revealed.length), doneAt: saved.doneAt, grid: gridSig(pz), ...(saved.best ? { best: saved.best } : {}) };
    } else {
      fitted[id] = { entries: pz.cells.map(() => ''), revealed: [], grid: gridSig(pz) };
    }
  }
  return changed ? { ...save, islands: fitted } : save;
}
