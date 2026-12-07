/**
 * A sheet of aida cloth to paint scenes on, one thread letter per stitch ('.' is bare cloth).
 * Shapes, stamps and dithered gradients: the way an embroiderer charts a pattern, in code.
 */
import type { Rows } from './stitch.ts';

const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

export class Grid {
  readonly cells: string[][];
  constructor(
    readonly w: number,
    readonly h: number,
    fill = '.',
  ) {
    this.cells = Array.from({ length: h }, () => Array.from({ length: w }, () => fill));
  }

  set(x: number, y: number, c: string) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h && c !== '.') this.cells[y]![x] = c;
  }
  get(x: number, y: number) {
    return this.cells[y]?.[x] ?? '.';
  }
  rect(x: number, y: number, w: number, h: number, c: string) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
  }
  hline(x0: number, x1: number, y: number, c: string) {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) this.set(x, y, c);
  }
  vline(x: number, y0: number, y1: number, c: string) {
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) this.set(x, y, c);
  }
  /** a straight thread from one point to another */
  line(x0: number, y0: number, x1: number, y1: number, c: string) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let k = 0; k <= n; k++) this.set(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, c);
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, c: string) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.set(x, y, c);
      }
  }
  /** fill a polygon given as [x, y] points (even-odd rule, sampled at stitch centres) */
  poly(pts: [number, number][], c: string) {
    const ys = pts.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      const sy = y + 0.5;
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i]!;
        const [bx, by] = pts[(i + 1) % pts.length]!;
        if ((ay <= sy && by > sy) || (by <= sy && ay > sy)) xs.push(ax + ((sy - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k]! - 0.5); x < xs[k + 1]! - 0.5; x++) this.set(x, y, c);
    }
  }
  /** a ridge line: fill below a height profile h(x) down to y1 */
  ridge(x0: number, x1: number, top: (x: number) => number, y1: number, c: string) {
    for (let x = x0; x <= x1; x++) for (let y = Math.round(top(x)); y <= y1; y++) this.set(x, y, c);
  }
  /**
   * A vertical gradient through the given threads, dithered like a stitcher alternating two flosses.
   * stops: [y, thread] from top to bottom.
   */
  vgrad(x0: number, x1: number, stops: [number, string][], mask?: (x: number, y: number) => boolean) {
    for (let k = 0; k + 1 < stops.length; k++) {
      const [ya, ca] = stops[k]!;
      const [yb, cb] = stops[k + 1]!;
      for (let y = ya; y < yb; y++) {
        const t = (y - ya) / (yb - ya);
        for (let x = x0; x <= x1; x++) {
          if (mask && !mask(x, y)) continue;
          const th = (BAYER4[y & 3]![x & 3]! + 0.5) / 16;
          this.set(x, y, t > th ? cb : ca);
        }
      }
    }
  }
  /** copy a sprite in; '.' stays transparent */
  stamp(rows: Rows, x: number, y: number) {
    rows.forEach((r, j) => {
      for (let i = 0; i < r.length; i++) if (r[i] !== '.') this.set(x + i, y + j, r[i]!);
    });
  }
  /** a few stitches of a second thread scattered over a first one: texture for stone, water, foliage */
  speckle(x0: number, y0: number, w: number, h: number, on: string, c: string, every: number, seed = 1) {
    let s = seed;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (this.get(x, y) === on && rnd() < 1 / every) this.set(x, y, c);
  }
  rows(): string[] {
    return this.cells.map((r) => r.join(''));
  }
}

/** A small seeded random generator, so a scene is the same every time. */
export function rng(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
