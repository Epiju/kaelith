import { useEffect, useRef } from 'preact/hooks';
import type { Hit, LivingScene, SceneState, Tap } from './kit.ts';

/**
 * Where the frame looks: a window on the scene with the box's shape, never past the scene's edges.
 * 'cover' shows as much of the scene as the shape allows; 'focus' comes as close as it can while keeping
 * the whole focus (the heroes, and whatever shows the island's progress) in frame.
 */
export type Fit = 'cover' | 'focus';
export function frame(sc: LivingScene, cw: number, ch: number, fit: Fit) {
  const f = sc.focus;
  const cover = Math.max(cw / sc.W, ch / sc.H);
  const raw = fit === 'focus' ? Math.max(cover, Math.min(cw / f.w, ch / f.h)) : cover;
  // whole and quarter stitches keep the threads crisp and the cache small
  const s = Math.max(1, Math.ceil(raw * 4) / 4);
  const vw = cw / s;
  const vh = ch / s;
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  const x0 = clamp(f.x + f.w / 2 - vw / 2, 0, Math.max(0, sc.W - vw));
  const y0 = clamp(f.y + f.h / 2 - vh / 2, 0, Math.max(0, sc.H - vh));
  return { s, x0, y0 };
}

interface Props {
  scene: LivingScene;
  progress?: number;
  class?: string;
  /** frames per second: stop-motion, so a dozen is plenty */
  fps?: number;
  fit?: Fit;
  /** the secrets can be touched */
  interactive?: boolean;
  onTouch?: (id: string) => void;
  /** the scene's clock at the first frame: well into the evening by default, so every light is already on */
  start?: number;
  /** drawn over the scene, in its stitches: whoever the scene does not draw itself (the heroes in the tavern) */
  overlay?: (ctx: CanvasRenderingContext2D, t: number, s: number, st: SceneState) => void;
  /** more things to touch, for what the overlay draws */
  hits?: Hit[];
  /** a moment the scene plays as soon as it shows (an island's finale): as if this secret was touched at the first frame */
  cue?: string;
  /** how long the cue moves, in seconds, even for people who asked for less motion (it is what they came for) */
  cueLength?: number;
  /** a moment played now, each time `n` changes (a word found: the heroes cheer) */
  pulse?: { id: string; n: number };
  /** Diddy dozes off */
  nap?: boolean;
  /** the scene starts as its pattern chart, then is stitched in, in this many seconds (0: shown at once) */
  reveal?: number;
  /** told how the scene is framed in the box (pixels per stitch, and the stitch at the box's top-left), on every resize */
  onFrame?: (f: { s: number; x0: number; y0: number }) => void;
}

/** The order the stitches fill a chart in: an 8 × 8 Bayer matrix, so the picture comes in evenly all over. */
const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
const bayer = (x: number, y: number) => BAYER[(y & 7) * 8 + (x & 7)]! / 64;

/**
 * The chart of what was just painted: linen, a grid (bolder every ten), and for each stitch a symbol in its
 * thread's colour, as on a printed cross-stitch pattern. Built once, from the painted canvas itself.
 */
function chartOf(c: HTMLCanvasElement, s: number, x0: number, y0: number, dpr: number): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = c.width;
  out.height = c.height;
  const o = out.getContext('2d')!;
  const px = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
  o.fillStyle = '#f1e8d4';
  o.fillRect(0, 0, out.width, out.height);
  o.setTransform(dpr, 0, 0, dpr, -x0 * s * dpr, -y0 * s * dpr);
  const xs = Math.floor(x0);
  const ys = Math.floor(y0);
  const xe = Math.ceil(x0 + c.width / dpr / s);
  const ye = Math.ceil(y0 + c.height / dpr / s);
  for (let y = ys; y < ye; y++)
    for (let x = xs; x < xe; x++) {
      const cx = Math.min(c.width - 1, Math.max(0, Math.round(((x + 0.5 - x0) * s) * dpr)));
      const cy = Math.min(c.height - 1, Math.max(0, Math.round(((y + 0.5 - y0) * s) * dpr)));
      const i = (cy * c.width + cx) * 4;
      const r = px[i]!, g = px[i + 1]!, b = px[i + 2]!;
      // the symbol is chosen by the thread (its colour, roughly), and printed a little lighter than it
      const k = ((r >> 5) * 7 + (g >> 5) * 3 + (b >> 5)) % 6;
      o.strokeStyle = o.fillStyle = `rgb(${(r + 70) >> 1 | 0} ${(g + 60) >> 1 | 0} ${(b + 50) >> 1 | 0})`;
      o.lineWidth = s * 0.14;
      const X = x * s, Y = y * s, m = s * 0.25, M = s * 0.75;
      o.beginPath();
      if (k === 0) (o.moveTo(X + m, Y + m), o.lineTo(X + M, Y + M), o.moveTo(X + M, Y + m), o.lineTo(X + m, Y + M));
      else if (k === 1) o.arc(X + s / 2, Y + s / 2, s * 0.22, 0, Math.PI * 2);
      else if (k === 2) (o.moveTo(X + m, Y + M), o.lineTo(X + M, Y + m));
      else if (k === 3) (o.moveTo(X + s / 2, Y + m), o.lineTo(X + s / 2, Y + M), o.moveTo(X + m, Y + s / 2), o.lineTo(X + M, Y + s / 2));
      else if (k === 4) (o.moveTo(X + s / 2, Y + m), o.lineTo(X + M, Y + M), o.lineTo(X + m, Y + M), o.closePath());
      else o.rect(X + m, Y + m, s / 2, s / 2);
      if (k === 5) o.fill();
      else o.stroke();
    }
  // the grid: fine lines, and a bolder one every ten stitches
  o.lineWidth = Math.max(0.5, s * 0.04);
  o.strokeStyle = 'rgb(120 100 70 / 0.25)';
  o.beginPath();
  for (let x = xs; x <= xe; x++) (o.moveTo(x * s, ys * s), o.lineTo(x * s, ye * s));
  for (let y = ys; y <= ye; y++) (o.moveTo(xs * s, y * s), o.lineTo(xe * s, y * s));
  o.stroke();
  o.lineWidth = Math.max(1, s * 0.1);
  o.strokeStyle = 'rgb(120 100 70 / 0.5)';
  o.beginPath();
  for (let x = Math.ceil(xs / 10) * 10; x <= xe; x += 10) (o.moveTo(x * s, ys * s), o.lineTo(x * s, ye * s));
  for (let y = Math.ceil(ys / 10) * 10; y <= ye; y += 10) (o.moveTo(xs * s, y * s), o.lineTo(xe * s, y * s));
  o.stroke();
  return out;
}

/**
 * A living scene filling its box (the box gives the size; the scene is cropped around its focus, never stretched).
 * It runs while on screen, rests when hidden, and holds still for people who asked their device for less motion,
 * moving only for a moment after a touch.
 */
export function LivingView({ scene, progress = 1, class: cls, fps = 12, interactive = true, onTouch, start = 30, fit = 'cover', overlay, hits, cue, cueLength = 7, pulse, nap = false, reveal = 0, onFrame }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const cvs = useRef<HTMLCanvasElement>(null);
  const taps = useRef<Tap[]>([]);
  const view = useRef({ s: 4, x0: 0, y0: 0 });
  const clock = useRef(0);
  const wake = useRef(0);
  const prog = useRef(progress);
  prog.current = progress;
  const napping = useRef(nap);
  napping.current = nap;
  useEffect(() => {
    if (!pulse) return;
    taps.current = [...taps.current.slice(-10), { id: pulse.id, at: clock.current + start }];
    wake.current = clock.current + 2.5;
  }, [pulse?.n]);
  const touched = useRef(onTouch);
  touched.current = onTouch;
  const framed = useRef(onFrame);
  framed.current = onFrame;
  const over = useRef(overlay);
  over.current = overlay;

  useEffect(() => {
    const el = box.current!;
    const c = cvs.current!;
    const ctx = c.getContext('2d')!;
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;
    let visible = true;
    let last = -1;
    let dirty = true;
    let size = { w: 0, h: 0 };
    const t0 = performance.now();
    // the chart, while the scene is being stitched in (not for people who asked for less motion)
    let chart: HTMLCanvasElement | null = null;
    let revealing = reveal > 0 && !still.matches;
    const HOLD = 1; // the chart alone, before the needle starts (the screen's own wipe lifts meanwhile)
    if (cue) {
      taps.current = [{ id: cue, at: start }];
      wake.current = cueLength;
    }
    const resize = () => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dpr = Math.min(3, devicePixelRatio || 1);
      size = { w: r.width, h: r.height };
      c.width = Math.round(r.width * dpr);
      c.height = Math.round(r.height * dpr);
      view.current = frame(scene, r.width, r.height, fit);
      framed.current?.({ ...view.current });
      dirty = true;
      // a new size mid-reveal: the chart no longer fits, so the picture simply shows
      if (chart && (chart.width !== c.width || chart.height !== c.height)) revealing = false;
    };
    const paint = (now: number) => {
      raf = requestAnimationFrame(paint);
      clock.current = (now - t0) / 1000;
      if (!size.w || document.hidden || (!visible && last >= 0)) return;
      // held still: only the first frame, and a few seconds after each touch
      if (still.matches && !dirty && clock.current > wake.current) return;
      if (now - last < 1000 / fps - 2 && !dirty) return;
      last = now;
      dirty = false;
      const dpr = c.width / size.w;
      const { s, x0, y0 } = view.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size.w, size.h);
      ctx.translate(-x0 * s, -y0 * s);
      const st = { taps: taps.current, progress: prog.current, nap: napping.current };
      scene.draw(ctx, clock.current + start, s, st);
      over.current?.(ctx, clock.current + start, s, st);
      if (revealing) {
        chart ??= chartOf(c, s, x0, y0, dpr);
        const u = (clock.current - HOLD) / reveal;
        if (u >= 1) {
          revealing = false;
          chart = null;
          return;
        }
        // the stitches not sewn yet still show the chart
        const path = new Path2D();
        const xe = Math.ceil(x0 + size.w / s);
        const ye = Math.ceil(y0 + size.h / s);
        for (let y = Math.floor(y0); y < ye; y++) for (let x = Math.floor(x0); x < xe; x++) if (bayer(x, y) >= u) path.rect(x * s, y * s, s, s);
        ctx.save();
        ctx.clip(path);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(chart, 0, 0);
        ctx.restore();
        dirty = true;
      }
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();
    const io = new IntersectionObserver(([e]) => (visible = !!e?.isIntersecting));
    io.observe(el);
    raf = requestAnimationFrame(paint);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [scene, fps, start, fit, cue, reveal]);

  const at = (e: PointerEvent): [number, number] => {
    const r = box.current!.getBoundingClientRect();
    const { s, x0, y0 } = view.current;
    return [x0 + (e.clientX - r.left) / s, y0 + (e.clientY - r.top) / s];
  };
  const hitAt = (e: PointerEvent) => {
    const [x, y] = at(e);
    return [...(hits ?? []), ...scene.hits].find((h) => x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h);
  };

  return (
    <div
      ref={box}
      class={`living ${cls ?? ''}`}
      role="img"
      aria-label={scene.label}
      onPointerDown={
        interactive
          ? (e) => {
              const hit = hitAt(e);
              if (!hit) return;
              taps.current = [...taps.current.slice(-10), { id: hit.id, at: clock.current + start }];
              wake.current = clock.current + 3;
              touched.current?.(hit.id);
            }
          : undefined
      }
      onPointerMove={interactive ? (e) => ((e.currentTarget as HTMLElement).style.cursor = hitAt(e) ? 'pointer' : '') : undefined}
    >
      <canvas ref={cvs} />
    </div>
  );
}
