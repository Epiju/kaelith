import raw from './data/puzzles.json' with { type: 'json' };
import { decode } from './engine/codec.ts';
import { buildPuzzle, type Puzzle } from './engine/puzzle.ts';
import type { Dir } from './engine/layout.ts';

/** The islands, in the order of the voyage: her four chapters, then the two far lands of chapter 11. */
export type ThemeId = 'brume' | 'tapis' | 'perles' | 'grimoire' | 'chardons' | 'enfers';

export interface Island {
  id: ThemeId;
  name: string;
  progressLabel: string;
  puzzle: Puzzle;
}

export const BOOK = {
  title: raw.title,
  chapter: raw.chapter,
  chapterName: raw.chapterName,
  placeholder: raw.placeholder,
};

export const ISLANDS: Island[] = raw.islands.map((isl) => ({
  id: isl.id as ThemeId,
  name: isl.name,
  progressLabel: isl.progressLabel,
  puzzle: buildPuzzle({
    id: isl.puzzle.id,
    width: isl.puzzle.width,
    height: isl.puzzle.height,
    placements: isl.puzzle.placements.map((p) => ({ ...p, dir: p.dir as Dir, answer: decode(p.answer) })),
    words: isl.puzzle.words.map((w) => ({
      ...w,
      display: decode(w.display),
      fragment: decode(w.fragment ?? ''),
      hint: decode((w as { hint?: string }).hint ?? ''),
    })),
  }),
}));
