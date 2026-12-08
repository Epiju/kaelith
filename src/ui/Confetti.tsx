import { useMemo } from 'preact/hooks';

/** A burst of little cross-stitches, flying out from (x, y) and falling. `spread` scales how far they fly. */
export function Confetti({ x, y, n = 16, spread = 1 }: { x: number; y: number; n?: number; spread?: number }) {
  const bits = useMemo(
    () =>
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
        const r = (50 + Math.random() * 60) * spread;
        return { dx: Math.cos(a) * r, dy: Math.sin(a) * r - 30 * spread, c: ['#F2B21B', '#0E7C7B', '#9E1F1A', '#E98A86', '#2C6FB7', '#FFE38A'][i % 6]!, rot: Math.random() * 360 };
      }),
    [],
  );
  return (
    <span class="confetti" style={{ left: `${x}px`, top: `${y}px` }} aria-hidden="true">
      {bits.map((b, i) => (
        <i key={i} style={{ '--dx': `${b.dx}px`, '--dy': `${b.dy}px`, '--c': b.c, '--rot': `${b.rot}deg` }} />
      ))}
    </span>
  );
}
