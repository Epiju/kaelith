import { SPRITES, footOffset, stitchMarkup, spriteSize, type SpriteName } from './sprites.ts';
import { standing, threadsOf, type Who } from './dolls/index.ts';

const cache = new Map<string, string>();

/** the heroes are drawn from their dolls, twice as finely as the rest */
const DOLL: Partial<Record<SpriteName, Who>> = { ashael: 'ash', jorren: 'jor', diddy: 'did' };
const FOOT: Partial<Record<SpriteName, number>> = { ashael: 24, jorren: 24 };

function markup(name: SpriteName, s: number) {
  const key = `${name}@${s}`;
  let m = cache.get(key);
  if (!m) {
    const who = DOLL[name];
    m = who ? stitchMarkup(standing(who), s / 2, threadsOf(who)) : stitchMarkup(SPRITES[name], s);
    cache.set(key, m);
  }
  return m;
}
function size(name: SpriteName, s: number) {
  const who = DOLL[name];
  if (!who) return spriteSize(name, s);
  const rows = standing(who);
  return { w: (rows[0]!.length * s) / 2, h: (rows.length * s) / 2 };
}
function foot(name: SpriteName, s: number) {
  const f = FOOT[name];
  if (!DOLL[name]) return footOffset(name, s);
  return f ? f * s - size(name, s).h : 0;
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
  const { w } = size(name, s);
  const y0 = y + (grounded ? foot(name, s) : 0);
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
  const { w, h } = size(name, s);
  return (
    <svg class={cls} width={w} height={h} viewBox={`0 0 ${w} ${h}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <StitchG name={name} s={s} grounded={false} />
    </svg>
  );
}
