/**
 * The Carpet of the Six Coals: chapters 4 to 8. Inside the inn of the Six Coals on a rainy evening. At the back
 * table, against the patinated wall, the two of them sit on the bench behind their golden lattés, whose steam
 * glitters with mana. Under the table lies an old worn carpet, a little lopsided: each word found swells the bump
 * beneath it, and Diddy ends up riding it. Rain runs down the window; the stove with its six coals glows.
 *
 * Little secrets: the shrill bell over the door, the lattés (Diddy dips his nose in and sneezes sparks), the stove,
 * the window (a gust of rain), the lanterns, the bump, the two of them, Diddy.
 */
import { drawActor } from '../art/actor.ts';
import { Grid, rng } from '../art/grid.ts';
import { brushes, phase, type Hit, type LivingScene, type Pt, type SceneState } from './kit.ts';

export const W = 160;
export const H = 90;

const FLOOR = 76; // where the back wall meets the floor
const TABLE = { x: 58, y: 69, w: 52 }; // the table top
const WIN = { x: 22, y: 14, w: 30, h: 34 };
const STOVE = { x: 124, y: 40 };
const LAMPS = [70, 100];
const ASH = { x: 69, floor: 78 };
const JOR = { x: 99, floor: 79 };
const CARPET = { x: 44, y: 80, w: 78 };

/** a golden latté in a glass, foam on top */
const LATTE = ['.yyyyy.', 'yEyEyEy', 'xEEEEEx.', 'xOEEEOxx', 'xEEEEExx', '.xxxxx..'];
/** the bell on its bracket, at rest and swinging */
const BELL = ['.E.', 'EEE', 'EEE', '.K.'];
const BELL_L = ['E..', 'EEE', '.EE', '..K'];
const BELL_R = ['..E', 'EEE', 'EE.', 'K..'];

function buildBase(): Grid {
  const g = new Grid(W, H);
  const r = rng(6);

  // ---- the patinated wall: warm plaster, worn in patches, wood panelling below ----
  g.rect(0, 0, W, FLOOR, '=');
  g.vgrad(0, W - 1, [
    [0, '%'],
    [10, '='],
    [FLOOR, '='],
  ]);
  // the patina: a few soft worn patches, dithered into the plaster
  for (let k = 0; k < 9; k++) {
    const cx = Math.floor(r() * W);
    const cy = 6 + Math.floor(r() * 40);
    const rx = 6 + r() * 8;
    const ry = 3 + r() * 4;
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (d < 1 && ((x * 3 + y * 5) % 4 === 0 || d < 0.35) && g.get(x, y) === '=') g.set(x, y, '%');
      }
  }
  g.rect(0, 54, W, FLOOR - 54, 'o');
  for (let x = 0; x < W; x += 8) g.vline(x, 55, FLOOR - 1, 'p');
  g.hline(0, W - 1, 54, 'p');
  g.hline(0, W - 1, 53, 'b');
  // ---- the floorboards ----
  g.rect(0, FLOOR, W, H - FLOOR, 'p');
  for (let y = FLOOR + 2; y < H; y += 3) g.hline(0, W - 1, y, '&');
  for (let y = FLOOR; y < H; y += 3) for (let x = (y * 7) % 23; x < W; x += 23) g.vline(x, y, y + 2, '&');

  // ---- the door on the left, its bell ----
  g.rect(0, 10, 16, FLOOR - 10, 'p');
  g.rect(2, 13, 12, 26, 'o');
  g.rect(2, 42, 12, 30, 'o');
  g.set(13, 46, 'E');
  g.hline(16, 22, 9, 'K');
  g.vline(22, 9, 10, 'K');

  // ---- the window: night and rain outside ----
  g.rect(WIN.x - 2, WIN.y - 2, WIN.w + 4, WIN.h + 4, 'p');
  g.vgrad(WIN.x, WIN.x + WIN.w - 1, [
    [WIN.y, '1'],
    [WIN.y + 20, '2'],
    [WIN.y + WIN.h, '3'],
  ]);
  // the street outside: a lamp, the houses opposite
  g.rect(WIN.x, WIN.y + 22, WIN.w, 12, '1');
  for (let x = WIN.x + 2; x < WIN.x + WIN.w; x += 4) g.set(x, WIN.y + 25, 'l');
  g.vline(WIN.x + 22, WIN.y + 12, WIN.y + WIN.h - 1, 'K');
  g.set(WIN.x + 22, WIN.y + 11, 'l');
  g.vline(WIN.x + WIN.w / 2, WIN.y, WIN.y + WIN.h - 1, 'p');
  g.hline(WIN.x, WIN.x + WIN.w - 1, WIN.y + 16, 'p');
  g.hline(WIN.x - 3, WIN.x + WIN.w + 2, WIN.y + WIN.h + 2, 'b');
  // a pot of herbs on the sill
  g.rect(WIN.x + 3, WIN.y + WIN.h - 2, 5, 3, '8');
  g.ellipse(WIN.x + 5.5, WIN.y + WIN.h - 5, 3.5, 3, 'd');

  // ---- shelves of jars between window and stove ----
  for (const sy of [22, 36]) {
    g.hline(60, 116, sy, 'p');
    for (let x = 62; x < 115; x += 5 + Math.floor(r() * 3)) {
      const h = 3 + Math.floor(r() * 3);
      const c = ['b', '9', 'U', '6', 'x', '5'][Math.floor(r() * 6)]!;
      g.rect(x, sy - h, 3, h, c);
      g.hline(x, x + 2, sy - h - 1, 'p');
    }
  }

  // ---- the stove of the six coals ----
  const S = STOVE;
  g.vline(S.x + 9, 0, S.y, 'K');
  g.vline(S.x + 10, 0, S.y, 'V');
  g.rect(S.x, S.y, 20, 32, 'K');
  g.rect(S.x - 1, S.y - 2, 22, 3, 'V');
  g.rect(S.x + 3, S.y + 8, 14, 10, '0');
  // six coals behind the grate
  for (let k = 0; k < 6; k++) g.rect(S.x + 4 + (k % 3) * 4, S.y + 10 + Math.floor(k / 3) * 4, 3, 3, k % 2 ? '8' : '6');
  for (let x = S.x + 3; x < S.x + 17; x += 2) g.vline(x, S.y + 8, S.y + 17, 'V');
  g.rect(S.x + 2, S.y + 32, 3, 4, 'K');
  g.rect(S.x + 15, S.y + 32, 3, 4, 'K');

  // ---- the bench, against the wall ----
  g.rect(TABLE.x - 4, 52, TABLE.w + 8, 4, 'p');
  g.hline(TABLE.x - 4, TABLE.x + TABLE.w + 3, 52, 'o');
  return g;
}

/** The table, in front of them: drawn over their legs. */
const TABLE_ROWS = (() => {
  const g = new Grid(TABLE.w, FLOOR + 4 - TABLE.y);
  g.rect(0, 0, TABLE.w, 2, 'o');
  g.hline(0, TABLE.w - 1, 0, 'b');
  // a linen cloth falls to the floor, a hem of little crosses
  g.rect(1, 2, TABLE.w - 2, FLOOR + 4 - TABLE.y - 2, 'x');
  for (let x = 1; x < TABLE.w - 1; x += 4) g.vline(x + 2, 3, FLOOR + 2 - TABLE.y, '~');
  for (let x = 2; x < TABLE.w - 2; x += 2) g.set(x, FLOOR + 2 - TABLE.y, x % 4 ? '8' : 'x');
  g.hline(1, TABLE.w - 2, 2, '~');
  return g.rows();
})();

/** The carpet, its bump swollen by h stitches. */
function carpetRows(h: number): string[] {
  const g = new Grid(CARPET.w, 10 + h);
  const top = h;
  const mid = CARPET.w / 2;
  // a lopsided trapezoid of faded wool
  g.poly(
    [
      [6, top],
      [CARPET.w - 6, top],
      [CARPET.w, top + 10],
      [0, top + 10],
    ],
    '5',
  );
  // the bump: a dome rising out of the middle
  if (h > 0) g.ellipse(mid, top + 1, 9 + h * 1.6, h + 1, '5');
  // its border and a faded pattern
  for (let x = 0; x < CARPET.w; x++)
    for (let y = 0; y < 10 + h; y++) {
      if (g.get(x, y) !== '5') continue;
      const out = (dx: number, dy: number) => g.get(x + dx, y + dy) === '.';
      if (out(0, -1) || out(-1, 0) || out(1, 0) || y === 9 + h) g.set(x, y, '3');
      else if (out(0, -2) || out(-2, 0) || out(2, 0) || y === 8 + h) g.set(x, y, '7');
    }
  // a worn medallion in the middle, and two small ones
  const my = top + 5;
  for (const [cx, r] of [[mid, 4], [mid - 22, 2], [mid + 22, 2]] as const)
    for (let y = my - r; y <= my + r; y++)
      for (let x = cx - r * 2; x <= cx + r * 2; x++) {
        const d = Math.abs(x - cx) / 2 + Math.abs(y - my);
        if (Math.round(d) === r && g.get(Math.round(x), y) === '5') g.set(Math.round(x), y, r > 2 ? 'T' : '7');
      }
  // its fringe
  for (let x = 2; x < CARPET.w - 1; x += 3) g.set(x, 9 + h, 'x');
  return g.rows();
}

let base: Grid | null = null;
const rows = () => (base ??= buildBase()).rows();

/** Where Diddy sits for a progress: by the carpet, then on its bump once it has grown (the mouth, for his bubble). */
function diddyAt(progress: number) {
  const h = Math.round(Math.min(1, Math.max(0, progress)) * 7);
  const onTop = h >= 5;
  const x = onTop ? CARPET.x + CARPET.w / 2 : CARPET.x + CARPET.w - 12;
  const floor = onTop ? H - carpetRows(h).length + 2 : H - 2;
  return { x, y: floor - 5.5 };
}

function draw(ctx: CanvasRenderingContext2D, t: number, s: number, { taps, progress, nap }: SceneState) {
  const b = brushes(ctx, s, t, taps);
  const { dots, sprite, since, glow } = b;
  b.chart(rows(), 'tapis');
  // the finale: the bump trembles, then springs (at 1.2 s) and sends Diddy spinning up to the lanterns
  const fin = since('finale');
  const air = fin - 1.2;
  const FLIGHT = 1.6;
  const flying = air >= 0 && air < FLIGHT;
  const cheer = fin > 1.5 && fin < 6;

  // ---- rain on the window, slow drops running down ----
  const gust = since('window') < 3;
  const drops: Pt[] = [];
  for (let k = 0; k < (gust ? 18 : 9); k++) {
    const x = WIN.x + 1 + ((k * 7) % (WIN.w - 2));
    const speed = 5 + (k % 4) * 2;
    const y = WIN.y + Math.floor((t * speed + k * 11) % WIN.h);
    drops.push([x, y], [x, y - 1]);
  }
  dots(
    drops.filter(([x]) => x !== WIN.x + WIN.w / 2),
    'U',
    0.6,
  );
  glow(WIN.x + 22, WIN.y + 11, 7, '#ffcf7a', 0.25);

  // depth: the back wall sinks into the warm dark, the table is where the light is
  b.haze(0, 0, W, 54, '#2b1a12', 0.38);

  // ---- the stove: the coals breathe, and spit sparks when touched ----
  const flare = since('stove') < 2 ? 1 - since('stove') / 2 : 0;
  for (let k = 0; k < 6; k++) {
    const on = phase(t, 2.2 + k * 0.37, k) < 0.5;
    if (on) dots([[STOVE.x + 5 + (k % 3) * 4, STOVE.y + 11 + Math.floor(k / 3) * 4]], 'l', 0.9);
  }
  glow(STOVE.x + 10, STOVE.y + 14, 20 + flare * 10, '#ff8a3c', 0.22 + flare * 0.3);
  if (flare) {
    const k = Math.floor(since('stove') / 0.12);
    dots([[STOVE.x + 6 + (k % 7), STOVE.y + 6 - (k % 5)], [STOVE.x + 12 - (k % 5), STOVE.y + 4 - (k % 4)]], 'y', flare);
  }

  // ---- the lanterns, hanging on their chains ----
  for (const lx of LAMPS) {
    const sway = flying ? (Math.floor(t * 8) % 2 ? -1 : 1) : phase(t, 5.5, lx) < 0.5 ? 0 : 1;
    dots(Array.from({ length: 8 }, (_, i) => [lx, i] as Pt), 'K');
    sprite(['.KKK.', 'lllll', 'lyyyl', 'lllll', '.KKK.'], 'lamp', lx - 2 + sway, 8);
    const fl = since('lamp') < 1.2 && Math.floor(t * 10) % 2 ? 0.1 : 0;
    glow(lx, 10, 24, '#ffc070', 0.3 - fl);
  }

  // ---- the bell over the door: touched, it swings and shrills ----
  const ring = since('bell');
  const bf = ring < 1.6 ? Math.floor(ring / 0.12) % 4 : -1;
  sprite(bf === 1 ? BELL_L : bf === 3 ? BELL_R : BELL, bf === 1 ? 'bell-l' : bf === 3 ? 'bell-r' : 'bell', 21, 11);
  if (ring < 0.8) dots([[18, 12], [26, 12], [17, 14], [27, 14]], 'y', 1 - ring / 0.8);

  // ---- the two of them on the bench; the table hides their legs ----
  b.vignette(84, 66, 30, 100, 0.45, W, H);
  const ashW = since('ashael') < 2.2 || since('word') < 1.6 || cheer;
  const jorW = since('jorren') < 2.2 || since('word') < 1.6 || cheer;
  drawActor(ctx, 'ash', ashW ? 'wave' : 'idle', ashW ? Math.min(since('ashael'), since('word'), fin) : t, ASH.x, ASH.floor, s);
  drawActor(ctx, 'jor', jorW ? 'wave' : 'idle', jorW ? Math.min(since('jorren'), since('word'), fin) : t + 2.1, JOR.x, JOR.floor, s, true);
  sprite(TABLE_ROWS, 'table', TABLE.x, TABLE.y);

  // ---- the lattés and their golden steam ----
  for (const [k, lx] of [[0, 77], [1, 86]] as const) {
    sprite(LATTE, 'latte-g', lx, TABLE.y - LATTE.length + 1);
    for (let i = 0; i < 4; i++) {
      const u = phase(t, 2.6 + k * 0.4, i * 0.65 + k);
      const y = TABLE.y - 6 - Math.floor(u * 9);
      const x = lx + 3 + Math.round(Math.sin(u * 6 + i + k) * 1.4);
      dots([[x, y]], u > 0.6 ? 'y' : '~', 0.55 * (1 - u));
    }
  }
  glow(84, TABLE.y - 4, 16, '#ffd27a', 0.2);

  // ---- the carpet and its bump; Diddy waits by it, then rides it ----
  const h = Math.round(Math.min(1, Math.max(0, progress)) * 7);
  const shake = fin < 1.2 || (air >= 0 && air < 0.6);
  const wob = shake ? (Math.floor(t / 0.08) % 2 ? 1 : 0) : since('bump') < 1.2 ? (Math.floor(since('bump') / 0.15) % 2 ? 1 : 0) : 0;
  const crows = carpetRows(h + wob);
  sprite(crows, `carpet-${h + wob}`, CARPET.x, H - crows.length);
  const pet = since('diddy');
  const sneeze = since('lattes');
  const onTop = h >= 5;
  const dx = onTop ? CARPET.x + CARPET.w / 2 : CARPET.x + CARPET.w - 12;
  const dfloor = onTop ? H - crows.length + 2 : H - 2;
  if (flying) {
    // up, spinning (he turns every few frames), a trail of gold behind him, and down again
    const u = air / FLIGHT;
    const lift = Math.round(4 * 50 * u * (1 - u));
    b.shadow(dx, dfloor, Math.max(6, 14 - lift / 4), 0.28 * (1 - lift / 60));
    const trail: Pt[] = [];
    for (let k = 1; k < 9; k++) {
      const v = Math.max(0, u - k * 0.025);
      trail.push([dx + Math.round(Math.sin(k * 2.1) * 3), dfloor - 7 - Math.round(4 * 50 * v * (1 - v)) + (u < 0.5 ? k * 2 : -k * 2)]);
    }
    dots(trail, 'y', 0.85);
    drawActor(ctx, 'did', 'idle', t, dx, dfloor - lift, s, Math.floor(air / 0.14) % 2 === 1);
    if (air < 0.3) {
      // the spring of it: lines flying off the bump
      const r = 4 + air * 30;
      dots([[dx - r, dfloor - 2], [dx - r - 1, dfloor - 3], [dx + r, dfloor - 2], [dx + r + 1, dfloor - 3], [dx - r * 0.6, dfloor - 5], [dx + r * 0.6, dfloor - 5]], 'w', 1 - air / 0.3);
    }
  } else {
    b.shadow(dx, dfloor, 14, 0.28);
    // landed: a squash of dust
    if (air >= FLIGHT && air < FLIGHT + 0.5) dots([[dx - 8, dfloor - 1], [dx - 10, dfloor - 2], [dx + 8, dfloor - 1], [dx + 10, dfloor - 2]], 'A', 1 - (air - FLIGHT) / 0.5);
    drawActor(ctx, 'did', sneeze < 2 || pet < 2 ? 'sneeze' : nap ? 'nap' : 'idle', sneeze < 2 ? sneeze + 0.5 : pet < 2 ? pet + 0.5 : t + 0.4, dx, dfloor, s);
    if (nap && pet >= 2 && sneeze >= 2) b.zzz(dx + 3, dfloor - 17);
  }
  if (sneeze > 0.85 && sneeze < 1.6) {
    // sparks of gold out of his nose
    const k = Math.floor((sneeze - 0.85) / 0.1);
    for (let i = 0; i < 5; i++) dots([[dx - 6 + i * 3 + (k % 2), dfloor - 16 - k - (i % 2) * 2]], i % 2 ? 'y' : 'E', 1 - (sneeze - 0.85) / 0.75);
  }
  // the six coals' magic: bursts of golden sparks under the beams
  if (fin < 8) b.fireworks(fin, 2, 30, 6, 100, 26, 'yElO');
}

const HITS: Hit[] = [
  { id: 'bell', x: 17, y: 8, w: 10, h: 8, label: 'La cloche' },
  { id: 'window', x: WIN.x, y: WIN.y, w: WIN.w, h: WIN.h, label: 'La fenêtre' },
  { id: 'stove', x: STOVE.x, y: STOVE.y, w: 20, h: 32, label: 'Le poêle aux six charbons' },
  { id: 'lamp', x: LAMPS[0]! - 4, y: 6, w: 9, h: 9, label: 'La lanterne' },
  { id: 'lamp', x: LAMPS[1]! - 4, y: 6, w: 9, h: 9, label: 'La lanterne' },
  { id: 'lattes', x: 75, y: TABLE.y - 8, w: 20, h: 9, label: 'Les lattés dorés' },
  { id: 'bump', x: CARPET.x + 20, y: 76, w: 38, h: 14, label: 'La bosse du tapis' },
  { id: 'ashael', x: ASH.x - 9, y: 52, w: 18, h: 14, label: 'Ashaël' },
  { id: 'jorren', x: JOR.x - 9, y: 54, w: 18, h: 12, label: 'Jorren' },
];

export const TAPIS: LivingScene = {
  id: 'tapis',
  W,
  H,
  focus: { x: 36, y: 34, w: 104, h: 56 },
  hits: HITS,
  diddy: diddyAt,
  label: 'Aux Six Charbons, un soir de pluie : Ashaël et Jorren à la table du fond, deux lattés dorés fumants, Diddy près du vieux tapis dont la bosse grandit.',
  draw,
};
