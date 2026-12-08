/**
 * Beppu, Galleria Midobaru, Christmas Eve at dusk.
 * Their room: iron-oxide concrete cast against cedar boards, a granite tub at the big window. Seen from behind,
 * the two of them soak and look out: the town steaming from its vents down to the bay, Beppu Tower's neon,
 * and the full moon rising out of the sea (the moon is full on 24 December 2026): it climbs as the words are found. Now and then Ashaël rests
 * her head on Jorren's shoulder. Diddy sits on the rim facing us, a little towel on his head.
 *
 * A scene is a chart of stitches (static) plus a few things that move, a whole stitch at a time.
 */
import { Grid, rng } from '../art/grid.ts';
import { SPRITES } from '../art/sprites.ts';
import { brushes, phase, run, type Hit, type LivingScene, type Pt, type SceneState } from './kit.ts';

export const W = 160;
export const H = 90;

const WIN = { x0: 18, x1: 141, y0: 7, y1: 79 };
const HORIZON = 45;
const MOON = { x: 116, r: 5 };
/** the moon's height for a progress from 0 to 1: just out of the sea, then high over the bay */
const moonY = (p: number) => Math.round(HORIZON + 1 - Math.min(1, Math.max(0, p)) * 24);
const TOWER_X = 101;
const WATER = 78; // the water's surface line
const RIM = 84; // the near rim of the tub

/** Seen from behind: her curls pinned up in a bun for the bath, gold hoops, bare shoulders. */
const ASH_BACK = [
  '........hHHh........',
  '.......HHhHHH.......',
  '........HHHH........',
  '.....HHhHHHHhHH.....',
  '...HHhHHHHHHHHHhH...',
  '..HHHHHHhHHHHHHHHH..',
  '..HhHHHHHHHHHhHHHhH.',
  '.HHHHHhHHHHHHHHHHHH.',
  '.HHhHHHHHHHhHHHHHhH.',
  '.EHHHHHHHHHHHHHHHHE.',
  '.E.HHHHhHHHHHhHHH.E.',
  '....HHHHHHHHHHHH....',
  '......SSSSSSSS......',
  '......SSSSSSSS......',
  '...SSSSSSSSSSSSSS...',
  '.SSSSSSSSSSSSSSSSSS.',
  'SSSSSSSSSSSSSSSSSSSS',
];
/** His short dark hair, a towel folded on top, ears, the nape of his neck. */
const JOR_BACK = [
  '......xxxxxxx.......',
  '.....xxxxxxxxx......',
  '.....NNNNNNNNNN.....',
  '....NNNNNNNNNNNN....',
  '...LNNNNNNNNNNNNL...',
  '...LNNNNNNNNNNNNL...',
  '....NNNNNNNNNNNN....',
  '.....NNNNNNNNNN.....',
  '......LLLLLLLL......',
  '......LLLLLLLL......',
  '...LLLLLLLLLLLLLL...',
  '.LLLLLLLLLLLLLLLLL..',
  'LLLLLLLLLLLLLLLLLLLL',
];
/** her head leaning towards him: the head moves, the shoulders stay */
const lean = (rows: string[], headRows: number, dx: number, dy: number) =>
  rows.map((r, i) => {
    if (i >= headRows) return r;
    const src = rows[i - dy] ?? '.'.repeat(r.length);
    return ('.'.repeat(Math.max(0, dx)) + src).slice(0, r.length);
  });
const ASH_LEAN = lean(ASH_BACK, 12, 2, 1);
const JOR_TILT = lean(JOR_BACK, 8, -1, 0);

/** Diddy on the rim with a little folded towel between his ears */
const DIDDY_TOWEL = (() => {
  const d = SPRITES.diddy.map((r) => [...r]);
  for (let x = 7; x <= 12; x++) d[2]![x] = 'x';
  for (let x = 8; x <= 11; x++) d[1]![x] = 'x';
  return d.map((r) => r.join(''));
})();
const DIDDY_WAG = DIDDY_TOWEL.map((r, i) => (i === 9 ? r.slice(0, 17) + 'RR.' : i === 10 ? r.slice(0, 16) + '.R..' : i === 11 ? r.slice(0, 16) + 'RRCR' : r));
const DIDDY_BLINK = DIDDY_TOWEL.map((r, i) => (i === 6 ? r.replace(/K/g, 'R') : r));

const HAT_ASH = SPRITES.ashael.slice(0, 8);
const HAT_JOR = SPRITES.jorren.slice(0, 9);

/** The full moon: a disc of pale thread, its seas a shade darker. */
function fullMoon(r: number) {
  const rows: string[] = [];
  for (let y = -r; y <= r; y++) {
    let row = '';
    for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, y);
      if (d > r + 0.35) row += '.';
      else if ((x === -2 && y === -1) || (x === 1 && y === 2) || (x === 2 && y === -2) || (x === -1 && y === 2)) row += 'U';
      else row += d > r - 0.8 ? 'i' : 'w';
    }
    rows.push(row);
  }
  return rows;
}

/** Where the town's steam comes from: the vents of Kannawa up the slope, a few lower down. */
const PLUMES: Pt[] = [
  [27, 63], [44, 61], [57, 67], [79, 62], [92, 66], [124, 60], [135, 65],
];

/** The moon's path on the bay: short level dashes, wider as they come closer, as light breaks on small waves. */
const MOON_PATH: [number, number, number][] = (() => {
  const r = rng(17);
  const out: [number, number, number][] = [];
  for (let y = HORIZON + 1; y < 53; y++) {
    const half = 1 + Math.floor((y - HORIZON) / 2);
    for (let x = MOON.x - half; x <= MOON.x + half; ) {
      const len = 1 + Math.floor(r() * 3);
      if (r() < 0.55) out.push([x, y, Math.min(len, MOON.x + half - x + 1)]);
      x += len + 1 + Math.floor(r() * 2);
    }
  }
  return out;
})();

function buildBase(): Grid {
  const g = new Grid(W, H);
  const r = rng(7);

  // ---- through the window: the sky at dusk, facing east over the bay ----
  g.vgrad(WIN.x0, WIN.x1, [
    [WIN.y0, '1'],
    [16, '2'],
    [27, '3'],
    [35, '4'],
    [40, '^'],
    [43, '5'],
    [HORIZON, '3'],
  ]);
  for (let k = 0; k < 12; k++) g.set(WIN.x0 + 3 + Math.floor(r() * 118), WIN.y0 + 1 + Math.floor(r() * 14), r() < 0.3 ? 'y' : 'i');
  // the far shore across the bay, low and dark on the right
  g.ridge(84, WIN.x1, (x) => HORIZON - 1 - Math.round(1.8 * Math.sin((x - 84) / 15) + (x > 128 ? (x - 128) / 5 : 0)), HORIZON, '2');
  // the bay, the moon's path on it
  g.vgrad(WIN.x0, WIN.x1, [
    [HORIZON, '3'],
    [48, '2'],
    [56, 'u'],
    [WIN.y1 + 1, 'u'],
  ]);

  // ---- the town going down to the shore: rows of low roofs, darker as they come closer ----
  const rowsY = [54, 57, 60, 63, 66];
  rowsY.forEach((y, row) => {
    for (let x = WIN.x0; x <= WIN.x1; ) {
      const w = 4 + Math.floor(r() * 7);
      const h = 2 + Math.floor(r() * 2);
      const shade = row < 2 ? '1' : '0';
      g.rect(x, y - h + 2, w, h + 14, shade);
      if (r() < 0.4) g.hline(x + 1, x + w - 2, y - h + 1, shade); // a pitched roof
      x += w + (r() < 0.3 ? 1 : 0);
    }
  });
  // street lights: the coast road along the shore, and a few streets climbing the slope
  for (let x = WIN.x0 + 2; x < WIN.x1; x += 3) if (r() < 0.8) g.set(x, 54 + Math.round(Math.sin(x / 19)), r() < 0.3 ? 'l' : '7');
  for (const sx of [34, 64, 88, 128]) for (let y = 57; y < 70; y += 3) g.set(sx + Math.round((y - 57) / 6), y, '7');
  // Beppu Tower: a lattice, neon down one leg, a red light on top
  for (let y = 41; y <= 62; y++) {
    const half = y > 55 ? 2 : 1;
    g.set(TOWER_X - half, y, '0');
    g.set(TOWER_X + half, y, '0');
    if (y % 2 === 0) g.set(TOWER_X, y, '0');
    if (y >= 44 && y <= 58) g.set(TOWER_X + half + 1, y, '8');
  }
  g.vline(TOWER_X, 37, 41, '0');
  g.hline(TOWER_X - 2, TOWER_X + 2, 47, '0');

  // ---- the balcony: the rail across the view, the deck in shadow ----
  g.rect(WIN.x0, 71, WIN.x1 - WIN.x0 + 1, WIN.y1 - 70, 'p');
  for (let x = WIN.x0; x <= WIN.x1; x++) if ((x + 1) % 3 === 0) g.set(x, 72, 'o');
  g.hline(WIN.x0, WIN.x1, 65, 'V');
  g.hline(WIN.x0, WIN.x1, 70, 'V');
  for (let x = WIN.x0 + 5; x < WIN.x1; x += 12) g.vline(x, 65, 70, 'V');

  // ---- the room: concrete cast against cedar boards, its grain in horizontal layers ----
  const concrete = (x0: number, y0: number, w: number, h: number) => {
    // the boards leave long faint lines, a few stitches of a lighter thread, never a full row
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) g.set(x, y, '&');
    const rr = rng(x0 * 31 + y0 + 5);
    for (let y = y0 + 2; y < y0 + h; y += 4) {
      for (let x = x0; x < x0 + w; ) {
        const run = 3 + Math.floor(rr() * 9);
        if (rr() < 0.6) for (let i = 0; i < run; i++) g.set(x + i, y, '%');
        x += run + 1 + Math.floor(rr() * 4);
      }
    }
    g.speckle(x0, y0, w, h, '&', '%', 31, x0 + y0);
  };
  concrete(0, 0, W, WIN.y0 - 1);
  concrete(0, 0, WIN.x0 - 1, H);
  concrete(WIN.x1 + 2, 0, W - WIN.x1 - 2, H);
  // the window frame, in dark wood
  g.hline(WIN.x0 - 1, WIN.x1 + 1, WIN.y0 - 1, 'p');
  g.vline(WIN.x0 - 1, WIN.y0 - 1, H, 'p');
  g.vline(WIN.x1 + 1, WIN.y0 - 1, H, 'p');
  // pegs for the hats
  g.hline(6, 11, 12, 'p');
  g.hline(148, 153, 12, 'p');
  // a paper lantern on the left wall: the warm light of the room
  g.rect(6, 40, 6, 8, 'x');
  g.hline(7, 10, 39, 'p');
  g.hline(7, 10, 48, 'p');
  g.vline(8, 34, 38, 'p');
  g.speckle(6, 40, 6, 8, 'x', 'l', 3, 5);
  // on the right: a shelf, a folded yukata, a bamboo basket of onsen eggs
  g.hline(144, 159, 52, 'o');
  g.rect(145, 47, 8, 5, '2');
  for (let x = 145; x < 153; x += 2) g.set(x, 48, 'U');
  g.hline(145, 152, 50, 'x');
  g.rect(154, 48, 5, 4, 'b');
  g.set(155, 47, 'x');
  g.set(157, 47, 'x');
  g.set(156, 46, 'x');

  // ---- the tub: water, then the near rim and its granite side ----
  g.rect(WIN.x0 - 1, WATER, WIN.x1 - WIN.x0 + 3, RIM - WATER, 'v');
  g.speckle(WIN.x0, WATER, WIN.x1 - WIN.x0, RIM - WATER, 'v', 'u', 4, 2);
  g.rect(0, RIM, W, 2, 'A');
  g.rect(0, RIM + 2, W, H - RIM - 2, '+');
  g.speckle(0, RIM + 2, W, H - RIM - 2, '+', '#', 5, 11);
  g.speckle(0, RIM, W, 2, 'A', '#', 6, 13);
  return g;
}

let base: Grid | null = null;
export const beppuRows = () => (base ??= buildBase()).rows();
const MOON_ROWS = fullMoon(MOON.r);

/** Draws the scene: the static chart, then the moving stitches. s is pixels per stitch; t is seconds. */
function draw(ctx: CanvasRenderingContext2D, t: number, s: number, { taps, progress, nap }: SceneState) {
  const b = brushes(ctx, s, t, taps);
  const { dots, sprite, since, glow } = b;
  b.chart(beppuRows(), 'beppu');

  // the finale: the moon ducks back under the bay (bubbles...), then (at 1.2 s) pops out and bobs like a bath duck
  const fin = since('finale');
  const pop = fin - 1.2;
  const cheer = fin > 1.6 && fin < 6.5;
  // the full moon rises out of the bay: the sea hides what is still below the horizon
  let my = moonY(progress);
  if (fin < 1.2) my = Math.round(my + (HORIZON + MOON.r + 1 - my) * Math.min(1, fin / 0.9));
  else if (pop < 0.15) my = Math.round(HORIZON + MOON.r + 1 + (my - 12 - HORIZON - MOON.r - 1) * (pop / 0.15));
  else if (pop < 4) my = Math.round(my - 12 * Math.exp(-2.2 * (pop - 0.15)) * Math.cos((pop - 0.15) * 8.5));
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W * s, HORIZON * s);
  ctx.clip();
  sprite(MOON_ROWS, 'moon', MOON.x - MOON.r, my - MOON.r);
  ctx.restore();
  if (fin > 0.6 && fin < 1.2) {
    // where it went under, the bay bubbles
    const k = Math.floor(fin * 10);
    dots([[MOON.x - 3 + (k % 5) * 2, HORIZON + 1 - (k % 2)], [MOON.x + 2 - (k % 3) * 2, HORIZON + (k % 3 === 0 ? 0 : 1)]], 'i', 0.9);
  }
  if (pop >= 0 && pop < 0.8) {
    // the splash
    const u = pop / 0.8;
    const drops: Pt[] = [];
    for (let k = 0; k < 14; k++) {
      const vx = (k - 6.5) * 2.2;
      drops.push([MOON.x + vx * u * 2, HORIZON - 1 - 30 * u * (1 - u) * (1 - Math.abs(k - 6.5) / 9)]);
    }
    dots(drops, 'i', 1 - u);
    glow(MOON.x, HORIZON, 16, '#dceaff', 0.5 * (1 - u));
  }
  // its path on the water grows longer as it climbs
  const reach = Math.max(0, Math.min(1, (HORIZON - my + 2) / 14));
  const path = MOON_PATH.filter(([, y]) => (y - HORIZON) / (53 - HORIZON) <= reach);
  for (const [x, y, len] of path) dots(run(x, y, len), 'Q');

  // stars twinkle, each on its own clock
  const r = rng(3);
  for (let k = 0; k < 9; k++) {
    const x = WIN.x0 + 3 + Math.floor(r() * 118);
    const y = WIN.y0 + 1 + Math.floor(r() * 16);
    if (phase(t, 3 + r() * 5, k) < 0.12) dots([[x, y]], 'w');
  }

  // the moon's path shimmers: glints change thread, each on its own clock
  path.forEach(([x, y, len], k) => {
    if (phase(t, 2.6 + (k % 3) * 0.7, k * 0.83) < 0.3) dots(run(x, y, len), k % 3 ? 'U' : 'i');
  });
  // touch the moon: it shines brighter for a moment and a star falls
  const moon = since('moon');
  if (moon < 2.2) {
    const k = Math.floor(moon / 0.12);
    if (k < 14) dots([[MOON.x - 14 - k * 3, 12 + k], [MOON.x - 13 - k * 3, 12 + k]], k < 10 ? 'w' : 'i', 1 - k / 16);
    glow(MOON.x, my, 10, '#dfe9ff', 0.25 * (1 - moon / 2.2));
  }

  // town lights come on one by one at nightfall, then hold; two of them flicker
  const lr = rng(21);
  for (let k = 0; k < 26; k++) {
    const x = WIN.x0 + 2 + Math.floor(lr() * 120);
    const y = 56 + Math.floor(lr() * 12);
    const on = 2 + lr() * 24;
    const col = lr() < 0.6 ? 'l' : '7';
    if (t > on && !(k < 2 && phase(t, 5 + k * 2, k) < 0.06)) dots([[x, y]], col);
  }
  // a ferry crossing the bay, once every ninety seconds
  const fp = phase(t, 90, 30);
  if (fp < 0.75) {
    const fx = Math.round(WIN.x0 + 3 + (fp / 0.75) * 118);
    dots([[fx, 50], [fx + 1, 50]], 'l');
    dots([[fx, 51], [fx + 1, 51]], '7', 0.5);
  }
  // the light on top of the tower, slow
  if (phase(t, 1.8) < 0.5) dots([[TOWER_X, 36]], '8');

  // ---- the town's steam: soft columns rising from the vents, widening, leaning with the breeze ----
  PLUMES.forEach(([px, py], k) => {
    // one puff per row of stitches, so the column is continuous; each puff swells as it climbs and thins out near the top
    const life = 7 + (k % 4) * 1.3;
    const step = 0.3;
    const n = Math.ceil(life / step);
    const top = life / step;
    for (let i = 0; i < n; i++) {
      const a = phase(t, life, (k * 1.3 + i * step) % life) * life;
      const rise = a / step;
      const y = Math.round(py - rise);
      const lean = -rise * 0.2;
      const drift = Math.sin(a * 0.7 + k * 1.7 + rise * 0.22) * (0.3 + rise / 16);
      const width = 1 + Math.min(4, Math.floor(rise / 5)) + ((i + k) % 3 === 0 ? 1 : 0);
      const left = rise / top; // how far up its life the puff is
      const fade = left > 0.8 ? 0.14 : left > 0.6 ? 0.24 : rise < 2 ? 0.34 : 0.4;
      const pts: Pt[] = [];
      for (let j = 0; j < width; j++) {
        // high up, the column breaks into separate stitches, like steam coming apart
        if (left > 0.55 && (j + i + k) % 2 === 1) continue;
        pts.push([Math.round(px + lean + drift) + j - Math.floor(width / 2), y]);
      }
      dots(pts, '~', fade);
    }
  });

  // depth: the evening air over the town and the bay, beyond the glass
  b.haze(WIN.x0, WIN.y0, WIN.x1 - WIN.x0 + 1, 64, '#2e3260', 0.38);
  b.vignette(76, 72, 30, 104, 0.38, W, H);

  // ---- the two of them, from behind; now and then she leans her head on his shoulder ----
  const L = phase(t, 26, 6);
  const leaning = (L > 0.35 && L < 0.8) || cheer;
  const settling = (L > 0.33 && L <= 0.35) || (L >= 0.8 && L < 0.82);
  const ash = leaning ? ASH_LEAN : settling ? lean(ASH_BACK, 12, 1, 0) : ASH_BACK;
  const tilt = leaning && (L > 0.4 || cheer);
  const jor = tilt ? JOR_TILT : JOR_BACK;
  // the moon popping out makes them jump
  const jump = pop >= 0 && pop < 0.35 ? 2 : 0;
  // a word found: they bob up in the water
  const hop = since('word') < 0.25 ? 2 : since('word') < 0.5 ? 1 : 0;
  const ashUp = (!leaning && phase(t, 7.1) < 0.12 ? 1 : 0) + jump + hop;
  const jorUp = (!leaning && phase(t, 8.3, 3) < 0.1 ? 1 : 0) + jump + hop;
  sprite(ash, leaning ? 'ash-lean' : settling ? 'ash-lean1' : 'ash-back', 54, WATER + 2 - ASH_BACK.length - ashUp);
  sprite(jor, tilt ? 'jor-tilt' : 'jor-back', 73, WATER + 2 - JOR_BACK.length - jorUp);
  // a heart rises between them while she leans
  if (leaning) {
    const hp = cheer ? phase(t, 1.6) : (L - 0.4) / 0.4;
    if (hp > 0 && hp < 1) {
      const hy = Math.round(60 - hp * 14);
      ctx.globalAlpha = hp > 0.75 ? 0.5 : 0.9;
      sprite(['P.P', 'PPP', '.P.'], 'heart-small', 72, hy);
      ctx.globalAlpha = 1;
    }
  }
  // the water closes over their shoulders, little rings around them
  sprite(['v'.repeat(44), 'v'.repeat(44)], 'water-band', 52, WATER);
  // and in the finale, a bath duck pops up between them, and bobs in time with the moon
  if (pop >= 0 && pop < 9) {
    const rise = Math.min(1, pop / 0.3);
    const bob = Math.round(Math.exp(-1.2 * pop) * Math.cos(pop * 8.5) * 2) + (phase(t, 1.2) < 0.5 ? 0 : 1);
    sprite(SPRITES.duck, 'duck', 70, WATER - 5 + Math.round((1 - rise) * 6) + bob);
  }
  for (let x = 53; x < 95; x += 4) if (phase(t, 2.2, x * 0.3) < 0.5) dots([[x, WATER + (x % 8 === 1 ? 1 : 0)]], 'Q');
  const tub = since('tub');
  if (tub < 1.8) {
    const k = Math.floor(tub / 0.22);
    dots([[73 - k * 3, WATER + 2], [74 + k * 3, WATER + 2], [73 - k * 3, WATER + 3], [74 + k * 3, WATER + 3]], 'i', 0.8);
  }

  // ---- Diddy on the near rim, facing us, his towel on his head; he sneezes and the towel jumps ----
  const sneeze = Math.min(phase(t, 19, 12) * 19, since('diddy'), pop >= 0.3 ? pop - 0.3 : Infinity);
  const blink = phase(t, 4.7, 2) < 0.035;
  // asleep under his towel when nobody plays (but a sneeze still wakes him)
  const asleep = !!nap && sneeze > 1.4;
  let diddy = blink || asleep ? DIDDY_BLINK : phase(t, 1.1) < 0.5 ? DIDDY_WAG : DIDDY_TOWEL;
  let key = blink || asleep ? 'did-b' : diddy === DIDDY_WAG ? 'did-w' : 'did-a';
  let towelUp = 0;
  if (sneeze < 1.4) {
    if (sneeze < 0.4) {
      diddy = DIDDY_BLINK;
      key = 'did-b';
    } else {
      diddy = DIDDY_TOWEL.map((row, i) => (i <= 2 ? row.replace(/x/g, '.') : row));
      key = 'did-t';
      towelUp = sneeze < 1.1 ? (sneeze < 0.7 ? 4 : 3) : 0;
    }
  }
  const dx = 31;
  const dy = RIM + 1 - diddy.length;
  sprite(diddy, key, dx, dy);
  if (towelUp) dots([[dx + 8, dy + 1 - towelUp], [dx + 9, dy + 1 - towelUp], [dx + 10, dy + 1 - towelUp], [dx + 11, dy + 1 - towelUp]], 'x');
  if (sneeze >= 0.4 && sneeze < 0.9) dots([[dx + 9, dy - 3], [dx + 4, dy + 2], [dx + 15, dy + 1], [dx + 13, dy - 4]], 'y');
  if (asleep) b.zzz(dx + 16, dy - 4);

  // ---- steam off the bath: the main motion, slow wisps curling up over the view ----
  for (let k = 0; k < 8; k++) {
    const life = 6.2 + (k % 3) * 1.9;
    const a = phase(t, life, k * 2.3) * life;
    const x0 = 24 + ((k * 41) % 112);
    const rise = Math.floor(a / 0.5);
    const pts: Pt[] = [];
    for (let j = 0; j < 4; j++) {
      const rr = rise - j;
      if (rr < 0) continue;
      pts.push([x0 + Math.round(Math.sin((a - j * 0.5) * 0.9 + k) * 1.6), WATER - 1 - rr]);
    }
    dots(pts, '~', a > life - 2 ? 0.2 : a < 1 ? 0.3 : 0.45);
  }
  if (tub < 2.4) {
    const k = Math.floor(tub / 0.3);
    const pts: Pt[] = [];
    for (let i = -3; i <= 3; i++) pts.push([74 + i * 2 + (k % 2), WATER - 3 - k]);
    dots(pts, '~', Math.max(0.15, 0.7 - tub * 0.25));
  }

  // their hats on the pegs; they wiggle when touched
  for (const [id, x, rows] of [['hat-ash', 0, HAT_ASH], ['hat-jor', 142, HAT_JOR]] as const) {
    const h = since(id);
    const off = h < 1.2 ? ([1, -1, 1, 0][Math.floor(h / 0.3)] ?? 0) : 0;
    sprite([...rows], id, x + off, 13 - (off ? 1 : 0));
  }
  // onsen eggs: one cracks open, a golden yolk
  const eggs = since('eggs');
  if (eggs < 3) dots([[156, 46], [156, 45]], eggs < 0.4 ? 'x' : 'Y');

  // ---- light: one warm lamp in the room, the cool moon outside ----
  const lamp = since('lantern') < 2 ? 0.42 : 0.28 + (phase(t, 3.7) < 0.08 ? 0.04 : 0);
  glow(9, 44, 30, '#ff9d42', lamp);
  glow(9, 44, 8, '#ffd27a', lamp * 0.8);
  glow(MOON.x, my, 18, '#bcd2ff', 0.06 + 0.1 * reach + (cheer ? 0.15 : 0));
  if (fin < 9) b.fireworks(fin, 1.8, 24, 8, 110, 24, 'XPywY');
  glow(74, 84, 50, '#ff9d42', 0.08);
  glow(152, 50, 16, '#ff9d42', 0.1);
}

/** Touch zones, in stitches. */
const HITS: Hit[] = [
  { id: 'diddy', x: 30, y: 68, w: 22, h: 18, label: 'Diddy' },
  { id: 'tub', x: 52, y: 60, w: 44, h: 26, label: 'Le bain' },
  { id: 'moon', x: 106, y: 30, w: 20, h: 18, label: 'La lune' },
  { id: 'hat-ash', x: 0, y: 10, w: 18, h: 12, label: 'Le chapeau d’Ashaël' },
  { id: 'hat-jor', x: 142, y: 10, w: 18, h: 12, label: 'Le chapeau de Jorren' },
  { id: 'eggs', x: 152, y: 43, w: 8, h: 10, label: 'Des œufs d’onsen' },
  { id: 'lantern', x: 3, y: 33, w: 12, h: 17, label: 'La lanterne' },
];

export const BEPPU: LivingScene = {
  id: 'enfers',
  W,
  H,
  // on a phone: the two of them, Diddy and the moon
  focus: { x: 26, y: 18, w: 104, h: 70 },
  hits: HITS,
  diddy: () => ({ x: 31 + 10, y: RIM + 1 - DIDDY_TOWEL.length + 9.5 }),
  label: 'Ashaël et Jorren dans le bain de pierre de leur balcon, de dos, face à la baie qui fume. Diddy, une serviette sur la tête, est assis sur le rebord.',
  draw,
};
