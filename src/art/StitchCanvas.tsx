import { useEffect, useRef } from 'preact/hooks';

/**
 * A canvas that redraws itself every frame while it is on screen. draw() works in CSS pixels;
 * the canvas is sized for the screen's pixel ratio. It stops when hidden or scrolled away.
 */
export function StitchCanvas({
  width,
  height,
  draw,
  class: cls,
  label,
  fps = 30,
}: {
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, t: number) => void;
  class?: string;
  label?: string;
  fps?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;
  useEffect(() => {
    const c = ref.current!;
    const dpr = Math.min(3, devicePixelRatio || 1);
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);
    const ctx = c.getContext('2d')!;
    let raf = 0;
    let visible = true;
    let last = -1;
    const t0 = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible && last >= 0) return; // off screen: keep the last frame (but always draw a first one)
      if (now - last < 1000 / fps - 2) return;
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      drawRef.current(ctx, (now - t0) / 1000);
    };
    raf = requestAnimationFrame(loop);
    const io = new IntersectionObserver(([e]) => (visible = !!e?.isIntersecting));
    io.observe(c);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [width, height, fps]);
  return <canvas ref={ref} class={cls} style={{ width: `${width}px`, height: `${height}px` }} role={label ? 'img' : undefined} aria-label={label} />;
}
