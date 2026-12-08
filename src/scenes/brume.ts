/**
 * The Parchments of Oriandre: chapters 1 to 3. The island of warm winds at dusk, wrapped in the mist of the opal year.
 * On the left the inn of the Singing Leaven, its window full of loaves; beside it the wall of Parchments Without
 * Addressee. Jorren has just pinned his. Across the street Ashaël waits with Diddy; behind her, over the bay, the
 * saffron promontory where she lives, its houses balanced on the cliffs. Now and then the wind of Oriandre tears a
 * parchment off the wall and carries it to her cheek. Each word found lifts the mist a little.
 *
 * Little secrets: the singing loaves, the wall (a parchment flies), the street lanterns that crackle, the kites
 * circling, the weathercock, Jorren and Ashaël (they wave), Diddy.
 */
import { drawActor } from '../art/actor.ts';
import { Grid, rng } from '../art/grid.ts';
import { brushes, phase, type Hit, type LivingScene, type Pt, type SceneState } from './kit.ts';

export const W = 160;
export const H = 90;

const HORIZON = 46;
const STREET = 74; // where the street meets the houses
const WALL = { x: 50, y: 33, w: 22, h: 26 };
// Jorren by the wall, a little further off; Ashaël and Diddy across the street, nearer to us
const JOR = { x: 80, floor: 80 };
const ASH = { x: 120, floor: 86 };
const DID = { x: 141, floor: 88 };
const LANTERNS = [94, 154];

/** a parchment pinned on the wall, or flying */
const NOTE = ['xxxx', 'xKKx', 'xxxx', 'xKKx', 'xxxx'];
const NOTE_FLIP = ['xxxx', 'xKKx', 'xxxx', 'xxx.', '.x..'];
/** a kite, wings up and down */
const KITE_UP = ['o...o', '.ooo.', '..o..'];
const KITE_DOWN = ['.....', 'ooooo', '..o..'];
/** a little music note, rising from the loaves */
const NOTE_MUSIC = ['.ll', '.l.', 'll.'];

function buildBase(): Grid {
  const g = new Grid(W, H);
  const r = rng(3);

  // a dusk that turns purple, as it does over Oriandre
  g.vgrad(0, W - 1, [
    [0, '2'],
    [12, '3'],
    [24, '4'],
    [33, '5'],
    [40, '6'],
    [HORIZON, '7'],
  ]);
  for (let k = 0; k < 8; k++) g.set(Math.floor(r() * W), Math.floor(r() * 12), 'i');
  // the bay
  g.vgrad(0, W - 1, [
    [HORIZON, '6'],
    [HORIZON + 2, 'Q'],
    [HORIZON + 8, 'v'],
    [60, 'u'],
  ]);
  for (let k = 0; k < 30; k++) g.hline(Math.floor(r() * W), Math.floor(r() * W) % W, HORIZON + 2 + Math.floor(r() * 8), 'Q');

  // ---- across the bay: her saffron promontory, houses balanced on the cliffs ----
  g.ridge(92, W - 1, (x) => 37 + Math.round(3 * Math.sin((x - 92) / 9) + (x < 104 ? (104 - x) * 0.8 : 0)), HORIZON + 6, 'p');
  g.ridge(92, W - 1, (x) => 42 + Math.round(2 * Math.sin((x - 92) / 6)), HORIZON + 6, 'o');
  const hr = rng(9);
  for (let x = 100; x < W - 2; ) {
    const w = 3 + Math.floor(hr() * 3);
    const top = 30 + Math.floor(hr() * 6) + (x < 108 ? 4 : 0);
    g.rect(x, top, w, 39 - top, hr() < 0.5 ? 'Y' : hr() < 0.5 ? '7' : 'O');
    g.hline(x - 1, x + w, top - 1, hr() < 0.6 ? '8' : 'o');
    if (hr() < 0.7) g.set(x + 1, top + 2, 'l');
    x += w + (hr() < 0.3 ? 1 : 0);
  }

  // ---- the street: clay houses down the slope on the right, cobbles in front ----
  for (let x = 84; x < W; ) {
    const w = 8 + Math.floor(r() * 6);
    const top = 50 + Math.floor(r() * 4) + Math.floor((x - 84) / 14);
    g.rect(x, top, w, STREET - top, r() < 0.5 ? '%' : '=');
    g.hline(x - 1, x + w, top - 1, '8');
    g.hline(x, x + w - 1, top - 2, 'o');
    for (let wx = x + 2; wx < x + w - 2; wx += 4) {
      g.rect(wx, top + 4, 2, 3, r() < 0.6 ? 'l' : '7');
      g.set(wx, top + 3, 'p');
    }
    x += w;
  }
  g.vgrad(0, W - 1, [
    [STREET, 'Z'],
    [82, 'A'],
    [H, 'A'],
  ]);
  for (let y = STREET + 1; y < H; y += 2) for (let x = (y % 4) * 2; x < W; x += 5) g.hline(x, x + 2, y, y < 82 ? 'V' : 'Z');

  // ---- the inn of the Singing Leaven ----
  g.rect(0, 14, 47, STREET - 14, '=');
  for (let y = 16; y < STREET; y += 3) for (let x = (y % 2) * 3; x < 47; x += 6) g.hline(x, x + 3, y, '%');
  // its clay roof and the weathercock
  g.poly(
    [
      [-2, 15],
      [49, 15],
      [42, 6],
      [4, 6],
    ],
    '8',
  );
  for (let x = 2; x < 47; x += 3) g.vline(x, 8, 14, 'o');
  g.hline(3, 43, 6, 'o');
  g.vline(30, 1, 5, 'K');
  // the big arched window, the loaves on their shelves
  g.rect(6, 34, 26, 26, 'p');
  g.ellipse(19, 34, 13, 6, 'p');
  g.rect(8, 35, 22, 23, 'l');
  g.ellipse(19, 35, 11, 4.6, 'l');
  for (const sy of [42, 50, 57]) {
    g.hline(8, 29, sy, 'o');
    for (let bx = 9; bx < 29; bx += 4) {
      g.hline(bx, bx + 2, sy - 1, 'c');
      g.hline(bx + 1, bx + 1, sy - 2, 'c');
    }
  }
  g.vline(19, 30, 57, 'p');
  // the door, and the sign: a loaf on a bracket
  g.rect(36, 44, 9, STREET - 44, 'p');
  g.ellipse(40.5, 44, 4.5, 3, 'p');
  g.set(43, 58, 'E');
  g.hline(33, 47, 25, 'K');
  g.vline(47, 23, 27, 'K');
  g.rect(36, 27, 9, 4, 'c');
  g.hline(37, 43, 26, 'c');
  g.hline(38, 42, 28, 'C');

  // ---- the wall of Parchments Without Addressee ----
  g.rect(WALL.x, WALL.y, WALL.w, WALL.h, 'o');
  g.rect(WALL.x + 1, WALL.y + 1, WALL.w - 2, WALL.h - 2, 'p');
  g.hline(WALL.x - 1, WALL.x + WALL.w, WALL.y - 1, 'o');
  for (let k = 0; k < 9; k++) {
    const nx = WALL.x + 2 + (k % 3) * 6 + (k % 2);
    const ny = WALL.y + 3 + Math.floor(k / 3) * 7 + (k % 3);
    g.stamp(NOTE, nx, ny);
    g.set(nx + 1, ny - 1, '8'); // the pin
  }
  g.vline(WALL.x + 2, WALL.y + WALL.h, STREET, 'p');
  g.vline(WALL.x + WALL.w - 3, WALL.y + WALL.h, STREET, 'p');

  // street lanterns on their posts
  for (const lx of LANTERNS) {
    g.vline(lx, 52, STREET + 6, 'K');
    g.rect(lx - 1, 49, 3, 3, 'l');
    g.hline(lx - 1, lx + 1, 48, 'K');
  }
  return g;
}

let base: Grid | null = null;
const rows = () => (base ??= buildBase()).rows();

/** One band of mist: a long dithered cloud, charted once (for a density), then slid sideways a stitch at a time. */
const bands = new Map<string, string[]>();
function mistRows(h: number, seed: number, density: number, c: string): string[] {
  const k = `${h}:${seed}:${density}:${c}`;
  let rowsOut = bands.get(k);
  if (!rowsOut) {
    const r = rng(seed);
    const holes = Array.from({ length: 5 }, () => [Math.floor(r() * W), 10 + Math.floor(r() * 20)] as const);
    rowsOut = Array.from({ length: h }, (_, j) => {
      let row = '';
      const edge = Math.min(j + 1, h - j) / (h / 2);
      for (let X = 0; X < W; X++) {
        const gap = holes.some(([hx, hw]) => Math.abs(X - hx) < hw * 0.5 || Math.abs(X + W - hx) < hw * 0.5);
        row += !gap && ((X * 7 + j * 13 + seed) % 11) / 11 < density * edge ? c : '.';
      }
      return row;
    });
    bands.set(k, rowsOut);
  }
  return rowsOut;
}

function draw(ctx: CanvasRenderingContext2D, t: number, s: number, { taps, progress, nap }: SceneState) {
  const b = brushes(ctx, s, t, taps);
  const { dots, sprite, since, glow } = b;
  b.chart(rows(), 'brume');
  const fog = 1 - Math.min(1, Math.max(0, progress));
  // the finale: Diddy winds up, sneezes (at 1.2 s), and blows the last of the mist out to sea
  const fin = since('finale');
  const blown = fin >= 1.15 && fin < 3 ? (fin - 1.15) / 1.85 : -1;
  const cheer = fin > 1.6 && fin < 6;

  // the sun just set: a warm glow behind the promontory
  glow(140, HORIZON, 40, '#ffb27a', 0.12 + 0.1 * (1 - fog));
  // the sky clears all at once
  if (fin > 1.2 && fin < 5) glow(140, HORIZON, 70, '#ffb27a', 0.4 * (1 - (fin - 1.2) / 3.8));
  // the sea glints, slowly
  for (let k = 0; k < 14; k++) {
    const x = (k * 37 + 11) % W;
    const y = HORIZON + 2 + ((k * 5) % 8);
    if (phase(t, 3.1 + (k % 4), k) < 0.2) dots([[x, y], [x + 1, y]], 'i', 0.7);
  }

  // two kites circle over the bay
  for (let k = 0; k < 2; k++) {
    const sk = Math.min(since('kite'), fin > 1.4 ? fin - 1.4 : Infinity);
    const swoop = sk < 2.5 ? Math.sin((sk / 2.5) * Math.PI) * 8 : 0;
    const a = t * (0.21 + k * 0.05) + k * 2;
    const kx = 120 + Math.cos(a) * (16 + k * 6);
    const ky = 14 + Math.sin(a) * 4 + k * 5 + swoop;
    const up = phase(t, 0.7 + k * 0.2) < 0.5;
    sprite(up ? KITE_UP : KITE_DOWN, up ? 'kite-u' : 'kite-d', kx, ky);
  }

  // depth: the air of the opal year between us and the far shore
  b.haze(62, 0, W - 62, 70, '#4a3f6b', 0.42, 16);

  // the weathercock turns with the wind
  const vane = since('vane') < 2 ? Math.floor(t * 8) % 4 : Math.floor(t / 4) % 2;
  dots(vane % 2 ? [[28, 1], [29, 1], [30, 1], [31, 1], [32, 1]] : [[30, 0], [30, 1], [31, 1], [29, 1]], 'K');

  // ---- the window glows; touched, the loaves sing ----
  glow(19, 46, 22, '#ffcf7a', 0.22 + (phase(t, 4.3) < 0.06 ? 0.04 : 0));
  const sing = since('bread');
  if (sing < 3) {
    for (let k = 0; k < 3; k++) {
      const u = (sing - k * 0.4) / 2.2;
      if (u < 0 || u > 1) continue;
      sprite(NOTE_MUSIC, 'note-m', 12 + k * 6 + Math.round(Math.sin(u * 6 + k) * 1.5), 38 - u * 26, 1 - u);
    }
  }

  // ---- the wall: the notes lift in the draught; the wind tears one off and takes it to her ----
  for (let k = 0; k < 9; k++) {
    const nx = WALL.x + 2 + (k % 3) * 6 + (k % 2);
    const ny = WALL.y + 3 + Math.floor(k / 3) * 7 + (k % 3);
    if (phase(t, 2.3 + (k % 4) * 0.6, k) < 0.25) sprite(NOTE_FLIP, 'note-flip', nx, ny);
  }
  const P = 19;
  const fp = Math.min(phase(t, P, 3) * P, since('wall'));
  const reading = fp > 2.6 && fp < 6;
  if (fp < 2.6) {
    // the flight: out of the wall, a loop in the wind, onto her cheek
    const u = fp / 2.6;
    const x = WALL.x + 10 + (ASH.x - 3 - WALL.x - 10) * u;
    const y = WALL.y + 8 - Math.sin(u * Math.PI) * 18 + Math.sin(u * 9) * 2 + u * 12;
    sprite(Math.floor(fp * 6) % 2 ? NOTE : NOTE_FLIP, Math.floor(fp * 6) % 2 ? 'note' : 'note-flip', x, y);
    // the gust that carries it
    for (let k = 0; k < 3; k++) dots([[x - 4 - k * 3, y + (k % 2)], [x - 5 - k * 3, y + (k % 2)]], 'i', 0.4);
  }

  // ---- the two of them, not yet together ----
  b.vignette(104, 66, 34, 112, 0.42, W, H);
  b.shadow(JOR.x, JOR.floor, 14);
  b.shadow(ASH.x, ASH.floor, 16);
  b.shadow(DID.x, DID.floor, 14);
  const jorWave = since('jorren') < 2.2 || since('word') < 1.6 || cheer;
  drawActor(ctx, 'jor', jorWave ? 'wave' : 'idle', jorWave ? Math.min(since('jorren'), since('word'), fin) : t, JOR.x, JOR.floor, s);
  const ashWave = since('ashael') < 2.2 || since('word') < 1.6 || cheer;
  drawActor(ctx, 'ash', ashWave ? 'wave' : reading ? 'cast' : 'idle', ashWave ? Math.min(since('ashael'), since('word'), fin) : reading ? fp - 2.6 : t + 1.3, ASH.x, ASH.floor, s);
  if (reading) sprite(NOTE, 'note', ASH.x - 9, ASH.floor - 14);
  const pet = since('diddy');
  if (fin < 2.4) drawActor(ctx, 'did', 'sneeze', fin - 0.3, DID.x, DID.floor, s);
  else drawActor(ctx, 'did', pet < 2 ? 'sneeze' : nap ? 'nap' : 'idle', pet < 2 ? pet + 0.5 : t + 0.7, DID.x, DID.floor, s);
  if (nap && pet >= 2 && fin > 6) b.zzz(DID.x + 3, DID.floor - 17);
  // the sneeze itself: a puff at the snout, then a cone of mist and sparkles blasted across the street, out to sea
  if (blown >= 0 && blown < 0.85) {
    const u = blown / 0.85;
    const nose: Pt = [DID.x - 8, DID.floor - 9];
    if (u < 0.3) {
      const r = 2 + u * 14;
      const puff: Pt[] = [];
      for (let a = 0; a < 16; a++) puff.push([nose[0] + Math.cos(a) * r - r * 0.4, nose[1] + Math.sin(a * 1.7) * r * 0.6]);
      dots(puff, 'w', 1 - u / 0.3);
      glow(nose[0], nose[1], 14, '#ffffff', 0.5 * (1 - u / 0.3));
    }
    const sr = rng(41);
    const mist: Pt[] = [];
    const spark: Pt[] = [];
    for (let k = 0; k < 70; k++) {
      const vx = 60 + sr() * 110;
      const vy = (sr() - 0.65) * 50;
      const x = nose[0] - vx * u * 1.3;
      const y = nose[1] + vy * u * 1.3 + sr() * 3;
      if (k % 4) mist.push([x, y], [x + 1, y], [x, y + 1], [x - 1, y + 1]);
      else spark.push([x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]);
    }
    dots(mist, k2(t) ? 'U' : '~', 0.9 * (1 - u));
    dots(spark, 'y', 1 - u * u);
  }
  // ---- lanterns, crackling ----
  for (const lx of LANTERNS) {
    const crack = since('lantern') < 1.5;
    glow(lx, 50, 9, '#ffcf7a', 0.28 + (phase(t, 2.7, lx) < 0.05 || crack ? 0.12 : 0));
    if (crack) {
      const k = Math.floor(since('lantern') / 0.1);
      dots([[lx - 2 + (k % 5), 47 - (k % 3)], [lx + 2 - (k % 4), 46 + (k % 2)]], 'y', 1 - since('lantern') / 1.5);
    }
  }

  // ---- the mist of the opal year: thick at first, it lifts with each word ----
  // (densities come in eighths, so each is charted only once)
  const band = (y: number, h: number, speed: number, seed: number, dens: number, c: string, alpha: number, push = 0) => {
    const d = Math.round(dens * 8) / 8;
    if (d <= 0) return;
    const chart = mistRows(h, seed, d, c);
    const off = (((Math.floor(t * speed) % W) + W) % W) - Math.round(push);
    sprite(chart, `mist:${h}:${seed}:${d}:${c}`, off, y, alpha);
    sprite(chart, `mist:${h}:${seed}:${d}:${c}`, off - W, y, alpha);
  };
  if (fog > 0.02) {
    // the bands go one by one as the mist lifts (fewer to draw, too: this was the heaviest scene)
    if (fog > 0.5) band(20, 8, 0.9, 1, 0.55 * fog, '~', 0.32);
    band(40, 10, -0.7, 2, 0.6 * fog, 'U', 0.3);
    band(58, 9, 0.5, 3, 0.55 * fog, '~', 0.3 * fog + 0.08);
    if (fog > 0.25) band(74, 8, -0.4, 4, 0.5 * fog, 'U', 0.26);
  } else if (blown >= 0) {
    // the last mist, blown away to the left, faster and fainter
    const push = blown * blown * 150;
    band(40, 10, -0.7, 2, 0.18, 'U', 0.34 * (1 - blown), push);
    band(58, 9, 0.5, 3, 0.18, '~', 0.3 * (1 - blown), push * 1.2);
  } else band(44, 4, -0.5, 5, 0.25, '~', 0.18);

  // fireworks of stitches over the bay
  if (fin < 8) b.fireworks(fin, 1.7, 12, 2, 130, 30, 'yXlwG');
}

/** every other twelfth of a second: the mist's threads swap as it flies */
const k2 = (t: number) => Math.floor(t * 12) % 2 === 0;

const HITS: Hit[] = [
  { id: 'bread', x: 6, y: 28, w: 26, h: 32, label: 'Les pains qui chantent' },
  { id: 'wall', x: WALL.x, y: WALL.y, w: WALL.w, h: WALL.h, label: 'Le mur des Parchemins Sans Destinataire' },
  { id: 'lantern', x: LANTERNS[0]! - 3, y: 46, w: 7, h: 8, label: 'La lanterne' },
  { id: 'lantern', x: LANTERNS[1]! - 3, y: 46, w: 7, h: 8, label: 'La lanterne' },
  { id: 'kite', x: 92, y: 4, w: 60, h: 22, label: 'Les milans' },
  { id: 'vane', x: 25, y: 0, w: 10, h: 6, label: 'La girouette' },
  { id: 'jorren', x: JOR.x - 9, y: JOR.floor - 24, w: 18, h: 24, label: 'Jorren' },
  { id: 'ashael', x: ASH.x - 9, y: ASH.floor - 26, w: 18, h: 26, label: 'Ashaël' },
  { id: 'diddy', x: DID.x - 9, y: DID.floor - 15, w: 18, h: 15, label: 'Diddy' },
];

export const BRUME: LivingScene = {
  id: 'brume',
  W,
  H,
  focus: { x: 46, y: 26, w: 110, h: 62 },
  hits: HITS,
  diddy: () => ({ x: DID.x, y: DID.floor - 5.5 }),
  label: 'Oriandre au crépuscule, dans la brume. Jorren devant le mur des Parchemins Sans Destinataire ; de l’autre côté de la rue, Ashaël et Diddy.',
  draw,
};
