import { useMemo } from 'preact/hooks';
import { stitchMarkup, SPRITES, THREADS, type SpriteName } from './sprites.ts';

const GREY = Object.fromEntries(Object.keys(THREADS).map((k) => [k, '#CBBFA6']));

/** A badge patch: a stitched round with the badge's picture, grey until earned. */
export function Patch({ icon, earned, size = 56 }: { icon: SpriteName; earned: boolean; size?: number }) {
  const rows = SPRITES[icon];
  const w = Math.max(...rows.map((r) => r.length));
  const h = rows.length;
  const s = Math.min(30 / w, 30 / h);
  const markup = useMemo(() => {
    return stitchMarkup(rows, s, earned ? THREADS : GREY);
  }, [icon, earned]);
  return (
    <svg class={`patch ${earned ? 'earned' : ''}`} width={size} height={size} viewBox="0 0 56 56" aria-hidden="true">
      <circle cx="28" cy="28" r="26" class="patch-bg" />
      <circle cx="28" cy="28" r="22.5" class="patch-stitch" />
      <g transform={`translate(${28 - (w * s) / 2},${28 - (h * s) / 2})`} dangerouslySetInnerHTML={{ __html: markup }} />
    </svg>
  );
}
