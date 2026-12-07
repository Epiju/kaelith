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
}

/**
 * A living scene filling its box (the box gives the size; the scene is cropped around its focus, never stretched).
 * It runs while on screen, rests when hidden, and holds still for people who asked their device for less motion,
 * moving only for a moment after a touch.
 */
export function LivingView({ scene, progress = 1, class: cls, fps = 12, interactive = true, onTouch, start = 30, fit = 'cover', overlay, hits }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const cvs = useRef<HTMLCanvasElement>(null);
  const taps = useRef<Tap[]>([]);
  const view = useRef({ s: 4, x0: 0, y0: 0 });
  const clock = useRef(0);
  const wake = useRef(0);
  const prog = useRef(progress);
  prog.current = progress;
  const touched = useRef(onTouch);
  touched.current = onTouch;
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
    const resize = () => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dpr = Math.min(3, devicePixelRatio || 1);
      size = { w: r.width, h: r.height };
      c.width = Math.round(r.width * dpr);
      c.height = Math.round(r.height * dpr);
      view.current = frame(scene, r.width, r.height, fit);
      dirty = true;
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
      const st = { taps: taps.current, progress: prog.current };
      scene.draw(ctx, clock.current + start, s, st);
      over.current?.(ctx, clock.current + start, s, st);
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
  }, [scene, fps, start, fit]);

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
