/**
 * Free-form ("criss-cross") layout: words cross each other where letters match,
 * no two words touch side by side, and the grid stays narrow enough for a phone.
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
  attempts?: number;
  seed?: number;
}

interface WordIn {
  id: string;
  answer: string;
}

const DR: Record<Dir, [number, number]> = { across: [0, 1], down: [1, 0] };

function rng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

class Board {
  cells = new Map<string, string>();
  placements: Placement[] = [];
  minR = 0;
  maxR = -1;
  minC = 0;
  maxC = -1;

  get(r: number, c: number) {
    return this.cells.get(`${r},${c}`);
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
        if (here !== answer[i]) return -1;
        // the crossing word must run the other way
        const along = this.placements.some(
          (p) => p.dir === dir && covers(p, rr, cc),
        );
        if (along) return -1;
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
    const [dr, dc] = DR[p.dir];
    for (let i = 0; i < p.answer.length; i++) {
      const r = p.row + dr * i;
      const c = p.col + dc * i;
      this.cells.set(`${r},${c}`, p.answer[i]!);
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

  boundsWith(answer: string, r: number, c: number, dir: Dir) {
    const [dr, dc] = DR[dir];
    const r2 = r + dr * (answer.length - 1);
    const c2 = c + dc * (answer.length - 1);
    return {
      h: Math.max(this.maxR, r2) - Math.min(this.minR, r) + 1,
      w: Math.max(this.maxC, c2) - Math.min(this.minC, c) + 1,
    };
  }
}

function covers(p: Placement, r: number, c: number) {
  const [dr, dc] = DR[p.dir];
  for (let i = 0; i < p.answer.length; i++) {
    if (p.row + dr * i === r && p.col + dc * i === c) return true;
  }
  return false;
}

function attempt(words: WordIn[], maxCols: number, maxRows: number, rand: () => number): Layout | null {
  // longest first, ties shuffled
  const order = words
    .map((w) => ({ w, k: w.answer.length + rand() * 0.9 }))
    .sort((a, b) => b.k - a.k)
    .map((x) => x.w);
  const first = order[0];
  if (!first) return null;
  const board = new Board();
  const firstDir: Dir =
    first.answer.length > maxCols ? 'down' : first.answer.length > maxRows || rand() < 0.6 ? 'across' : 'down';
  if (first.answer.length > (firstDir === 'across' ? maxCols : maxRows)) return null;
  board.place({ id: first.id, answer: first.answer, row: 0, col: 0, dir: firstDir });

  let pending = order.slice(1);
  let progress = true;
  while (pending.length && progress) {
    progress = false;
    const next: WordIn[] = [];
    for (const w of pending) {
      let best: { p: Placement; score: number } | null = null;
      for (const p of board.placements) {
        for (let i = 0; i < p.answer.length; i++) {
          const [dr, dc] = DR[p.dir];
          const r0 = p.row + dr * i;
          const c0 = p.col + dc * i;
          const ch = p.answer[i];
          const dir: Dir = p.dir === 'across' ? 'down' : 'across';
          const [ndr, ndc] = DR[dir];
          for (let j = 0; j < w.answer.length; j++) {
            if (w.answer[j] !== ch) continue;
            const r = r0 - ndr * j;
            const c = c0 - ndc * j;
            const x = board.fits(w.answer, r, c, dir);
            if (x < 1) continue;
            const { w: bw, h: bh } = board.boundsWith(w.answer, r, c, dir);
            if (bw > maxCols || bh > maxRows) continue;
            const score = x * 12 - bw * bh * 0.08 - Math.abs(bh - bw * 1.25) * 0.6 + rand() * 2.5;
            if (!best || score > best.score) best = { p: { id: w.id, answer: w.answer, row: r, col: c, dir }, score };
          }
        }
      }
      if (best) {
        board.place(best.p);
        progress = true;
      } else next.push(w);
    }
    pending = next;
  }
  if (pending.length) return null;

  const placements = board.placements.map((p) => ({ ...p, row: p.row - board.minR, col: p.col - board.minC }));
  let crossings = 0;
  const seen = new Map<string, number>();
  for (const p of placements) {
    const [dr, dc] = DR[p.dir];
    for (let i = 0; i < p.answer.length; i++) {
      const key = `${p.row + dr * i},${p.col + dc * i}`;
      seen.set(key, (seen.get(key) ?? 0) + 1);
    }
  }
  for (const n of seen.values()) if (n > 1) crossings++;
  return {
    width: board.maxC - board.minC + 1,
    height: board.maxR - board.minR + 1,
    placements,
    crossings,
  };
}

export function scoreLayout(l: Layout): number {
  const letters = new Set<string>();
  for (const p of l.placements) {
    const [dr, dc] = DR[p.dir];
    for (let i = 0; i < p.answer.length; i++) letters.add(`${p.row + dr * i},${p.col + dc * i}`);
  }
  const density = letters.size / (l.width * l.height);
  return l.crossings * 10 + density * 40 - l.width * l.height * 0.15;
}

export function generateLayout(words: WordIn[], opts: LayoutOptions = {}): Layout {
  const maxCols = opts.maxCols ?? 9;
  const maxRows = opts.maxRows ?? 11;
  const attempts = opts.attempts ?? 3000;
  const rand = rng(opts.seed ?? 25);
  let best: Layout | null = null;
  let bestScore = -Infinity;
  for (let a = 0; a < attempts; a++) {
    const l = attempt(words, maxCols, maxRows, rand);
    if (!l) continue;
    const s = scoreLayout(l);
    if (s > bestScore) {
      best = l;
      bestScore = s;
    }
  }
  if (!best) {
    throw new Error(
      `Impossible de croiser ces mots dans ${maxCols}×${maxRows} : ${words.map((w) => w.answer).join(', ')}`,
    );
  }
  return best;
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
