/**
 * Heroes as paper dolls of stitches. A hero is a set of pieces (small charts, one character per stitch, the game's
 * thread letters), each with the place it sits in the standing pose. A pose swaps some pieces for others (eyes shut,
 * an arm up, a foot lifted) and moves some (a breath lifts the upper body by a stitch). Accessories are pieces that can
 * be switched off. Colours go through the hero's own table over the game's threads.
 *
 * The heroes' files (jor.json, ash.json, did.json) are what the stitch editor of the mock-up lab exports: a piece
 * changed there is pasted here as it is, and every pose follows.
 */
export type Rows = string[];

export interface Piece {
  rows: Rows;
  /** where its top-left stitch sits in the standing pose, in the hero's stitches */
  x: number;
  y: number;
  /** drawn from back to front by this number */
  z: number;
  /** an accessory: can be switched off */
  acc?: boolean;
  /** a variant of another piece (e.g. "armL" for "armL.wave0"): it takes that piece's place in a pose */
  of?: string;
  /** moves with this piece when a pose moves it (a new hat follows the head's breath) */
  with?: string;
}

export interface PoseSpec {
  /** slot → the piece that fills it in this pose */
  swap?: Record<string, string>;
  /** piece → stitches moved */
  move?: Record<string, [number, number]>;
}

export interface Doll {
  id: 'jor' | 'ash' | 'did';
  name: string;
  /** the standing pose's size, in the hero's stitches (half the scene's), feet on the bottom row */
  w: number;
  h: number;
  pieces: Record<string, Piece>;
  poses: Record<string, PoseSpec>;
  /** thread letter → colour, over the game's threads */
  colours: Record<string, string>;
  /** accessories switched off */
  off: string[];
}

/** empty rows above the standing pose, for a breath, a raised arm or a tall hat */
export const TOP = 4;

export interface Placed {
  name: string;
  slot: string;
  p: Piece;
  dx: number;
  dy: number;
}

/** The pieces a pose shows, back to front, with how far the pose moves each. `extra` swaps more (a mouth talking). */
export function placed(d: Doll, pose = 'idle', extra?: Record<string, string>): Placed[] {
  const spec = d.poses[pose] ?? {};
  return Object.entries(d.pieces)
    .filter(([, p]) => !p.of)
    .map(([slot, p]) => {
      const name = extra?.[slot] ?? spec.swap?.[slot] ?? slot;
      const q = d.pieces[name] ?? p;
      const [dx, dy] = spec.move?.[slot] ?? spec.move?.[name] ?? (q.with ? spec.move?.[q.with] : undefined) ?? [0, 0];
      return { name, slot, p: q, dx, dy };
    })
    .filter(({ slot, p }) => !(p.acc && d.off.includes(slot)) && p.rows.length > 0)
    .sort((a, b) => a.p.z - b.p.z);
}

/** One chart from a doll in a pose, TOP empty rows above the standing pose. */
export function compose(d: Doll, pose = 'idle', extra?: Record<string, string>): Rows {
  const g = Array.from({ length: d.h + TOP }, () => Array<string>(d.w).fill('.'));
  for (const { p, dx, dy } of placed(d, pose, extra)) {
    p.rows.forEach((r, y) => {
      for (let x = 0; x < r.length; x++) {
        const c = r[x]!;
        if (c === '.' || c === ' ') continue;
        const row = g[p.y + y + dy + TOP];
        const gx = p.x + x + dx;
        if (row && gx >= 0 && gx < d.w) row[gx] = c;
      }
    });
  }
  return g.map((r) => r.join(''));
}
