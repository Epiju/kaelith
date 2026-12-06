import { SPRITES, stitchMarkup, spriteSize, type SpriteName } from './sprites.ts';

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

/** A sprite inside an existing <svg>, positioned with x/y. */
export function StitchG({ name, s, x = 0, y = 0, flip = false, class: cls }: {
  name: SpriteName;
  s: number;
  x?: number;
  y?: number;
  flip?: boolean;
  class?: string;
}) {
  const { w } = spriteSize(name, s);
  const t = flip ? `translate(${x + w},${y}) scale(-1,1)` : `translate(${x},${y})`;
  // markup is generated from our own sprite data, never from user input
  return <g class={cls} transform={t} dangerouslySetInnerHTML={{ __html: markup(name, s) }} />;
}

/** A standalone sprite. */
export function Stitched({ name, s, label, class: cls }: { name: SpriteName; s: number; label?: string; class?: string }) {
  const { w, h } = spriteSize(name, s);
  return (
    <svg class={cls} width={w} height={h} viewBox={`0 0 ${w} ${h}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <StitchG name={name} s={s} />
    </svg>
  );
}
