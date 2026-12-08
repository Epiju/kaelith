/**
 * Free-form ("criss-cross") layout: words cross each other where letters match,
 * no two words touch side by side, and the grid stays narrow enough for a phone.
 *
 * The search keeps many partial grids at once (a beam): at each step the next word (longest first) is placed in
 * its best few places, and only the most promising grids go on. A few runs from shuffled starts give many complete
 * grids; the best is kept: every story word crossed at least twice if possible (a word crossed once can only be
 * found from its own clue), then every other word, then the most crossings and the most compact grid.
 * Deterministic: the same words and seed always give the same grid.
 */

export type Dir = 'across' | 'down';

export interface Placement {
  id: string;
  answer: string;
  row: number;
  col: number;
  dir: Dir;
}

export interface Layout {
  width: number;
  height: number;
  placements: Placement[];
  crossings: number;
}

export interface LayoutOptions {
  maxCols?: number;
  maxRows?: number;
  /** restarts of the search, each from a shuffled order */
  attempts?: number;
  seed?: number;
}

export interface WordIn {
  id: string;
  answer: string;
  /** a word of the story (rather than an everyday word): it deserves two crossings most */
  story?: boolean;
}

const DR: Record<Dir, [number, number]> = { across: [0, 1], down: [1, 0] };
const DIRS: Dir[] = ['across', 'down'];
/** partial grids kept at each step of the search, and places tried for each word */
const BEAM = 300;
const WIDEN = 14;

function rng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

interface Cell {
  ch: string;
  r: number;
  c: number;
  /** how many words run through it across, and down */
  a: number;
  d: number;
}

const key = (r: number, c: number) => `${r},${c}`;

/** The board being filled: letters by square, the words placed, its bounds; every placement can be undone. */
class Board {
  cells = new Map<string, Cell>();
  /** squares by letter, to find the crossings of a word quickly */
  byLetter = new Map<string, Map<string, Cell>>();
  placements: Placement[] = [];
  minR = 0;
  maxR = -1;
  minC = 0;
  maxC = -1;
  private bounds: [number, number, number, number][] = [];

  get(r: number, c: number) {
    return this.cells.get(key(r, c));
  }

  /** Number of crossings if the word fits here, or -1 if it does not. */
  fits(answer: string, r: number, c: number, dir: Dir): number {
    const [dr, dc] = DR[dir];
    if (this.get(r - dr, c - dc) !== undefined) return -1;
    if (this.get(r + dr * answer.length, c + dc * answer.length) !== undefined) return -1;
    let crossings = 0;
    for (let i = 0; i < answer.length; i++) {
      const rr = r + dr * i;
      const cc = c + dc * i;
      const here = this.get(rr, cc);
      if (here !== undefined) {
        if (here.ch !== answer[i]) return -1;
        // the crossing word must run the other way
        if ((dir === 'across' ? here.a : here.d) > 0) return -1;
        crossings++;
      } else {
        // a fresh letter may not touch a neighbour on either side
        if (this.get(rr + dc, cc + dr) !== undefined) return -1;
        if (this.get(rr - dc, cc - dr) !== undefined) return -1;
      }
    }
    return crossings;
  }

  place(p: Placement) {
    this.bounds.push([this.minR, this.maxR, this.minC, this.maxC]);
    const [dr, dc] = DR[p.dir];
    for (let i = 0; i < p.answer.length; i++) {
      const r = p.row + dr * i;
      const c = p.col + dc * i;
      const k = key(r, c);
      let cell = this.cells.get(k);
      if (!cell) {
        cell = { ch: p.answer[i]!, r, c, a: 0, d: 0 };
        this.cells.set(k, cell);
        let m = this.byLetter.get(cell.ch);
        if (!m) this.byLetter.set(cell.ch, (m = new Map()));
        m.set(k, cell);
      }
      if (p.dir === 'across') cell.a++;
      else cell.d++;
      if (this.maxR < this.minR) {
        this.minR = this.maxR = r;
        this.minC = this.maxC = c;
      }
      this.minR = Math.min(this.minR, r);
      this.maxR = Math.max(this.maxR, r);
      this.minC = Math.min(this.minC, c);
      this.maxC = Math.max(this.maxC, c);
    }
    this.placements.push(p);
  }

  unplace() {
    const p = this.placements.pop()!;
    const [dr, dc] = DR[p.dir];
    for (let i = 0; i < p.answer.length; i++) {
      const k = key(p.row + dr * i, p.col + dc * i);
      const cell = this.cells.get(k)!;
      if (p.dir === 'across') cell.a--;
      else cell.d--;
      if (cell.a + cell.d === 0) {
        this.cells.delete(k);
        this.byLetter.get(cell.ch)!.delete(k);
      }
    }
    [this.minR, this.maxR, this.minC, this.maxC] = this.bounds.pop()!;
  }

  boundsWith(answer: string, r: number, c: number, dir: Dir) {
    const [dr, dc] = DR[dir];
    const r2 = r + dr * (answer.length - 1);
    const c2 = c + dc * (answer.length - 1);
    return {
      h: Math.max(this.maxR, r2) - Math.min(this.minR, r) + 1,
      w: Math.max(this.maxC, c2) - Math.min(this.minC, c) + 1,
    };
  }

  /** Every place where the word crosses what is on the board, fits, and keeps the grid inside its bounds. */
  candidates(w: WordIn, maxCols: number, maxRows: number, rand: () => number) {
    const out: { p: Placement; score: number }[] = [];
    const seen = new Set<string>();
    for (let j = 0; j < w.answer.length; j++) {
      const at = this.byLetter.get(w.answer[j]!);
      if (!at) continue;
      for (const cell of at.values()) {
        for (const dir of DIRS) {
          if ((dir === 'across' ? cell.a : cell.d) > 0) continue;
          const [dr, dc] = DR[dir];
          const r = cell.r - dr * j;
          const c = cell.c - dc * j;
          const id = `${r},${c},${dir}`;
          if (seen.has(id)) continue;
          seen.add(id);
          const x = this.fits(w.answer, r, c, dir);
          if (x < 1) continue;
          const { w: bw, h: bh } = this.boundsWith(w.answer, r, c, dir);
          if (bw > maxCols || bh > maxRows) continue;
          // more crossings first, then a compact, phone-shaped grid, and a little chance
          const score = x * 12 - bw * bh * 0.08 - Math.abs(bh - bw * 1.25) * 0.6 + rand() * 2.5;
          out.push({ p: { id: w.id, answer: w.answer, row: r, col: c, dir }, score });
        }
      }
    }
    return out.sort((a, b) => b.score - a.score);
  }

  /** The board as a finished layout, from its top-left corner. */
  snapshot(): Layout {
    const placements = this.placements.map((p) => ({ ...p, row: p.row - this.minR, col: p.col - this.minC }));
    let crossings = 0;
    for (const cell of this.cells.values()) if (cell.a + cell.d > 1) crossings++;
    return { width: this.maxC - this.minC + 1, height: this.maxR - this.minR + 1, placements, crossings };
  }
}

/** A board rebuilt from a list of placements (cheap: a grid holds a dozen words). */
function boardOf(placements: Placement[]): Board {
  const b = new Board();
  for (const p of placements) b.place(p);
  return b;
}

/**
 * One run of a beam search. At every step each partial grid in the beam places its next word (the longest that
 * can cross something), in its few best places; the most promising partial grids are kept: more crossings,
 * compact, and every word still to place able to cross something. Several runs, each from a shuffled start,
 * give different grids.
 */
function search(words: WordIn[], maxCols: number, maxRows: number, rand: () => number, story: Set<string>): Layout[] {
  const order = words
    .map((w) => ({ w, k: w.answer.length + rand() * 0.9 }))
    .sort((a, b) => b.k - a.k)
    .map((x) => x.w);
  const first = order[0];
  if (!first) return [];
  const dir: Dir = first.answer.length > maxCols ? 'down' : first.answer.length > maxRows || rand() < 0.6 ? 'across' : 'down';
  if (first.answer.length > (dir === 'across' ? maxCols : maxRows)) return [];

  type State = { placements: Placement[]; pending: WordIn[]; value: number };
  let beam: State[] = [{ placements: [{ id: first.id, answer: first.answer, row: 0, col: 0, dir }], pending: order.slice(1), value: 0 }];
  const found: Layout[] = [];
  while (beam.length) {
    const next: State[] = [];
    const seen = new Set<string>();
    for (const st of beam) {
      const board = boardOf(st.placements);
      if (!st.pending.length) {
        found.push(board.snapshot());
        continue;
      }
      // the longest word that can go somewhere goes next; a word with nowhere to go yet waits for more letters
      let pick = -1;
      let cands: { p: Placement; score: number }[] = [];
      for (let i = 0; i < st.pending.length; i++) {
        const c = board.candidates(st.pending[i]!, maxCols, maxRows, rand);
        if (c.length) {
          pick = i;
          cands = c;
          break;
        }
      }
      if (pick < 0) continue;
      const rest = st.pending.filter((_, k) => k !== pick);
      for (const c of cands.slice(0, WIDEN)) {
        board.place(c.p);
        const sig = board.placements.map((p) => `${p.id}${p.row - board.minR},${p.col - board.minC}${p.dir[0]}`).sort().join('|');
        if (!seen.has(sig)) {
          seen.add(sig);
          // promise of this partial grid: its crossings, its compactness, and the words still to place that can
          const snap = board.snapshot();
          let open = 0;
          for (const w of rest) if (board.candidates(w, maxCols, maxRows, rand).length) open++;
          // words already crossed twice (story words most), so the grid does not grow as a bare tree
          let twice = 0;
          for (const [id, n] of crossingsByWord(snap)) if (n >= 2) twice += story.has(id) ? 2 : 1;
          const value = snap.crossings * 10 + twice * 9 - snap.width * snap.height * 0.12 + open * 6 + rand() * 3;
          next.push({ placements: [...board.placements], pending: rest, value });
        }
        board.unplace();
      }
    }
    beam = next.sort((a, b) => b.value - a.value).slice(0, BEAM);
  }
  return found;
}

/** How many squares of each word it shares with another word. */
function crossingsByWord(l: Layout): Map<string, number> {
  const count = new Map<string, number>();
  for (const p of l.placements) {
    const [dr, dc] = DR[p.dir];
    for (let i = 0; i < p.answer.length; i++) {
      const k = key(p.row + dr * i, p.col + dc * i);
      count.set(k, (count.get(k) ?? 0) + 1);
    }
  }
  const out = new Map<string, number>();
  for (const p of l.placements) {
    const [dr, dc] = DR[p.dir];
    let n = 0;
    for (let i = 0; i < p.answer.length; i++) if (count.get(key(p.row + dr * i, p.col + dc * i))! > 1) n++;
    out.set(p.id, n);
  }
  return out;
}

/**
 * How good a grid is: story words crossed twice count most, then any word crossed twice,
 * then crossings, density and a small area.
 */
export function scoreLayout(l: Layout, story: Set<string> = new Set()): number {
  const letters = new Set<string>();
  for (const p of l.placements) {
    const [dr, dc] = DR[p.dir];
    for (let i = 0; i < p.answer.length; i++) letters.add(key(p.row + dr * i, p.col + dc * i));
  }
  const density = letters.size / (l.width * l.height);
  let twice = 0;
  let storyTwice = 0;
  for (const [id, n] of crossingsByWord(l)) {
    if (n < 2) continue;
    twice++;
    if (story.has(id)) storyTwice++;
  }
  return storyTwice * 60 + twice * 20 + l.crossings * 10 + density * 40 - l.width * l.height * 0.15;
}

export function generateLayout(words: WordIn[], opts: LayoutOptions = {}): Layout {
  const maxCols = opts.maxCols ?? 9;
  const maxRows = opts.maxRows ?? 11;
  const attempts = opts.attempts ?? 6;
  const rand = rng(opts.seed ?? 25);
  const story = new Set(words.filter((w) => w.story).map((w) => w.id));
  let best: Layout | null = null;
  let bestScore = -Infinity;
  for (let a = 0; a < attempts; a++) {
    for (const l of search(words, maxCols, maxRows, rand, story)) {
      const s = scoreLayout(l, story);
      if (s > bestScore) {
        best = l;
        bestScore = s;
      }
    }
  }
  if (!best) {
    throw new Error(
      `Impossible de croiser ces mots dans ${maxCols}×${maxRows} : ${words.map((w) => w.answer).join(', ')}`,
    );
  }
  return best;
}

/** Words crossed fewer than twice, for the layout script to point out. */
export function lightlyCrossed(l: Layout): string[] {
  return [...crossingsByWord(l)].filter(([, n]) => n < 2).map(([id]) => id);
}

/** ASCII preview for the terminal: letters and dots. */
export function renderAscii(l: Layout): string {
  const g = Array.from({ length: l.height }, () => Array.from({ length: l.width }, () => '·'));
  for (const p of l.placements) {
    const [dr, dc] = DR[p.dir];
    for (let i = 0; i < p.answer.length; i++) g[p.row + dr * i]![p.col + dc * i] = p.answer[i]!;
  }
  return g.map((row) => row.join(' ')).join('\n');
}
