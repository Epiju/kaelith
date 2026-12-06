import { SPRITES, footOffset, stitchMarkup, spriteSize, type SpriteName } from './sprites.ts';

const cache = new Map<string, string>();

function markup(name: SpriteName, s: number) {
  const key = `${name}@${s}`;
  let m = cache.get(key);
  if (!m) {
    m = stitchMarkup(SPRITES[name], s);
    cache.set(key, m);
  }
  return m;
}

/**
 * A sprite inside an existing <svg>, positioned with x/y.
 * Characters stand on the ground: their feet stay at the same place whatever their height, unless `grounded` is false.
 */
export function StitchG({ name, s, x = 0, y = 0, flip = false, grounded = true, class: cls }: {
  name: SpriteName;
  s: number;
  x?: number;
  y?: number;
  flip?: boolean;
  grounded?: boolean;
  class?: string;
}) {
  const { w } = spriteSize(name, s);
  const y0 = y + (grounded ? footOffset(name, s) : 0);
  const t = flip ? `translate(${x + w},${y0}) scale(-1,1)` : `translate(${x},${y0})`;
  // markup is generated from our own sprite data, never from user input
  return <g class={cls} transform={t} dangerouslySetInnerHTML={{ __html: markup(name, s) }} />;
}

/** Ad-hoc embroidery: rows written in place (scenery that is not worth a named sprite). */
export function StitchRows({ rows, s, x = 0, y = 0, class: cls }: { rows: string[]; s: number; x?: number; y?: number; class?: string }) {
  const key = `${rows.join('|')}@${s}`;
  let m = cache.get(key);
  if (!m) {
    m = stitchMarkup(rows, s);
    cache.set(key, m);
  }
  return <g class={cls} transform={`translate(${x},${y})`} dangerouslySetInnerHTML={{ __html: m }} />;
}

/** A standalone sprite. */
export function Stitched({ name, s, label, class: cls }: { name: SpriteName; s: number; label?: string; class?: string }) {
  const { w, h } = spriteSize(name, s);
  return (
    <svg class={cls} width={w} height={h} viewBox={`0 0 ${w} ${h}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <StitchG name={name} s={s} grounded={false} />
    </svg>
  );
}
