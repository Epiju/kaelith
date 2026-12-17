import type { Dir, Placement } from './layout.ts';
import { wordBreaks } from './normalize.ts';

export interface ClueWord {
  id: string;
  /** The answer as written in the content file, with accents and spaces ("Latté doré"). */
  display: string;
  clue: string;
  /** A line of the story, shown when the word is found. */
  fragment?: string;
  /** An easier, funnier second clue (Diddy's): the first rung of the hints. */
  hint?: string;
  enumeration: string;
}

export interface PuzzleData {
  id: string;
  width: number;
  height: number;
  placements: Placement[];
  words: ClueWord[];
}

export interface Word {
  id: string;
  number: number;
  dir: Dir;
  cells: number[];
  answer: string;
  clue: string;
  enumeration: string;
  display: string;
  fragment: string;
  hint: string;
  /** where the answer breaks into words: after which of its letters, a space or a hyphen */
  breaks: { at: number; kind: 'space' | 'hyphen' }[];
}

export interface Cell {
  index: number;
  row: number;
  col: number;
  solution: string;
  number?: number;
  across?: string;
  down?: string;
}

export interface Puzzle {
  id: string;
  width: number;
  height: number;
  /** null where there is no letter */
  cells: (Cell | null)[];
  words: Word[];
  wordById: Map<string, Word>;
}

const DR: Record<Dir, [number, number]> = { across: [0, 1], down: [1, 0] };

export function buildPuzzle(data: PuzzleData): Puzzle {
  const { width, height } = data;
  const cells: (Cell | null)[] = Array.from({ length: width * height }, () => null);
  const clueOf = new Map(data.words.map((w) => [w.id, w]));
  const words: Word[] = [];

  for (const p of data.placements) {
    const [dr, dc] = DR[p.dir];
    const idx: number[] = [];
    for (let i = 0; i < p.answer.length; i++) {
      const r = p.row + dr * i;
      const c = p.col + dc * i;
      const index = r * width + c;
      const cell = cells[index] ?? {
        index,
        row: r,
        col: c,
        solution: p.answer[i]!,
      };
      if (cell.solution !== p.answer[i]) throw new Error(`Croisement incohérent en ${r},${c}`);
      cell[p.dir] = p.id;
      cells[index] = cell;
      idx.push(index);
    }
    const meta = clueOf.get(p.id);
    words.push({
      id: p.id,
      number: 0,
      dir: p.dir,
      cells: idx,
      answer: p.answer,
      clue: meta?.clue ?? '',
      enumeration: meta?.enumeration ?? `(${p.answer.length})`,
      display: meta?.display ?? p.answer,
      fragment: meta?.fragment ?? '',
      hint: meta?.hint ?? '',
      breaks: meta?.display ? wordBreaks(meta.display) : [],
    });
  }

  // modern numbering: row by row, each cell that starts a word gets the next number
  let n = 0;
  const starts = new Map<number, number>();
  for (const cell of cells) {
    if (!cell) continue;
    const starting = words.some((w) => w.cells[0] === cell.index);
    if (starting) {
      n++;
      cell.number = n;
      starts.set(cell.index, n);
    }
  }
  for (const w of words) w.number = starts.get(w.cells[0]!)!;
  words.sort((a, b) => (a.dir === b.dir ? a.number - b.number : a.dir === 'across' ? -1 : 1));

  return {
    id: data.id,
    width,
    height,
    cells,
    words,
    wordById: new Map(words.map((w) => [w.id, w])),
  };
}

/* ------------------------------------------------------------------ */
/* Play state                                                          */
/* ------------------------------------------------------------------ */

export interface PlayState {
  /** one letter or '' per cell index */
  entries: string[];
  revealed: number[];
  /** Diddy's free clue affects the unassisted badge, never the stars. */
  usedClue?: boolean;
  /** Answers helped by Diddy in this attempt, even if selected again after a reload. */
  assisted?: string[];
  cursor: number;
  dir: Dir;
  solved: string[];
  /** word id that was just filled wrong, for a shake */
  wrong: string | null;
  /**
   * Squares of the word already filled that the cursor has just passed over, in order. A letter typed that matches
   * the first of them is taken as typed "over" it: so the whole word can be typed (PORTE), or only what is missing
   * (PRTE, when the O is already there). Not saved.
   */
  skip?: number[];
  /** Already filled suffix of the previous answer, while the player finishes typing it. */
  tail?: number[];
  /** the square a letter was just typed over (for a little glow) */
  echo?: number | null;
}

export function initialState(pz: Puzzle, saved?: Partial<PlayState>): PlayState {
  const first = pz.words[0]!;
  const entries = Array.from({ length: pz.cells.length }, (_, i) => saved?.entries?.[i] ?? '');
  const st: PlayState = {
    entries,
    revealed: saved?.revealed ?? [],
    usedClue: saved?.usedClue ?? false,
    assisted: saved?.assisted ?? [],
    cursor: first.cells[0]!,
    dir: first.dir,
    solved: [],
    wrong: null,
  };
  st.solved = solvedWords(pz, st.entries);
  const target = firstOpenWord(pz, st) ?? first;
  st.cursor = firstEmptyIn(target, st.entries) ?? target.cells[0]!;
  st.dir = target.dir;
  st.skip = passed(target, st.entries, -1, st.cursor);
  return st;
}

export function solvedWords(pz: Puzzle, entries: string[]): string[] {
  return pz.words.filter((w) => w.cells.every((i, k) => entries[i] === w.answer[k])).map((w) => w.id);
}

export function isComplete(pz: Puzzle, st: PlayState): boolean {
  return st.solved.length === pz.words.length;
}

export function currentWord(pz: Puzzle, st: PlayState): Word {
  const cell = pz.cells[st.cursor]!;
  const id = cell[st.dir] ?? cell.across ?? cell.down!;
  return pz.wordById.get(id)!;
}

function firstEmptyIn(w: Word, entries: string[], after = -1): number | undefined {
  const k0 = after < 0 ? 0 : w.cells.indexOf(after) + 1;
  for (let k = k0; k < w.cells.length; k++) if (!entries[w.cells[k]!]) return w.cells[k];
  for (let k = 0; k < k0; k++) if (!entries[w.cells[k]!]) return w.cells[k];
  return undefined;
}

/** The filled squares of a word between two of its squares (from -1: from its start), which the cursor skipped. */
function passed(w: Word, entries: string[], from: number, to: number): number[] {
  const a = from < 0 ? 0 : w.cells.indexOf(from) + 1;
  const b = w.cells.indexOf(to);
  return b > a ? w.cells.slice(a, b).filter((i) => entries[i]) : [];
}

function firstOpenWord(pz: Puzzle, st: PlayState, from?: Word): Word | undefined {
  const list = pz.words;
  const start = from ? list.indexOf(from) + 1 : 0;
  for (let k = 0; k < list.length; k++) {
    const w = list[(start + k) % list.length]!;
    if (!st.solved.includes(w.id) && firstEmptyIn(w, st.entries) !== undefined) return w;
  }
  return undefined;
}

/**
 * A tap on a square. On a square of the word being played that another word crosses, it swaps to that other
 * word (a second tap swaps back); elsewhere it moves there, keeping the direction when the square allows it.
 */
export function selectCell(pz: Puzzle, st: PlayState, index: number, source: 'tap' | 'arrow' = 'tap'): PlayState {
  const cell = pz.cells[index];
  if (!cell) return st;
  let dir = st.dir;
  const other: Dir = dir === 'across' ? 'down' : 'across';
  const playing = pz.cells[st.cursor]?.[dir];
  if (source === 'tap' && playing && cell[dir] === playing && cell[other]) dir = other;
  else if (!cell[dir]) dir = cell.across ? 'across' : 'down';
  return { ...st, cursor: index, dir, wrong: null, skip: [], tail: undefined, echo: null };
}

export function toggleDir(pz: Puzzle, st: PlayState): PlayState {
  const cell = pz.cells[st.cursor]!;
  const dir: Dir = st.dir === 'across' ? 'down' : 'across';
  return cell[dir] ? { ...st, dir, wrong: null, skip: [], tail: undefined } : st;
}

/** The previous or next clue. Words already found are skipped while some are still open. */
export function gotoWord(pz: Puzzle, st: PlayState, delta: 1 | -1): PlayState {
  const list = pz.words;
  const open = list.some((w) => !st.solved.includes(w.id));
  let k = list.indexOf(currentWord(pz, st));
  let w = list[k]!;
  for (let n = 0; n < list.length; n++) {
    k = (k + delta + list.length) % list.length;
    w = list[k]!;
    if (!open || !st.solved.includes(w.id)) break;
  }
  return selectWord(pz, st, w.id);
}

/** Go straight to a word, as when its clue is picked from the list: its first empty cell, its direction. */
export function selectWord(pz: Puzzle, st: PlayState, id: string): PlayState {
  const w = pz.wordById.get(id);
  if (!w) return st;
  const cursor = firstEmptyIn(w, st.entries) ?? w.cells[0]!;
  return {
    ...st,
    dir: w.dir,
    cursor,
    wrong: null,
    skip: passed(w, st.entries, -1, cursor),
    tail: undefined,
    echo: null,
  };
}

function settle(pz: Puzzle, st: PlayState, touched: Word[]): PlayState {
  const solved = solvedWords(pz, st.entries);
  let wrong: string | null = null;
  for (const w of touched) {
    const full = w.cells.every((i) => st.entries[i]);
    if (full && !solved.includes(w.id)) wrong = w.id;
  }
  return { ...st, solved, wrong };
}

function wordsAt(pz: Puzzle, index: number): Word[] {
  const c = pz.cells[index]!;
  return [c.across, c.down].filter(Boolean).map((id) => pz.wordById.get(id!)!);
}

const isLocked = (pz: Puzzle, st: PlayState, i: number) => st.revealed.includes(i) || wordsAt(pz, i).some((x) => st.solved.includes(x.id));

/** After a letter is written at `at`: on to the next empty cell of the word, else to the next open word. */
function moveOn(pz: Puzzle, next: PlayState, w: Word, at: number): PlayState {
  const k = w.cells.indexOf(at);
  const inWord = firstEmptyIn(w, next.entries, at);
  if (next.solved.includes(w.id) || inWord === undefined) {
    if (next.wrong === w.id)
      return {
        ...next,
        cursor: w.cells[Math.min(k + 1, w.cells.length - 1)]!,
        skip: [],
      };
    const nw = firstOpenWord(pz, next, w);
    if (!nw) return { ...next, skip: [] };
    const cursor = firstEmptyIn(nw, next.entries) ?? nw.cells[0]!;
    return {
      ...next,
      dir: nw.dir,
      cursor,
      skip: passed(nw, next.entries, -1, cursor),
    };
  }
  // prefer the very next cell when it is empty, otherwise jump to the next gap (remembering the squares passed)
  const after = w.cells[k + 1];
  const cursor = after !== undefined && !next.entries[after] ? after : inWord;
  return { ...next, cursor, skip: passed(w, next.entries, at, cursor) };
}

export function typeLetter(pz: Puzzle, st: PlayState, letter: string): PlayState {
  if (!pz.cells[st.cursor]) return st;
  // VENT with a crossed T completes on N. Echo the T without consuming PLUME's first
  // square or its own skipped prefix. A different key or explicit move ends this.
  const tail = st.tail;
  if (tail?.length && st.entries[tail[0]!] === letter) {
    return { ...st, echo: tail[0], tail: tail.slice(1) };
  }
  if (tail) st = { ...st, tail: undefined };
  const w = currentWord(pz, st);
  // on a revealed or solved letter: it stays, the cursor goes on to the next free square of the word, and the
  // letters passed over can be typed over
  let cur = st;
  if (isLocked(pz, st, st.cursor)) {
    const rest = w.cells.slice(w.cells.indexOf(st.cursor));
    const k = rest.findIndex((i) => !isLocked(pz, st, i));
    if (k < 0) return moveOn(pz, { ...st, echo: null }, w, st.cursor);
    cur = { ...st, cursor: rest[k]!, skip: rest.slice(0, k) };
  }
  const skip = cur.skip ?? [];
  const passedCell = skip[0];
  const at = cur.cursor;
  // If both the crossing and the gap take S (BOSSE), fill the gap now.
  // The second S in a fully typed answer can still echo over that square.
  const matches = passedCell !== undefined && cur.entries[passedCell] === letter;
  if (matches && (pz.cells[at]!.solution !== letter || skip.some(i => cur.entries[i] !== pz.cells[i]!.solution)))
    return { ...cur, skip: skip.slice(1), echo: passedCell, wrong: null };

  // Retyping after a partial guess: correct a skipped, editable prefix in place.
  // A normal continuation still goes to the cursor, and crossings stay locked.
  if (!matches && passedCell !== undefined && pz.cells[passedCell]!.solution === letter && !isLocked(pz, cur, passedCell)) {
    const entries = cur.entries.slice();
    entries[passedCell] = letter;
    return settle(pz, { ...cur, entries, skip: skip.slice(1), echo: null }, wordsAt(pz, passedCell));
  }
  const entries = cur.entries.map((e, i) => (i === at ? letter : e));
  const next = moveOn(pz, settle(pz, { ...cur, entries, skip: [], echo: null }, wordsAt(pz, at)), w, at);
  // With CLO already entered, the first C can also fill the second C.
  // A player retyping CLOCHE still needs to pass over L, O, C in that order.
  const echoes = matches ? [...skip.slice(1), at] : [];
  if (next.solved.includes(w.id) && currentWord(pz, next) !== w) {
    const cells = [...echoes, ...w.cells.slice(w.cells.indexOf(at) + 1)];
    if (cells.length) return { ...next, tail: cells };
  }
  if (matches && currentWord(pz, next) === w) return { ...next, skip: [...echoes, ...(next.skip ?? [])] };
  return next;
}

export function backspace(pz: Puzzle, st: PlayState): PlayState {
  if (st.tail) st = { ...st, tail: undefined };
  const w = currentWord(pz, st);
  const locked = (i: number) => isLocked(pz, st, i);
  let target = st.cursor;
  if (!st.entries[target] || locked(target)) {
    // step back over letters that cannot be erased, to the previous one she wrote
    let j = w.cells.indexOf(target) - 1;
    while (j >= 0 && locked(w.cells[j]!)) j--;
    if (j < 0) return { ...st, wrong: null };
    target = w.cells[j]!;
  }
  const entries = st.entries.map((e, i) => (i === target ? '' : e));
  return {
    ...settle(pz, { ...st, entries }, []),
    cursor: target,
    wrong: null,
    skip: [],
    echo: null,
  };
}

/**
 * Hint: write the right letter in the selected cell, or, if that one is already right, in the next cell of
 * the word that is not. The cursor then moves on as if the letter had been typed. Returns the same state
 * when there is nothing left to reveal in the word.
 */
/**
 * A letter given as a hint: one of the word's letters that is not right yet, picked at random (not always the
 * first, so it feels like a nudge rather than a spoiler). The cursor stays on its square if that one is still to
 * fill; otherwise it moves on as after typing. `rand` is there for the tests.
 */
export function revealLetter(pz: Puzzle, st: PlayState, rand: () => number = Math.random): PlayState {
  if (!pz.cells[st.cursor]) return st;
  const w = currentWord(pz, st);
  const right = (i: number) => st.entries[i] === pz.cells[i]!.solution;
  const open = w.cells.filter((i) => !right(i));
  if (!open.length) return st;
  const at = open[Math.min(open.length - 1, Math.floor(rand() * open.length))]!;
  const entries = st.entries.map((e, i) => (i === at ? pz.cells[at]!.solution : e));
  const revealed = [...st.revealed, at];
  const next = settle(pz, { ...st, entries, revealed, tail: undefined }, wordsAt(pz, at));
  if (!next.solved.includes(w.id) && at !== st.cursor && !right(st.cursor)) return { ...next, skip: [], echo: null };
  return moveOn(pz, { ...next, echo: null }, w, at);
}
