/**
 * What every living scene is made of: a chart of stitches painted once, then a few things that move,
 * a whole stitch at a time, on clocks that never line up. Scenes are drawn in stitches; s is pixels per stitch.
 */
import { ALL_THREADS } from '../art/palette.ts';
import { stitched, type Rows } from '../art/stitch.ts';

/** A touch on one of the scene's little secrets, and when (scene seconds). */
export interface Tap {
  id: string;
  at: number;
}

/** A touch zone, in stitches. */
export interface Hit {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
}

export interface SceneState {
  taps: Tap[];
  /** how far the island has come, from 0 to 1: each scene shows it its own way */
  progress: number;
}

export interface LivingScene {
  id: string;
  W: number;
  H: number;
  /** what has to stay in the frame when the window is narrow, like a phone held upright */
  focus: { x: number; y: number; w: number; h: number };
  hits: Hit[];
  /** said by screen readers */
  label: string;
  draw(ctx: CanvasRenderingContext2D, t: number, s: number, st: SceneState): void;
}

/** A steady clock for each moving thing: phase in [0,1) for a period in seconds. */
export const phase = (t: number, period: number, offset = 0) => ((((t + offset) % period) + period) % period) / period;

export type Pt = [number, number];

/** The brushes a scene paints its moving stitches with. */
export function brushes(ctx: CanvasRenderingContext2D, s: number, t: number, taps: Tap[]) {
  const T = ALL_THREADS;
  /** single stitches, copied from a cached image of one stitch per thread: far cheaper than drawing threads */
  const dots = (pts: Pt[], c: string, alpha = 1) => {
    if (!pts.length) return;
    const img = stitched([c], s, T, `dot:${c}`);
    ctx.globalAlpha = alpha;
    for (const [x, y] of pts) ctx.drawImage(img, Math.round(x) * s, Math.round(y) * s, s, s);
    ctx.globalAlpha = 1;
  };
  return {
    /** the static chart */
    chart(rows: Rows, key: string) {
      ctx.drawImage(stitched(rows, s, T, key), 0, 0, rows[0]!.length * s, rows.length * s);
    },
    dots,
    /** a sprite, top-left at (x, y) in stitches */
    sprite(rows: Rows, key: string, x: number, y: number, alpha = 1) {
      const img = stitched(rows, s, T, key);
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, Math.round(x) * s, Math.round(y) * s, (rows[0]?.length ?? 0) * s, rows.length * s);
      ctx.globalAlpha = 1;
    },
    /** seconds since the secret was last touched (Infinity if never) */
    since(id: string) {
      for (let i = taps.length - 1; i >= 0; i--) if (taps[i]!.id === id) return t - taps[i]!.at;
      return Infinity;
    },
    /** a soft light, added on top: warm lamps against the cool night */
    glow(x: number, y: number, rad: number, colour: string, alpha: number) {
      if (alpha <= 0) return;
      const gr = ctx.createRadialGradient(x * s, y * s, 0, x * s, y * s, rad * s);
      gr.addColorStop(0, colour);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = gr;
      ctx.fillRect((x - rad) * s, (y - rad) * s, rad * 2 * s, rad * 2 * s);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    },
    /**
     * Depth: the air between us and the far things. A veil of the scene's ambient colour over a region,
     * strongest at its top (the far distance) and gone at its bottom (where the heroes stand).
     */
    haze(x: number, y: number, w: number, h: number, colour: string, alpha: number, feather = 0) {
      const gr = ctx.createLinearGradient(0, y * s, 0, (y + h) * s);
      gr.addColorStop(0, colour);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gr;
      // the left edge fades in over `feather` stitches, so the veil has no seam
      for (let i = 0; i < feather; i++) {
        ctx.globalAlpha = (alpha * (i + 0.5)) / feather;
        ctx.fillRect((x + i) * s, y * s, s, h * s);
      }
      ctx.globalAlpha = alpha;
      ctx.fillRect((x + feather) * s, y * s, (w - feather) * s, h * s);
      ctx.globalAlpha = 1;
    },
    /** The light gathers where the heroes are; the edges of the scene sink into shadow. */
    vignette(cx: number, cy: number, r0: number, r1: number, alpha: number, W: number, H: number) {
      const gr = ctx.createRadialGradient(cx * s, cy * s, r0 * s, cx * s, cy * s, r1 * s);
      gr.addColorStop(0, 'rgba(13,15,28,0)');
      gr.addColorStop(1, `rgba(13,15,28,${alpha})`);
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, W * s, H * s);
    },
    /** A little shadow stitched under someone's feet, so they stand on the ground and not in front of it. */
    shadow(x: number, floor: number, w: number, alpha = 0.32) {
      const pts: Pt[] = [];
      const half = Math.round(w / 2);
      for (let i = -half + 2; i <= half - 2; i++) pts.push([x + i, floor - 1]);
      for (let i = -half; i <= half; i++) pts.push([x + i, floor]);
      for (let i = -half + 3; i <= half - 3; i++) pts.push([x + i, floor + 1]);
      dots(pts, '0', alpha);
    },
    /** a veil of colour over a band of the scene (mist, dusk), as a plain fill */
    veil(x: number, y: number, w: number, h: number, colour: string, alpha: number) {
      if (alpha <= 0) return;
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.fillStyle = colour;
      ctx.fillRect(x * s, y * s, w * s, h * s);
      ctx.globalAlpha = 1;
    },
  };
}

/** Points of a horizontal run of stitches. */
export const run = (x: number, y: number, n: number): Pt[] => Array.from({ length: n }, (_, i) => [x + i, y]);
