/**
 * The dolls on stage: a scene asks for "Ashaël waving at x, on this floor"; this picks the pose for that moment,
 * assembles the doll (with a talking mouth while she speaks), and stitches it at half the scene's stitch size:
 * the heroes are embroidered twice as finely as the world around them.
 */
import { ALL_THREADS } from '../palette.ts';
import { stitched } from '../stitch.ts';
import { compose, TOP, type Doll, type Rows } from './model.ts';
import ash from './ash.json';
import did from './did.json';
import jor from './jor.json';

export type Who = Doll['id'];
export type AnimName = 'idle' | 'walk' | 'wave' | 'cast' | 'sneeze' | 'nap' | 'talk';

export const DOLLS: Record<Who, Doll> = { jor: jor as unknown as Doll, ash: ash as unknown as Doll, did: did as unknown as Doll };

type Seq = [string, number][];
const walk = (d: number): Seq => [
  ['idle', d],
  ['stepL', d],
  ['idle', d],
  ['stepR', d],
];
const talk: Seq = [
  ['talk', 0.12],
  ['idle', 0.09],
  ['talk', 0.15],
  ['idle', 0.11],
];
/** each animation as poses and how long each one stays, in seconds, like stop-motion */
export const TIMELINES: Record<Who, Partial<Record<AnimName, Seq>>> = {
  jor: {
    idle: [
      ['idle', 0.5],
      ['breathe', 0.5],
      ['idle', 0.4],
      ['breathe', 0.5],
      ['blink', 0.12],
      ['idle', 0.6],
      ['breathe', 0.5],
    ],
    walk: walk(0.13),
    wave: [
      ['wave0', 0.16],
      ['wave1', 0.16],
    ],
    cast: [
      ['wave1', 0.3],
      ['wave0', 0.2],
    ],
    talk,
  },
  ash: {
    idle: [
      ['idle', 0.45],
      ['breathe', 0.5],
      ['idle', 0.5],
      ['breathe', 0.45],
      ['blink', 0.12],
      ['idle', 0.5],
      ['breathe', 0.5],
    ],
    walk: walk(0.13),
    wave: [
      ['wave0', 0.15],
      ['wave1', 0.15],
    ],
    cast: [
      ['wave1', 0.3],
      ['wave0', 0.2],
    ],
    talk,
  },
  did: {
    idle: [
      ['idle', 0.5],
      ['wag', 0.14],
      ['idle', 0.14],
      ['wag', 0.14],
      ['idle', 1.0],
      ['breathe', 0.5],
      ['blink', 0.12],
      ['idle', 0.6],
    ],
    walk: walk(0.09),
    sneeze: [
      ['idle', 0.4],
      ['blink', 0.3],
      ['sneeze', 0.5],
      ['idle', 0.6],
    ],
    nap: [
      ['blink', 1.2],
      ['nap', 1.2],
    ],
    talk,
  },
};

/** The pose of an animation at time t (seconds since it started). */
export function poseAt(who: Who, anim: AnimName, t: number): string {
  const seq = TIMELINES[who][anim] ?? TIMELINES[who].idle!;
  const total = seq.reduce((n, [, d]) => n + d, 0);
  let u = ((t % total) + total) % total;
  for (const [p, d] of seq) {
    if (u < d) return p;
    u -= d;
  }
  return seq[0]![0];
}

// ---------- who is speaking ----------
interface Speech {
  from: number;
  until: number;
  /** is the mouth open this many seconds into the line */
  open: (s: number) => boolean;
}
const speaking: Partial<Record<Who, Speech>> = {};
/** a hero starts speaking now (performance.now() in ms) for `ms`; the voice says when the mouth opens */
export function speak(who: Who, ms: number, open: (s: number) => boolean, from = performance.now()) {
  speaking[who] = { from, until: from + ms, open };
}
export function hush(who?: Who) {
  if (who) delete speaking[who];
  else for (const k of Object.keys(speaking) as Who[]) delete speaking[k];
}
export function mouthOpen(who: Who, now = performance.now()) {
  const s = speaking[who];
  if (!s || now < s.from || now > s.until) return false;
  return s.open((now - s.from) / 1000);
}

// ---------- drawing ----------
const charts = new Map<string, Rows>();
export type Accessory = 'scarf' | 'xmas';
const chartKey = (who: Who, pose: string, talking: boolean, left: boolean, accessory?: Accessory) =>
  `${who}:${pose}:${talking ? 1 : 0}:${left ? '<' : '>'}:${accessory ?? ''}`;
/** the doll's chart in a pose, mouth open or not, facing right or left (cached: the heroes do not change in play) */
export function chartOf(who: Who, pose: string, talking = false, left = false, accessory?: Accessory): Rows {
  const k = chartKey(who, pose, talking, left, accessory);
  let c = charts.get(k);
  if (!c) {
    const d = DOLLS[who];
    // Only dress this rendering. Replaying the opening still uses the original dolls.
    const dressed = accessory ? { ...d, off: d.off.filter(slot => slot !== accessory) } : d;
    c = compose(dressed, pose, talking && d.pieces['mouth.talk'] ? { mouth: 'mouth.talk' } : undefined);
    if (left) c = c.map((r) => [...r].reverse().join(''));
    charts.set(k, c);
  }
  return c;
}

/** the game's threads (scenery included), with the hero's own colours over them */
export const threadsOf = (who: Who) => ({ ...ALL_THREADS, ...DOLLS[who].colours });

/**
 * Draws a doll in a pose with the top-left of its standing pose at (x0, y0), in scene stitches, s pixels per scene
 * stitch (the doll's own stitches are half that).
 */
export function drawPose(ctx: CanvasRenderingContext2D, who: Who, pose: string, x0: number, y0: number, s: number, left = false, talking = false, accessory?: Accessory) {
  const rows = chartOf(who, pose, talking, left, accessory);
  const hs = s / 2;
  const img = stitched(rows, hs, threadsOf(who), `doll:${chartKey(who, pose, talking, left, accessory)}`);
  const w = rows[0]!.length;
  ctx.drawImage(img, x0 * s, (y0 - TOP / 2) * s, w * hs, rows.length * hs);
}

/**
 * Draws an actor with its feet on (x, floor), in scene stitches: x is the centre, rounded to the stitch so the hero sits
 * on the fabric grid. While the hero speaks, the mouth moves with the voice, whatever the animation.
 */
export function drawDoll(ctx: CanvasRenderingContext2D, who: Who, anim: AnimName, t: number, x: number, floor: number, s: number, left = false, accessory?: Accessory) {
  const d = DOLLS[who];
  const pose = poseAt(who, anim, t);
  drawPose(ctx, who, pose, Math.round(x - d.w / 4), floor - d.h / 2, s, left, mouthOpen(who), accessory);
}

/** The standing hero without the empty rows on top, for pictures drawn in SVG (feet on the last row). */
export function standing(who: Who): Rows {
  const rows = chartOf(who, 'idle');
  const first = rows.findIndex((r) => /[^. ]/.test(r));
  return rows.slice(Math.max(0, first));
}

/** One piece alone, its empty edges trimmed (a hat left on a peg). */
export function pieceAlone(who: Who, name: string): Rows {
  const rows = DOLLS[who].pieces[name]?.rows ?? [];
  const full = rows.filter((r) => /[^. ]/.test(r));
  if (!full.length) return [];
  const w = Math.max(...full.map((r) => r.length));
  const filled = (x: number) => full.some((r) => r[x] !== undefined && r[x] !== '.' && r[x] !== ' ');
  let a = 0;
  let b = w - 1;
  while (a < b && !filled(a)) a++;
  while (b > a && !filled(b)) b--;
  return full.map((r) => r.padEnd(w, '.').slice(a, b + 1));
}

/** Rows of fine stitches (half the scene's) with their top-left at (x, y), in scene stitches. */
export function drawFine(ctx: CanvasRenderingContext2D, rows: Rows, key: string, x: number, y: number, s: number, who?: Who) {
  if (!rows.length) return;
  const hs = s / 2;
  const img = stitched(rows, hs, who ? threadsOf(who) : ALL_THREADS, `fine:${key}`);
  ctx.drawImage(img, x * s, y * s, rows[0]!.length * hs, rows.length * hs);
}
