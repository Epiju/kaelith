/**
 * The Citadel of Thistles: a summer night in the Kingdom of Thistles, at the foot of the citadel on its rock.
 * From a terrace above the gardens, the three of them look up at it: the castle on the old volcano, the old town
 * climbing its spine with all its windows lit and the crowned spire, the white and red cottages under the esplanade.
 * On the esplanade the bards have built their stage, and over it floats their die of twenty faces.
 * Each word found turns the die one face closer to twenty.
 *
 * Little secrets: the die (it rolls, and sometimes lands on twenty), the cannon that fires at one o'clock, the flag,
 * the piper in the gardens, the stone unicorn, the bookshop with a lighthouse on its sign (a book flies off like a
 * bird), the two glasses on the ledge, the passing rain cloud, and Diddy.
 */
import { Grid, rng } from '../art/grid.ts';
import { ASH_BACK, JOR_BACK } from '../art/backs.ts';
import { SPRITES } from '../art/sprites.ts';
import { brushes, phase, run, type Hit, type LivingScene, type Pt, type SceneState } from './kit.ts';

export const W = 160;
export const H = 90;

const LEDGE = 80; // the terrace's stone ledge, where they lean
const ROCK_TOP = (x: number) => 31 + Math.round(1.2 * Math.sin(x / 7) + 0.8 * Math.sin(x / 3.1));
const DIE = { x: 44, y: 2 }; // the bards' die, 17 × 17
const STAGE = { x: 45, y: 25 }; // 18 × 9
const GUN = { x: 104, y: 33 };
const FLAG = { x: 88, y: 0 };

/* ---------- the heroes, from behind ---------- */

/** heads turned to each other: the hat and head shift a stitch, the shoulders stay */
const turn = (rows: string[], head: number, dx: number) => rows.map((r, i) => (i >= head ? r : dx > 0 ? ('.'.repeat(dx) + r).slice(0, r.length) : (r + '.'.repeat(-dx)).slice(-dx)));
const ASH_TURN = turn(ASH_BACK, 16, 1);
const JOR_TURN = turn(JOR_BACK, 15, -1);

const DIDDY = SPRITES.diddy;
const DIDDY_WAG = DIDDY.map((r, i) => (i === 10 ? r.slice(0, 16) + '.RR.' : i === 11 ? r.slice(0, 16) + 'RRCR' : r));
const DIDDY_BLINK = DIDDY.map((r, i) => (i === 6 ? r.replace(/K/g, 'R') : r));

/** A piper in the gardens, kilt and drones, small and far. */
const PIPER = ['..K.K', '.KKKK', '.LL.K', 'KKKKK', 'KBBK.', '.KK..', '8888.', '8@88.', '.L.L.', '.K.K.'];
const PIPER_B = ['.K.K.', '.KKKK', '.LL.K', 'KKKKK', 'KBBK.', '.KK..', '8888.', '8@88.', '.L.L.', '.K.K.'];
/** the stone unicorn on the gate pillar */
const UNICORN = [
  '......E.....',
  '.....E......',
  '...~xxx.....',
  '..~~xKxx....',
  '.~~.xxxxx...',
  '.~..xx.xx...',
  '....xx......',
  '...xxxxxxx~.',
  '..xxxxxxxx.~',
  '..xxxxxxxx..',
  '..x.x..x.x..',
  '..x.x..x.x..',
];
/** a book flying off like a bird, two frames */
const BOOK_UP = ['8.8', '888', '.b.'];
const BOOK_DOWN = ['.b.', '888', '8.8'];
/** two glasses on the ledge: a dark ale and a golden one */
const GLASSES = ['~~...~~', 'pp...bb', 'pp...bb', 'pp...bb', 'oo...ll'];

/* ---------- the die ---------- */

const DIGITS: Record<string, string[]> = {
  '0': ['###', '#.#', '#.#', '#.#', '###'],
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['###', '..#', '###', '#..', '###'],
  '3': ['###', '..#', '.##', '..#', '###'],
  '4': ['#.#', '#.#', '###', '..#', '..#'],
  '5': ['###', '#..', '###', '..#', '###'],
  '6': ['###', '#..', '###', '#.#', '###'],
  '7': ['###', '..#', '.#.', '.#.', '.#.'],
  '8': ['###', '#.#', '###', '#.#', '###'],
  '9': ['###', '#.#', '###', '..#', '###'],
};

/**
 * The die, front on: an icosahedron seen face first, ten faces showing around the one with the number.
 * Its edges are lines of pale thread; the faces catch the light in turn as if it slowly turned.
 */
const D_V = { T: [8, 0], UR: [16, 4], LR: [16, 12], B: [8, 16], LL: [0, 12], UL: [0, 4], A: [8, 4], BL: [3, 12], BR: [13, 12] } as const;
type DV = keyof typeof D_V;
const D_FACES: DV[][] = [
  ['UL', 'T', 'A'],
  ['T', 'UR', 'A'],
  ['UR', 'BR', 'A'],
  ['UR', 'LR', 'BR'],
  ['LR', 'B', 'BR'],
  ['B', 'BL', 'BR'],
  ['B', 'LL', 'BL'],
  ['LL', 'UL', 'BL'],
  ['UL', 'A', 'BL'],
];
const D_EDGES: [DV, DV][] = [
  ['T', 'UR'], ['UR', 'LR'], ['LR', 'B'], ['B', 'LL'], ['LL', 'UL'], ['UL', 'T'],
  ['A', 'BL'], ['BL', 'BR'], ['BR', 'A'],
  ['A', 'T'], ['A', 'UL'], ['A', 'UR'], ['BL', 'UL'], ['BL', 'LL'], ['BL', 'B'], ['BR', 'UR'], ['BR', 'LR'], ['BR', 'B'],
];
function dieRows(shade: number, gold: boolean): string[] {
  const g = new Grid(17, 17);
  const tones = gold ? ['O', 'Y', 'E', 'Y'] : ['3', '4', '@', '4'];
  D_FACES.forEach((f, k) => g.poly(f.map((v) => [D_V[v][0] + 0.5, D_V[v][1] + 0.5] as [number, number]), tones[(k + shade) % tones.length]!));
  g.poly(
    [
      [8.5, 4.5],
      [13.5, 12.5],
      [3.5, 12.5],
    ],
    gold ? 'y' : '^',
  );
  for (const [a, b] of D_EDGES) g.line(D_V[a][0], D_V[a][1], D_V[b][0], D_V[b][1], gold ? 'w' : 'i');
  return g.rows();
}

/** A number written on the face of the die, in stitches. */
function numberPts(n: number, x: number, y: number): Pt[] {
  const s = String(n);
  const w = s.length * 4 - 1;
  const pts: Pt[] = [];
  [...s].forEach((d, k) =>
    DIGITS[d]!.forEach((row, j) => {
      for (let i = 0; i < 3; i++) if (row[i] === '#') pts.push([x - Math.floor(w / 2) + k * 4 + i, y + j]);
    }),
  );
  return pts;
}

/* ---------- the chart ---------- */

function buildBase(): Grid {
  const g = new Grid(W, H);
  const r = rng(11);

  // a summer night in the north: the sky never quite goes dark, the west still warm behind the citadel
  g.vgrad(0, W - 1, [
    [0, '0'],
    [9, '1'],
    [22, '2'],
    [34, '3'],
    [43, '4'],
    [49, '5'],
    [54, '6'],
    [60, '6'],
  ]);
  for (let k = 0; k < 14; k++) g.set(Math.floor(r() * W), Math.floor(r() * 18), r() < 0.25 ? 'y' : 'i');

  // ---- the old town, climbing the volcano's spine towards the citadel: tall houses, lit windows ----
  for (let x = 0; x < 50; ) {
    const w = 3 + Math.floor(r() * 5);
    const top = Math.round(44 - (x / 50) * 8 + r() * 4 - (r() < 0.25 ? 3 : 0));
    g.rect(x, top, w, 60 - top, x % 2 ? '1' : '0');
    if (r() < 0.5) g.set(x + Math.floor(w / 2), top - 1, '0'); // a chimney stack
    if (r() < 0.3) {
      // crow-stepped gable
      g.hline(x + 1, x + w - 2, top - 1, '0');
      g.set(x + Math.floor(w / 2), top - 2, '0');
    }
    for (let y = top + 2; y < 56; y += 3) for (let i = x + 1; i < x + w - 1; i += 2) if (r() < 0.42) g.set(i, y, r() < 0.7 ? '7' : 'l');
    x += w;
  }
  // the crowned spire of the old cathedral
  // its tower, and the open crown of arches on top
  const SG = 19;
  g.rect(SG - 2, 30, 5, 16, '1');
  g.hline(SG - 3, SG + 3, 29, '1');
  g.line(SG - 3, 29, SG, 23, '1');
  g.line(SG + 3, 29, SG, 23, '1');
  g.line(SG - 1, 29, SG, 25, '1');
  g.line(SG + 1, 29, SG, 25, '1');
  g.vline(SG, 19, 23, '1');
  g.set(SG - 3, 28, '1');
  g.set(SG + 3, 28, '1');
  g.set(SG, 18, 'E');
  g.set(SG, 33, '7');
  g.set(SG, 37, 'l');

  // ---- the rock: an old volcano, black basalt, a little moss on its ledges ----
  g.ridge(52, W - 1, (x) => (x < 66 ? ROCK_TOP(x) + (66 - x) * 1.3 : ROCK_TOP(x)), 62, '0');
  // the basalt in columns and ledges, lit a little on the west by the last of the sun
  g.vgrad(110, W - 1, [
    [30, '1'],
    [44, '1'],
    [60, '0'],
  ], (x, y) => g.get(x, y) === '0' && (x + Math.floor(y / 3)) % 4 !== 0);
  const rk = rng(5);
  // basalt columns: long vertical seams, and a few mossy ledges
  for (let x = 58; x < W; x += 5 + Math.floor(rk() * 5)) {
    const y0 = ROCK_TOP(x) + 3 + Math.floor(rk() * 4);
    g.vline(x, y0, y0 + 8 + Math.floor(rk() * 14), '1');
  }
  for (let k = 0; k < 26; k++) {
    const x = 56 + Math.floor(rk() * 104);
    const y = ROCK_TOP(x) + 4 + Math.floor(rk() * 20);
    if (g.get(x, y) !== '0' && g.get(x, y) !== '1') continue;
    g.hline(x, x + 1 + Math.floor(rk() * 3), y, rk() < 0.6 ? '2' : 'j');
  }
  for (let y = 33; y < 58; y++) for (let x = 150; x < W; x++) if (g.get(x, y) === '1' && (x * 3 + y) % 7 === 0) g.set(x, y, '3');

  // ---- the citadel on top ----
  const stone = 'Z';
  const lit = 'A';
  const wallTop = (x: number) => ROCK_TOP(x) - 1;
  // curtain wall along the cliff, with its crenels
  for (let x = 70; x < W; x++) {
    g.vline(x, wallTop(x) - 3, wallTop(x) + 1, x % 9 < 2 ? 'V' : stone);
    if (x % 2 === 0) g.set(x, wallTop(x) - 4, stone);
  }
  // the half-moon battery: a great curved wall
  g.ellipse(78, 26, 9, 6, stone);
  g.rect(69, 26, 19, 7, stone);
  for (let x = 70; x < 87; x++) g.set(x, 20 + Math.round(Math.abs(x - 78) * 0.42), lit);
  for (let x = 70; x < 87; x += 2) g.set(x, 19 + Math.round(Math.abs(x - 78) * 0.42), stone);
  // the palace tower, its flagpole
  g.rect(84, 8, 8, 22, stone);
  g.rect(83, 7, 10, 2, 'V');
  for (let x = 83; x < 93; x += 2) g.set(x, 6, 'V');
  g.vline(FLAG.x, 0, 6, 'K');
  for (const y of [11, 15, 19, 23]) {
    g.set(86, y, 'l');
    g.set(89, y, '7');
  }
  g.vline(91, 8, 29, lit);
  // the great hall: a steep slate roof, tall windows
  g.rect(92, 17, 22, 13, stone);
  g.poly(
    [
      [91, 17],
      [114, 17],
      [111, 10],
      [94, 10],
    ],
    '2',
  );
  g.hline(94, 110, 10, '3');
  g.vline(96, 6, 10, 'V');
  g.vline(108, 6, 10, 'V');
  g.set(96, 5, 'V');
  g.set(108, 5, 'V');
  for (let x = 94; x < 113; x += 3) {
    g.vline(x, 19, 22, 'l');
    g.vline(x, 25, 26, '7');
  }
  g.vline(113, 17, 29, lit);
  // a lower block, then the long barracks with rows of windows
  g.rect(114, 22, 8, 8, 'V');
  g.rect(122, 16, 30, 14, stone);
  g.rect(121, 14, 32, 2, '2');
  for (let y = 18; y < 29; y += 3) for (let x = 124; x < 151; x += 3) if ((x * 7 + y) % 5) g.set(x, y, (x + y) % 3 ? 'l' : '7');
  g.vline(151, 14, 29, lit);
  g.rect(153, 21, 6, 9, stone);
  g.set(153, 20, stone);
  g.set(155, 20, stone);
  g.set(157, 20, stone);
  // the one o'clock gun on its battery, looking out over the gardens
  g.hline(GUN.x, GUN.x + 5, GUN.y, 'K');
  g.set(GUN.x + 4, GUN.y + 1, 'V');
  g.set(GUN.x + 1, GUN.y + 1, 'V');

  // ---- the esplanade: the bards' stage and the crowd ----
  g.poly(
    [
      [40, 36],
      [70, 32],
      [70, 35],
      [40, 39],
    ],
    'Z',
  );
  g.line(40, 36, 70, 32, 'A');
  // the stage: a truss, warm light under it, the bards at their long table
  const S0 = STAGE;
  g.rect(S0.x, S0.y, 18, 9, '0');
  g.vgrad(S0.x + 1, S0.x + 16, [
    [S0.y + 1, '6'],
    [S0.y + 5, '7'],
    [S0.y + 8, 'l'],
  ]);
  for (let x = S0.x; x < S0.x + 18; x += 2) g.set(x, S0.y - 1, '0');
  g.hline(S0.x + 3, S0.x + 14, S0.y + 6, 'p');
  for (const bx of [4, 6, 9, 11, 13]) {
    g.set(S0.x + bx, S0.y + 4, '1');
    g.set(S0.x + bx, S0.y + 5, bx % 2 ? '8' : 'v');
  }
  // white and red cottages under the esplanade, gables and a turret
  g.rect(28, 41, 8, 12, 'x');
  g.poly(
    [
      [27, 41],
      [31.5, 35],
      [36, 41],
    ],
    '8',
  );
  g.rect(36, 38, 7, 15, '~');
  g.poly(
    [
      [35, 38],
      [39.5, 33],
      [44, 38],
    ],
    'o',
  );
  g.hline(36, 42, 43, 'o');
  g.vline(39, 38, 52, 'o');
  g.rect(43, 42, 6, 11, 'x');
  g.rect(42, 41, 8, 1, '8');
  g.rect(44, 37, 3, 5, '~');
  g.poly(
    [
      [43.5, 37],
      [45.5, 32],
      [47.5, 37],
    ],
    '8',
  );
  for (const [wx, wy] of [[30, 44], [33, 44], [30, 48], [37, 40], [41, 46], [45, 45], [47, 49], [37, 49]] as const) g.set(wx, wy, (wx + wy) % 3 ? 'l' : '7');

  // ---- the gardens below: trees in the dusk, lamps along the paths ----
  const tr = rng(23);
  for (let k = 0; k < 50; k++) {
    const x = Math.floor(tr() * W);
    const y = 57 + Math.floor(tr() * 14);
    g.ellipse(x, y, 4 + tr() * 5, 3 + tr() * 3, tr() < 0.5 ? 'j' : '0');
  }
  for (let k = 0; k < 70; k++) {
    const x = Math.floor(tr() * W);
    const y = 54 + Math.floor(tr() * 16);
    if (g.get(x, y) === 'j' || g.get(x, y) === '0') g.hline(x, x + 1, y, tr() < 0.7 ? 'd' : '9');
  }
  for (const lx of [22, 58, 96, 124]) {
    g.vline(lx, 66, 76, 'K');
    g.set(lx, 65, 'l');
  }

  // ---- the terrace: a stone ledge across the front, balusters below ----
  g.rect(0, LEDGE, W, 2, 'A');
  g.speckle(0, LEDGE, W, 2, 'A', '#', 5, 3);
  g.rect(0, LEDGE + 2, W, H - LEDGE - 2, '&');
  for (let x = 2; x < W; x += 6) {
    g.rect(x, LEDGE + 3, 3, 6, 'Z');
    g.hline(x + 1, x + 1, LEDGE + 5, 'A');
  }
  g.rect(0, LEDGE + 2, W, 1, 'V');

  // ---- the gate pillar with its unicorn (left), the bookshop (right) ----
  g.rect(3, 60, 10, LEDGE - 60, 'Z');
  g.rect(2, 59, 12, 2, 'A');
  g.speckle(3, 61, 10, 19, 'Z', '#', 6, 9);
  g.stamp(UNICORN, 2, 47);
  // the little bookshop that has opinions: green front, a lighthouse on the sign, books in the lit window
  g.rect(136, 52, 24, LEDGE - 52, 'j');
  g.rect(135, 51, 25, 3, 'd');
  g.rect(139, 52, 21, 1, 'b');
  // the lighthouse on the sign
  g.vline(146, 49, 53, 'x');
  g.set(146, 50, '8');
  g.set(146, 52, '8');
  g.set(146, 48, 'l');
  g.rect(139, 57, 18, 15, 'l');
  const bk = rng(4);
  const spines = ['8', 'v', 'b', 'd', '5', 'o', 'T', '@'];
  for (const shelf of [60, 66]) {
    for (let x = 140; x < 156; x++) {
      const h = 3 + Math.floor(bk() * 3);
      if (bk() < 0.85) g.vline(x, shelf + 5 - h, shelf + 4, spines[Math.floor(bk() * spines.length)]!);
    }
    g.hline(139, 156, shelf + 5, 'p');
  }
  g.vline(138, 55, 79, 'p');
  g.vline(157, 55, 79, 'p');
  return g;
}

let base: Grid | null = null;
const rows = () => (base ??= buildBase()).rows();

/* ---------- what moves ---------- */

function draw(ctx: CanvasRenderingContext2D, t: number, s: number, { taps, progress, nap }: SceneState) {
  const b = brushes(ctx, s, t, taps);
  const { dots, sprite, since, glow } = b;
  b.chart(rows(), 'chardons');
  // the finale: the die rolls high... and lands (at 1.2 s) on a natural twenty. The crowd goes wild, the gun goes off
  const fin = since('finale');
  const roar = fin > 1.25 && fin < 6.5;

  // the last of the sun behind the citadel; the sky deepens slowly
  glow(158, 52, 70, '#ff9d6b', 0.12);

  // stars come out one by one
  const sr = rng(8);
  for (let k = 0; k < 10; k++) {
    const x = Math.floor(sr() * W);
    const y = Math.floor(sr() * 20);
    if (phase(t, 4 + sr() * 5, k) < 0.15) dots([[x, y]], 'w');
  }

  // a gull crosses now and then
  const gp = phase(t, 47, 9);
  if (gp < 0.5) {
    const gx = Math.round(W + 4 - gp * 2 * (W + 12));
    const flap = phase(t, 0.5) < 0.5;
    dots(flap ? [[gx, 14], [gx + 1, 13], [gx + 2, 14]] : [[gx, 13], [gx + 1, 14], [gx + 2, 13]], 'w', 0.8);
  }

  // ---- the stage: light beams sweep the sky, the crowd's little lights twinkle ----
  // two beams lean out from the stage corners and sweep slowly, fading as they climb
  const beams: [string, number, number, number][] = [
    ['@', 0.21, 0, 0],
    ['X', 0.27, 2.1, 17],
  ];
  for (const [c, speed, off, bx] of beams) {
    const a = -Math.PI / 2 + (bx ? 0.45 : -0.45) + Math.sin(t * speed * (roar ? 6 : 1) + off) * 0.35;
    for (let d = 2; d < 30; d += 2) dots([[STAGE.x + bx + Math.cos(a) * d, STAGE.y - 1 + Math.sin(a) * d]], roar ? 'y' : c, (roar ? 0.5 : 0.26) * (1 - d / 32));
  }
  glow(STAGE.x + 9, STAGE.y + 6, 12, '#ffc070', 0.22);
  // the bards lean over their table: one of them stands up now and then to tell
  const teller = Math.floor(t / 6) % 5;
  if (phase(t, 6) < 0.6) dots([[STAGE.x + [4, 6, 9, 11, 13][teller]!, STAGE.y + 3]], '1');
  // the crowd: little heads, and the lights of their crystals held up
  const cr = rng(31);
  for (let k = 0; k < 36; k++) {
    const x = 46 + Math.floor(cr() * 27);
    const y = 36 + Math.floor(cr() * 2);
    const head = ['1', '2', '0', '3'][Math.floor(cr() * 4)]!;
    // (in the roar, they jump, and every crystal is held up)
    const hop = roar && (k + Math.floor(t * 6)) % 2 ? 1 : 0;
    dots([[x, y - hop]], head);
    const lit = cr() < 0.5 ? 'w' : 'y';
    if (roar || phase(t, 3 + cr() * 4, k * 0.7) < 0.2) dots([[x, y - 1 - hop]], lit, 0.9);
  }

  // depth: the summer night between the terrace and the citadel (the bards' die stays bright: it is magic)
  b.haze(0, 0, W, 64, '#2e3260', 0.4);

  // ---- the die over the esplanade: it bobs, its facets catch the light; each word turns it one face closer to twenty ----
  const roll = since('die');
  const rolling = roll < 1.3 || fin < 1.2;
  const bob = phase(t, 3.4) < 0.5 ? 0 : 1;
  const resting = Math.max(1, Math.min(20, 1 + Math.round(progress * 19)));
  // when touched it rolls and lands on a number of its own; at the end of the island it always shows twenty
  const landed = roll < 6 ? 1 + (Math.floor(taps.length * 7.3 + (taps[taps.length - 1]?.at ?? 0) * 13) % 20) : resting;
  const shown = rolling ? 1 + (Math.floor(t * 17) % 20) : fin < 9 || (progress >= 1 && roll >= 6) ? 20 : landed;
  const gold = shown === 20 && !rolling;
  const shade = rolling ? Math.floor(t * 14) % 6 : Math.floor(t / 1.7) % 6;
  const dy = DIE.y + bob - (fin < 1.2 ? Math.round(Math.sin((fin / 1.2) * Math.PI) * 3) : rolling ? Math.round(Math.sin((roll / 1.3) * Math.PI) * 4) : 0);
  if (fin >= 1.2 && fin < 1.9) {
    // the landing: a flash of gold and a ring of light
    const u = (fin - 1.2) / 0.7;
    glow(DIE.x + 8.5, dy + 8.5, 40, '#ffd27a', 0.8 * (1 - u));
    const ring: Pt[] = [];
    for (let a = 0; a < 24; a++) ring.push([DIE.x + 8.5 + Math.cos(a / 3.82) * (10 + u * 30), dy + 8.5 + Math.sin(a / 3.82) * (10 + u * 30) * 0.8]);
    dots(ring, 'y', 1 - u);
  }
  glow(DIE.x + 8.5, dy + 8.5, 18, gold ? '#ffd27a' : '#b78cff', gold ? 0.38 : 0.2);
  sprite(dieRows(shade, gold), `die-${shade}-${gold}`, DIE.x, dy);
  dots(numberPts(shown, DIE.x + 8, dy + 7), gold ? 'O' : '0');
  if (gold) {
    // a natural twenty: sparks all around
    const k = Math.floor(t * 4) % 4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + k * 0.2;
      const d = 9 + ((i + k) % 3);
      dots([[DIE.x + 8.5 + Math.cos(a) * (d + 2), dy + 8.5 + Math.sin(a) * (d + 2) * 0.8]], i % 2 ? 'y' : 'w', 0.9);
    }
  }

  // ---- the citadel: the flag in the wind, the windows, the one o'clock gun ----
  const flagFast = since('flag') < 3;
  const fk = Math.floor(t * (flagFast ? 6 : 2)) % 2;
  // a blue flag with a white saltire
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 6; i++) {
      const y = FLAG.y + j + (fk && i > 2 ? 1 : 0) - (fk && i > 4 ? 0 : 0);
      const onCross = i === Math.round(j * 1.6) || i === 5 - Math.round(j * 1.6);
      dots([[FLAG.x + 1 + i, y]], onCross ? 'x' : 'v');
    }
  const gun = Math.min(since('gun'), fin > 1.9 ? fin - 1.9 : Infinity);
  if (gun < 3) {
    // BOOM: a flash, then a puff of smoke drifting off
    if (gun < 0.25) glow(GUN.x - 1, GUN.y, 6, '#fff1c0', 0.9);
    const k = Math.floor(gun / 0.2);
    const puff: Pt[] = [];
    for (let i = 0; i < 5; i++) puff.push([GUN.x - 2 - k - (i % 3), GUN.y - 1 - Math.floor(k / 2) + (i % 2) - Math.floor(i / 3)]);
    dots(puff, '~', Math.max(0, 0.8 - gun * 0.25));
  }

  // ---- the gardens: lamps, the piper ----
  for (const lx of [22, 58, 96, 124]) glow(lx, 65, 6, '#ffcf7a', 0.18 + (phase(t, 4.1, lx) < 0.06 ? 0.06 : 0));
  const pipe = Math.min(since('piper'), fin > 1.3 ? fin - 1.3 : Infinity);
  const playing = pipe < 4;
  sprite(playing && phase(t, 0.5) < 0.5 ? PIPER_B : PIPER, playing && phase(t, 0.5) < 0.5 ? 'piper-b' : 'piper', 27, 60);
  if (playing) {
    const k = Math.floor(pipe / 0.4);
    dots([[31 + (k % 3), 58 - (k % 5)], [29 + ((k + 1) % 4), 57 - ((k + 2) % 5)]], k % 2 ? 'y' : 'w', 1 - pipe / 4);
  }

  // ---- the terrace: the two of them at the ledge, Diddy sitting on it ----
  b.vignette(84, 70, 32, 112, 0.4, W, H);
  b.shadow(114, LEDGE, 14, 0.25);
  const L = phase(t, 22, 4);
  const facing = (L > 0.55 && L < 0.75) || (fin > 1.6 && fin < 6.5); // now and then they turn to each other
  // a word found: they hop
  const hop = since('word') < 0.25 ? 2 : since('word') < 0.5 ? 1 : 0;
  const ashUp = (phase(t, 6.3) < 0.1 ? 1 : 0) + hop;
  const jorUp = (phase(t, 7.7, 2) < 0.1 ? 1 : 0) + hop;
  sprite(facing ? ASH_TURN : ASH_BACK, facing ? 'ash-turn' : 'ash-back-st', 64, LEDGE - ASH_BACK.length - ashUp);
  sprite(facing ? JOR_TURN : JOR_BACK, facing ? 'jor-turn' : 'jor-back-st', 83, LEDGE - JOR_BACK.length - jorUp);
  if (facing) {
    const hp = fin < 6.5 ? phase(t, 1.6) : (L - 0.55) / 0.2;
    sprite(['P.P', 'PPP', '.P.'], 'heart-small', 81, Math.round(LEDGE - 27 - hp * 8), hp > 0.7 ? 0.5 : 0.9);
  }
  // the ledge in front of them, again, so they stand behind it
  b.sprite(['A'.repeat(48), 'A'.repeat(48)], 'ledge-front', 58, LEDGE);
  // two glasses; touched, they clink
  const clink = since('glasses');
  sprite(GLASSES, 'glasses', 56, LEDGE - 5);
  if (clink < 1) {
    dots([[59, LEDGE - 7], [60, LEDGE - 8], [58, LEDGE - 8]], 'w', 1 - clink);
    glow(59.5, LEDGE - 6, 4, '#fff6c8', 0.5 * (1 - clink));
  }
  // Diddy on the ledge, facing us; he wags, blinks, and barks when touched
  // (in the roar he hops, again and again)
  const pet = Math.min(since('diddy'), fin > 1.3 && fin < 5.5 ? (fin - 1.3) % 0.9 : Infinity);
  const asleep = !!nap && pet > 2 && fin > 9;
  const blink = asleep || phase(t, 5.3, 1) < 0.04 || (pet < 0.5 && pet > 0.2);
  const wag = !asleep && (phase(t, 0.9) < 0.5 || pet < 1.5);
  const d = blink ? DIDDY_BLINK : wag ? DIDDY_WAG : DIDDY;
  sprite(d, blink ? 'did-b' : wag ? 'did-w' : 'did', 104, LEDGE + 1 - DIDDY.length - (pet < 0.3 ? 2 : 0));
  if (pet < 1) dots([[108, LEDGE - 18], [116, LEDGE - 19], [112, LEDGE - 21]], 'y', 1 - pet);
  if (asleep) b.zzz(118, LEDGE - 20);

  // ---- the unicorn, the bookshop ----
  const uni = since('unicorn');
  if (uni < 2) {
    const k = Math.floor(uni / 0.15);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + k * 0.4;
      dots([[9 + Math.cos(a) * (3 + (k % 3)), 52 + Math.sin(a) * (3 + (k % 3))]], i % 2 ? 'y' : '^', 1 - uni / 2);
    }
    glow(9, 51, 6, '#ffe7a8', 0.4 * (1 - uni / 2));
  }
  glow(148, 64, 14, '#ffcf7a', 0.2);
  const book = since('books');
  if (book < 5) {
    // a book flaps out of the window and flies away over the gardens
    const bx = 146 - book * 14;
    const by = 58 - book * 9 + Math.sin(book * 6) * 1.5;
    sprite(phase(t, 0.3) < 0.5 ? BOOK_UP : BOOK_DOWN, phase(t, 0.3) < 0.5 ? 'book-up' : 'book-down', bx, by, Math.min(1, (5 - book) / 1.5));
  }

  // ---- a rain cloud drifts over now and then (it is the north); touched, it rains at once ----
  const cp = phase(t, 80, 50);
  const tapRain = since('cloud') < 5;
  const cx = tapRain ? 70 : Math.round(-30 + cp * (W + 60));
  const raining = tapRain || (cp > 0.4 && cp < 0.6);
  if (cp < 1) {
    const cloud: Pt[] = [];
    for (let i = 0; i < 16; i++) cloud.push([cx + i, 44 + (i > 3 && i < 12 ? 0 : 1)]);
    for (let i = 3; i < 12; i++) cloud.push([cx + i, 43]);
    for (let i = 5; i < 9; i++) cloud.push([cx + i, 42]);
    dots(cloud, 'Q', 0.75);
    if (raining) {
      const drops: Pt[] = [];
      const fall = Math.floor(t * 12);
      for (let i = 0; i < 14; i++) {
        const x = cx + 1 + ((i * 5) % 15);
        const y = 46 + ((fall + i * 7) % 36);
        drops.push([x - Math.floor((y - 46) / 6), y]);
      }
      dots(drops, 'U', 0.55);
    }
  }

  if (fin < 9) b.fireworks(fin, 1.7, 70, 4, 85, 28, 'yX@wB');
}

const HITS: Hit[] = [
  { id: 'die', x: DIE.x - 2, y: 0, w: 21, h: 21, label: 'Le dé des bardes' },
  { id: 'gun', x: GUN.x - 4, y: GUN.y - 4, w: 12, h: 7, label: 'Le canon de treize heures' },
  { id: 'flag', x: FLAG.x - 1, y: 0, w: 10, h: 8, label: 'Le drapeau' },
  { id: 'piper', x: 25, y: 57, w: 10, h: 14, label: 'Le joueur de cornemuse' },
  { id: 'unicorn', x: 0, y: 45, w: 15, h: 16, label: 'La licorne de pierre' },
  { id: 'books', x: 136, y: 50, w: 24, h: 30, label: 'La librairie' },
  { id: 'glasses', x: 54, y: LEDGE - 7, w: 10, h: 8, label: 'Les verres' },
  { id: 'diddy', x: 102, y: LEDGE - 16, w: 22, h: 17, label: 'Diddy' },
  { id: 'cloud', x: 0, y: 40, w: W, h: 7, label: 'Le nuage' },
];

export const CHARDONS: LivingScene = {
  id: 'chardons',
  W,
  H,
  focus: { x: 38, y: 0, w: 92, h: 84 },
  hits: HITS,
  diddy: () => ({ x: 104 + 10, y: LEDGE + 1 - DIDDY.length + 9.5 }),
  label: 'Une nuit d’été au pied de la citadelle sur son rocher. Ashaël et Jorren, de dos, accoudés à une terrasse ; au-dessus de l’esplanade flotte le dé des bardes.',
  draw,
};
