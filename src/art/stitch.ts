/**
 * Cross-stitch on a canvas. Every stitch is two diagonal threads: the under-thread a shade darker,
 * the top thread in its colour with a little sheen, so the embroidery has relief at any size.
 * Rendered once per (rows, size) into an offscreen canvas, then only copied: cheap enough to animate.
 */
import { THREADS } from './sprites.ts';

export type Rows = readonly string[];

const shades = new Map<string, { base: string; under: string; sheen: string }>();
function shade(hex: string) {
  let v = shades.get(hex);
  if (!v) {
    const n = parseInt(hex.slice(1), 16);
    const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    const mix = (t: number, to: number) => `rgb(${rgb.map((c) => Math.round(c + (to - c) * t)).join(' ')})`;
    v = { base: hex, under: mix(0.24, 0), sheen: mix(0.32, 255) };
    shades.set(hex, v);
  }
  return v;
}

/** Draws stitches on ctx, s pixels per stitch, top-left at (ox, oy). */
export function drawStitches(ctx: CanvasRenderingContext2D, rows: Rows, s: number, threads: Record<string, string> = THREADS, ox = 0, oy = 0) {
  const i = s * 0.13;
  ctx.lineCap = 'round';
  // group by colour: one path per colour and per layer is much faster than a stroke per stitch
  const byColour = new Map<string, [number, number][]>();
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x]!;
      if (ch === '.' || ch === ' ') continue;
      const hex = threads[ch] ?? '#ff00ff';
      let list = byColour.get(hex);
      if (!list) byColour.set(hex, (list = []));
      list.push([ox + x * s, oy + y * s]);
    }
  });
  for (const [hex, pts] of byColour) {
    const c = shade(hex);
    ctx.lineWidth = s * 0.4;
    ctx.strokeStyle = c.under;
    ctx.beginPath();
    for (const [px, py] of pts) {
      ctx.moveTo(px + i, py + s - i);
      ctx.lineTo(px + s - i, py + i);
    }
    ctx.stroke();
    ctx.strokeStyle = c.base;
    ctx.beginPath();
    for (const [px, py] of pts) {
      ctx.moveTo(px + i, py + i);
      ctx.lineTo(px + s - i, py + s - i);
    }
    ctx.stroke();
    if (s >= 4) {
      ctx.lineWidth = s * 0.12;
      ctx.strokeStyle = c.sheen;
      ctx.beginPath();
      for (const [px, py] of pts) {
        ctx.moveTo(px + s * 0.34, py + s * 0.34);
        ctx.lineTo(px + s * 0.5, py + s * 0.5);
      }
      ctx.stroke();
    }
  }
}

const cache = new Map<string, HTMLCanvasElement>();
const large: string[] = [];

/** An offscreen canvas with the rows stitched at s CSS pixels per stitch, for the screen's pixel ratio. */
export function stitched(rows: Rows, s: number, threads: Record<string, string> = THREADS, key?: string): HTMLCanvasElement {
  // at most 30 device pixels per stitch: a 160 × 90 scene then stays under Safari's 16.7-megapixel canvas cap
  const dpr = Math.min(3, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1, 30 / s);
  const k = `${key ?? rows.join('|')}@${s}@${dpr}`;
  let c = cache.get(k);
  if (!c) {
    c = document.createElement('canvas');
    const w = Math.max(...rows.map((r) => r.length));
    c.width = Math.ceil(w * s * dpr);
    c.height = Math.ceil(rows.length * s * dpr);
    const ctx = c.getContext('2d')!;
    ctx.scale(dpr, dpr);
    drawStitches(ctx, rows, s, threads);
    cache.set(k, c);
    // whole scenes are big: keep only the last few, so resizing a window does not fill the memory
    if (c.width * c.height > 1e6) {
      large.push(k);
      if (large.length > 9) {
        const gone = large.shift()!;
        const old = cache.get(gone);
        cache.delete(gone);
        // an emptied canvas gives its memory back at once (iOS caps the total)
        if (old) old.width = old.height = 0;
      }
    }
  }
  return c;
}

/** Mirror a sprite left to right. */
export const flip = (rows: Rows): string[] => {
  const w = Math.max(...rows.map((r) => r.length));
  return rows.map((r) => [...r.padEnd(w, '.')].reverse().join(''));
};
