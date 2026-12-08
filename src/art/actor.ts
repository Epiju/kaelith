/**
 * The heroes as actors: named animations over the stitched frames, timed like stop-motion.
 * Everything moves on the fabric grid, a whole stitch at a time.
 */
import { HERO_FRAMES } from './heroFrames.ts';
import { flip, stitched } from './stitch.ts';

export type Who = 'ash' | 'jor' | 'did';
export type AnimName = 'idle' | 'walk' | 'wave' | 'cast' | 'sneeze' | 'nap';

interface Anim {
  /** frame names and how long each one stays, in seconds */
  seq: [string, number][];
  loop: boolean;
  /** stitches travelled per second while it plays (walks) */
  speed?: number;
}

const walk = (p: string, n: string, d: number): [string, number][] => [0, 1, 2, 3].map((k) => [`${p}.${n}${k}`, d]);

export const ANIMS: Record<Who, Partial<Record<AnimName, Anim>>> = {
  ash: {
    idle: { seq: [['ash.idle0', 0.9], ['ash.idle1', 0.55], ['ash.idle0', 1.4], ['ash.blink', 0.14], ['ash.idle0', 0.5], ['ash.idle1', 0.55]], loop: true },
    walk: { seq: walk('ash', 'walk', 0.13), loop: true, speed: 9 },
    wave: { seq: [['ash.wave0', 0.22], ['ash.wave1', 0.22]], loop: true },
    cast: { seq: [['ash.cast0', 0.16], ['ash.cast1', 0.14], ['ash.cast2', 0.14], ['ash.cast1', 0.14]], loop: true },
  },
  jor: {
    idle: { seq: [['jor.idle0', 1.1], ['jor.idle1', 0.55], ['jor.idle0', 0.8], ['jor.blink', 0.14], ['jor.idle0', 1.2], ['jor.idle1', 0.55]], loop: true },
    walk: { seq: walk('jor', 'walk', 0.13), loop: true, speed: 9 },
    wave: { seq: [['jor.wave0', 0.24], ['jor.wave1', 0.24]], loop: true },
    cast: { seq: [['jor.cast0', 0.16], ['jor.cast1', 0.14], ['jor.cast2', 0.14], ['jor.cast1', 0.14]], loop: true },
  },
  did: {
    idle: { seq: [['did.idle0', 0.18], ['did.idle1', 0.18], ['did.idle0', 0.18], ['did.idle1', 0.18], ['did.idle0', 1.6], ['did.blink', 0.14], ['did.idle0', 0.9]], loop: true },
    walk: { seq: walk('did', 'trot', 0.09), loop: true, speed: 13 },
    sneeze: { seq: [['did.idle0', 0.5], ['did.blink', 0.35], ['did.sneeze', 0.5], ['did.idle0', 0.6]], loop: true },
    // asleep: eyes shut, a slow breath
    nap: { seq: [['did.blink', 1.6], ['did.blink', 1.6]], loop: true },
  },
};

/** The frame of an animation at time t (seconds since it started). */
export function frameAt(who: Who, anim: AnimName, t: number): string {
  const a = ANIMS[who][anim] ?? ANIMS[who].idle!;
  const total = a.seq.reduce((n, [, d]) => n + d, 0);
  let u = a.loop ? t % total : Math.min(t, total - 1e-6);
  for (const [name, d] of a.seq) {
    if (u < d) return name;
    u -= d;
  }
  return a.seq[a.seq.length - 1]![0];
}

const flipped = new Map<string, string[]>();
export function frameRows(name: string, left = false): string[] {
  const rows = HERO_FRAMES[name]!;
  if (!left) return rows;
  let f = flipped.get(name);
  if (!f) flipped.set(name, (f = flip(rows)));
  return f;
}

/**
 * Draws an actor with its feet on (x, floor), in stitches, s pixels per stitch.
 * x is the centre of the sprite, rounded to the stitch so it sits on the fabric grid.
 */
export function drawActor(ctx: CanvasRenderingContext2D, who: Who, anim: AnimName, t: number, x: number, floor: number, s: number, left = false) {
  const name = frameAt(who, anim, t);
  const rows = frameRows(name, left);
  const img = stitched(rows, s, undefined, `${name}${left ? '<' : ''}`);
  const w = rows[0]!.length;
  const h = rows.length;
  const px = Math.round(x - w / 2) * s;
  const py = (floor - h) * s;
  ctx.drawImage(img, px, py, w * s, h * s);
}
