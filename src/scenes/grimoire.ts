/**
 * The Endless Grimoire: chapter 10 and the epilogue. Spring on Oriandre, an evening on the edge of a promontory:
 * the blue of the sky melting into the saffron of the sunset, the sea catching the last light, the ship with its
 * shining sails that brought him back. The two of them sit on the edge, seen from behind, a blossoming tree over them;
 * the brown grimoire lies open on the grass, its pages left blank on purpose. Each word found writes a line in it.
 *
 * Little secrets: the sun (a green flash as it sets), the ship (its sails shine), the tree (a shower of petals),
 * the grimoire (the wind turns a page), the quill, the gull, the two of them (she leans on his shoulder), Diddy.
 */
import { drawActor } from '../art/actor.ts';
import { ASH_BACK, JOR_BACK } from '../art/backs.ts';
import { Grid, rng } from '../art/grid.ts';
import { brushes, phase, type Hit, type LivingScene, type Pt, type SceneState } from './kit.ts';

export const W = 160;
export const H = 90;

const HORIZON = 50;
const SUN = { x: 112, y: HORIZON, r: 6 };
const EDGE = 78; // the grass where they sit
const SHIP = { x: 56, y: HORIZON - 10 };
const BOOK = { x: 44, y: 80 };
const TREE = { x: 14, y: 30 };
const LINES = 8;

/** the two of them sitting: the bottom of the sprites is hidden in the grass */
const ASH_SIT = ASH_BACK.slice(0, 20);
const JOR_SIT = JOR_BACK.slice(0, 18);
/** her head on his shoulder: the hat and curls lean a stitch towards him and down */
const ASH_LEAN = ASH_SIT.map((r, i) => (i < 16 ? ('.' + r).slice(0, r.length) : r));

/** the ship with shining sails */
const SHIP_ROWS = [
  '.....8......',
  '.....xi.....',
  '....xxxi....',
  '...xxxxxi...',
  '..xxxxxxxi..',
  '.....K......',
  'pppppppppppp',
  '.pppppppppp.',
];

function buildBase(): Grid {
  const g = new Grid(W, H);
  const r = rng(19);

  // the blue of the sky melting into the saffron of the sunset
  g.vgrad(0, W - 1, [
    [0, '2'],
    [10, 'Q'],
    [22, '^'],
    [32, '6'],
    [42, '7'],
    [HORIZON, 'l'],
  ]);
  // thin clouds lit from below
  for (let k = 0; k < 7; k++) {
    const x = Math.floor(r() * W);
    const y = 14 + Math.floor(r() * 24);
    const w = 8 + Math.floor(r() * 18);
    g.hline(x, x + w, y, y < 26 ? '5' : '6');
    g.hline(x + 3, x + w - 4, y + 1, y < 26 ? '^' : '7');
  }
  // the sun, half into the sea
  g.ellipse(SUN.x, SUN.y, SUN.r, SUN.r, 'y');
  g.ellipse(SUN.x, SUN.y, SUN.r - 2, SUN.r - 2, 'w');
  // the sea and the sun's road on it
  g.vgrad(0, W - 1, [
    [HORIZON, '6'],
    [HORIZON + 3, 'Q'],
    [HORIZON + 12, 'v'],
    [EDGE, 'u'],
  ]);
  for (let y = HORIZON + 1; y < EDGE; y++) {
    const half = 2 + Math.floor((y - HORIZON) * 0.7);
    for (let x = SUN.x - half; x <= SUN.x + half; x += 2 + Math.floor(r() * 3)) if (r() < 0.5) g.hline(x, x + Math.floor(r() * 2), y, y < HORIZON + 8 ? 'l' : '7');
  }
  // a far headland on the left
  g.ridge(0, 30, (x) => HORIZON - 3 + Math.round(x / 10), HORIZON, '4');

  // ---- the promontory: its cliff falling to the sea on the right, the grass on top, spring flowers ----
  g.poly(
    [
      [0, 66],
      [96, 70],
      [118, 74],
      [134, 80],
      [146, 90],
      [0, 90],
    ],
    'Z',
  );
  for (let y = 70; y < H; y++) for (let x = 90; x < 150; x++) if (g.get(x, y) === 'Z' && (x * 5 + y * 3) % 7 === 0) g.set(x, y, 'V');
  g.poly(
    [
      [0, 64],
      [98, 68],
      [120, 73],
      [126, 76],
      [110, 78],
      [0, 80],
    ],
    'd',
  );
  g.vgrad(0, 125, [
    [64, '9'],
    [70, 'd'],
    [80, 'd'],
  ], (x, y) => g.get(x, y) === 'd' || g.get(x, y) === '9');
  g.rect(0, 80, 140, 10, 'd');
  for (let y = 80; y < H; y++) for (let x = 0; x < 140; x++) if ((x * 3 + y * 7) % 11 === 0) g.set(x, y, 'j');
  const fl = rng(4);
  for (let k = 0; k < 60; k++) {
    const x = Math.floor(fl() * 124);
    const y = 66 + Math.floor(fl() * 24);
    if (g.get(x, y) === 'd' || g.get(x, y) === '9' || g.get(x, y) === 'j') g.set(x, y, ['x', 'P', 'y', '^', 'U'][Math.floor(fl() * 5)]!);
  }

  // ---- the blossoming tree over them ----
  // a twisted trunk, three boughs
  g.rect(TREE.x - 1, TREE.y + 10, 3, 72 - TREE.y - 10, 'p');
  g.set(TREE.x - 2, 70, 'p');
  g.set(TREE.x + 2, 71, 'p');
  for (const [dx, dy, ex, ey] of [[0, 14, 18, 2], [1, 20, 30, 10], [0, 16, -10, 6]] as const) {
    g.line(TREE.x + dx, TREE.y + dy, TREE.x + ex, TREE.y + ey, 'p');
    g.line(TREE.x + dx, TREE.y + dy + 1, TREE.x + ex, TREE.y + ey + 1, 'p');
  }
  // the blossom: clouds of pink, darker underneath, white flowers on top
  const tr = rng(8);
  const puffs: [number, number, number, number][] = [];
  for (let k = 0; k < 14; k++) puffs.push([TREE.x - 14 + tr() * 50, TREE.y - 6 + tr() * 16, 5 + tr() * 5, 3 + tr() * 3]);
  for (const [x, y, rx, ry] of puffs) g.ellipse(x, y + 1, rx, ry, '5');
  for (const [x, y, rx, ry] of puffs) g.ellipse(x, y - 0.5, rx - 1, ry - 1, '^');
  for (let k = 0; k < 110; k++) {
    const x = Math.floor(TREE.x - 20 + tr() * 62);
    const y = Math.floor(TREE.y - 10 + tr() * 24);
    if (g.get(x, y) === '^') g.set(x, y, tr() < 0.55 ? 'x' : 'P');
  }
  return g;
}

let base: Grid | null = null;
const rows = () => (base ??= buildBase()).rows();

/** The open grimoire, brown leather, cream pages, n lines written in them. */
function bookRows(n: number, turned: number): string[] {
  const g = new Grid(22, 9);
  g.rect(0, 1, 22, 8, 'n');
  g.rect(1, 1, 9, 7, 'x');
  g.rect(12, 1, 9, 7, 'x');
  g.hline(1, 9, 0, 'x');
  g.hline(12, 20, 0, 'x');
  g.vline(10, 0, 8, 'n');
  g.vline(11, 0, 8, 'n');
  for (let k = 0; k < Math.min(n, LINES); k++) {
    const page = k < LINES / 2 ? 0 : 1;
    const row = 2 + (k % (LINES / 2)) * 1.5;
    const x0 = page ? 13 : 2;
    const len = 5 + ((k * 3) % 3);
    g.hline(x0, x0 + len, Math.round(row), k % 3 === 2 ? 'T' : 'K');
  }
  if (turned) {
    // a page lifting in the wind
    g.rect(12, 0, 9 - turned * 3, 7, '~');
    g.vline(12 + 8 - turned * 3, 0, 6, 'x');
  }
  return g.rows();
}

/** the grimoire shut: its leather cover and gold corners */
const BOOK_SHUT = ['.nnnnnnnnnnnnnnnnnnnn.', 'nEnnnnnnnnnnnnnnnnnnEn', 'nnnnnnnnEEEEEEnnnnnnnn', 'nnnnnnnnnnnnnnnnnnnnnn', 'nEnnnnnnnnnnnnnnnnnnEn', '.xxxxxxxxxxxxxxxxxxxx.'];
/** tiny letters, puffed out of the book when it slams */
const GLYPHS = [
  ['.K.', 'K.K', 'KKK', 'K.K'],
  ['KKK', 'KK.', 'K..', 'KKK'],
  ['K..', 'K..', 'K..', 'KKK'],
  ['KKK', 'K.K', 'K.K', 'KKK'],
  ['.KK', 'K..', '..K', 'KK.'],
  ['KKK', '.K.', '.K.', '.K.'],
  ['K.K', 'KKK', 'K.K', 'K.K'],
];

function draw(ctx: CanvasRenderingContext2D, t: number, s: number, { taps, progress, nap }: SceneState) {
  const b = brushes(ctx, s, t, taps);
  const { dots, sprite, since, glow } = b;
  b.chart(rows(), 'grimoire');
  // the finale: the pages riffle faster and faster, the book rises... and slams shut (at 1.2 s) in a puff of letters
  const fin = since('finale');
  const slam = fin - 1.2;
  const shut = slam >= 0 && slam < 2.2;
  const cheer = fin > 1.6 && fin < 6;

  // the sun's warmth over everything
  glow(SUN.x, SUN.y, 46, '#ffb35c', 0.22);
  // touched, the sun gives the green flash
  const flash = since('sun');
  if (flash < 1.2) {
    const pts: Pt[] = [];
    for (let x = SUN.x - 3; x <= SUN.x + 3; x++) pts.push([x, SUN.y - SUN.r]);
    for (let x = SUN.x - 1; x <= SUN.x + 1; x++) pts.push([x, SUN.y - SUN.r - 1]);
    dots(pts, 'J', 1 - flash / 1.2);
    glow(SUN.x, SUN.y - SUN.r, 6, '#7fffb0', 0.5 * (1 - flash / 1.2));
  }
  // the sun's road glitters, on the water only
  const chart = rows();
  for (let k = 0; k < 18; k++) {
    const y = HORIZON + 2 + ((k * 7) % 24);
    const half = 2 + Math.floor((y - HORIZON) * 0.7);
    const x = SUN.x - half + ((k * 13) % (half * 2 + 1));
    if ('Qvu67l'.includes(chart[y]?.[x] ?? '.') && phase(t, 2 + (k % 5) * 0.5, k) < 0.25) dots([[x, y]], 'w', 0.9);
  }

  // a gull glides by
  const gp = Math.min(phase(t, 31, 4) * 31, since('gull') < 6 ? since('gull') : 99);
  if (gp < 10) {
    const gx = Math.round(150 - gp * 15);
    const gy = 20 + Math.round(Math.sin(gp) * 2);
    const up = phase(t, 0.6) < 0.5;
    dots(up ? [[gx, gy], [gx + 1, gy - 1], [gx + 2, gy], [gx + 3, gy - 1], [gx + 4, gy]] : [[gx, gy - 1], [gx + 1, gy], [gx + 2, gy], [gx + 3, gy], [gx + 4, gy - 1]], 'x');
  }

  // ---- the ship, rocking, its sails shining ----
  const bob = phase(t, 3.2) < 0.5 ? 0 : 1;
  sprite(SHIP_ROWS, 'ship', SHIP.x, SHIP.y + bob);
  glow(SHIP.x + 4, SHIP.y + 2, since('ship') < 2 ? 10 : 6, '#fff3c8', since('ship') < 2 ? 0.55 : 0.2 + (phase(t, 2.7) < 0.5 ? 0.05 : 0));

  // depth: the warm haze of the sunset over the sea and the far headland
  b.haze(14, 0, W - 14, 74, '#e39a7b', 0.28, 26);

  // ---- petals drift from the tree; touched, a shower ----
  const shower = since('tree') < 4;
  for (let k = 0; k < (shower ? 22 : 7); k++) {
    const life = 5 + (k % 4);
    const u = phase(t, life, k * 0.77);
    const x = TREE.x + 2 + ((k * 11) % 34) + Math.round(u * 16 + Math.sin(u * 8 + k) * 2);
    const y = TREE.y + 8 + Math.round(u * 40);
    if (y < EDGE + 8) dots([[x, y]], k % 3 ? '^' : 'x', 0.85);
  }

  // ---- the two of them on the edge; she leans her head on his shoulder now and then ----
  b.vignette(86, 74, 34, 112, 0.36, W, H);
  const L = phase(t, 24, 3);
  const leaning = (L > 0.5 && L < 0.8) || since('ashael') < 5 || since('jorren') < 5 || cheer;
  // the slam makes them jump
  const jump = slam >= 0 && slam < 0.3 ? 2 : 0;
  // a word found: they hop
  const hop = since('word') < 0.25 ? 2 : since('word') < 0.5 ? 1 : 0;
  const breath = phase(t, 5.1) < 0.1 ? 1 : 0;
  sprite(leaning ? ASH_LEAN : ASH_SIT, leaning ? 'ash-sit-lean' : 'ash-sit', 64, EDGE - ASH_SIT.length + 2 - breath - jump - hop);
  sprite(JOR_SIT, 'jor-sit', 83, EDGE - JOR_SIT.length + 2 - jump - hop);
  if (cheer) {
    // hearts, lots of them
    for (let k = 0; k < 5; k++) {
      const hp = phase(t, 2.2, k * 0.45);
      sprite(['P.P', 'PPP', '.P.'], 'heart-small', 70 + k * 6 + Math.round(Math.sin(hp * 6 + k) * 2), Math.round(EDGE - 24 - hp * 14), hp > 0.7 ? 0.5 : 0.9);
    }
  } else if (leaning) {
    const hp = phase(t, 3);
    sprite(['P.P', 'PPP', '.P.'], 'heart-small', 81, Math.round(EDGE - 26 - hp * 6), hp > 0.7 ? 0.5 : 0.9);
  }

  // ---- the grimoire on the grass, its lines; the quill beside it ----
  const lines = Math.round(Math.min(1, Math.max(0, progress)) * LINES);
  const turn = since('book');
  const riffle = fin < 1.2;
  const turned = riffle ? 1 + (Math.floor(t / Math.max(0.05, 0.2 - fin * 0.13)) % 3) : turn < 1.2 ? 1 + (Math.floor(turn / 0.3) % 3) : 0;
  const hover = riffle ? Math.round(fin * 3) : 0;
  if (shut) {
    sprite(BOOK_SHUT, 'book-shut', BOOK.x, BOOK.y + 3);
    if (slam < 0.4) {
      // the thump: a ring of dust in the grass
      const r = 6 + slam * 40;
      const ring: Pt[] = [];
      for (let a = 0; a < 18; a++) ring.push([BOOK.x + 11 + Math.cos(a / 2.86) * r, BOOK.y + 6 + Math.sin(a / 2.86) * r * 0.3]);
      dots(ring, 'A', 1 - slam / 0.4);
    }
  } else sprite(bookRows(lines, turned), `book-${lines}-${turned}`, BOOK.x, BOOK.y - hover);
  glow(BOOK.x + 11, BOOK.y + 4, 10 + hover * 3, '#ffe8a8', 0.12 + lines * 0.02 + hover * 0.08);
  // the puff of letters, tumbling up and away
  if (slam >= 0 && slam < 2.4) {
    for (let k = 0; k < 16; k++) {
      const u = slam / 2.4;
      const ang = -Math.PI / 2 + ((k / 15) - 0.5) * 2.4;
      const sp = 26 + (k % 4) * 9;
      const x = BOOK.x + 10 + Math.cos(ang) * sp * u * 1.6;
      const y = BOOK.y + 2 + Math.sin(ang) * sp * u * 1.3 + u * u * 22;
      const g = (k + Math.floor(slam * 6)) % GLYPHS.length;
      // gold letters and teal ones, so they show on the grass, the sea and the sky alike
      const ink = k % 2 ? 'T' : 'y';
      sprite(GLYPHS[g]!.map((r) => r.replaceAll('K', ink)), `glyph-${g}-${ink}`, x, y, u < 0.7 ? 1 : (1 - u) / 0.3);
    }
    if (slam < 0.5) glow(BOOK.x + 11, BOOK.y + 2, 18, '#fff3c8', 0.6 * (1 - slam / 0.5));
  }
  if (fin < 9) b.fireworks(fin, 1.8, 50, 6, 100, 30, 'yPwT');
  const quill = since('quill') < 2;
  sprite(['....w', '...ii', '..ii.', '.ii..', 'K....'], 'quill-f', BOOK.x + 23, BOOK.y + 2 - (quill ? 1 : 0));
  if (quill) dots([[BOOK.x + 24 + (Math.floor(t * 8) % 3), BOOK.y + 1 - (Math.floor(t * 8) % 2)]], 'y');

  // ---- Diddy, in the flowers, looking at us as always ----
  const pet = since('diddy');
  b.shadow(108, 88, 14, 0.28);
  drawActor(ctx, 'did', pet < 2 ? 'sneeze' : nap ? 'nap' : 'idle', pet < 2 ? pet + 0.5 : t, 108, 88, s);
  if (nap && pet >= 2) b.zzz(111, 71);
}

const HITS: Hit[] = [
  { id: 'sun', x: SUN.x - 8, y: SUN.y - 8, w: 17, h: 10, label: 'Le soleil' },
  { id: 'ship', x: SHIP.x - 1, y: SHIP.y - 1, w: 14, h: 10, label: 'Le navire' },
  { id: 'tree', x: 0, y: TREE.y - 8, w: 46, h: 30, label: 'L’arbre en fleurs' },
  { id: 'book', x: BOOK.x - 1, y: BOOK.y - 1, w: 23, h: 10, label: 'Le grimoire' },
  { id: 'quill', x: BOOK.x + 22, y: BOOK.y, w: 7, h: 7, label: 'La plume' },
  { id: 'gull', x: 60, y: 10, w: 100, h: 16, label: 'La mouette' },
  { id: 'ashael', x: 64, y: EDGE - 20, w: 18, h: 20, label: 'Ashaël' },
  { id: 'jorren', x: 83, y: EDGE - 18, w: 18, h: 18, label: 'Jorren' },
  { id: 'diddy', x: 99, y: 73, w: 18, h: 15, label: 'Diddy' },
];

export const GRIMOIRE: LivingScene = {
  id: 'grimoire',
  W,
  H,
  focus: { x: 26, y: 34, w: 110, h: 56 },
  hits: HITS,
  diddy: () => ({ x: 108, y: 88 - 5.5 }),
  label: 'Le soir, au bord d’un promontoire au printemps : Ashaël et Jorren assis de dos face au couchant, le navire au loin, le grimoire ouvert sur l’herbe.',
  draw,
};
