/**
 * The City of Pearls: chapter 9, the Kingdom of Tea. A terrace hung over the port at night. Behind, the mountains,
 * the city and its tall tower of stacked tiers, the floating taverns on the black water. Over the terrace a string of
 * lanterns: each word found lights one, turquoise, and its reflection trembles in the water. The two of them stand at
 * the red railing with their pearl teas; a little sky gondola crosses the mountains on its cable.
 *
 * Little secrets: the dragon (a distracted jade dragon flies by), the pearl teas, the floating tavern, the lanterns
 * (a sky lantern floats away), the cat on the railing, the gondola, the two of them, Diddy.
 */
import { drawActor } from '../art/actor.ts';
import { Grid, rng } from '../art/grid.ts';
import { brushes, phase, run, type Hit, type LivingScene, type Pt, type SceneState } from './kit.ts';

export const W = 160;
export const H = 90;

const SHORE = 58; // where the city meets the water
const RAIL = 76; // the terrace railing
const TOWER = 122;
const N_LANTERNS = 8;
// she stands nearer to us, he half a step back, by the railing
const ASH = { x: 34, floor: 89 };
const JOR = { x: 57, floor: 86 };
const DID = { x: 96, floor: RAIL + 1 };
const CAT = { x: 140, y: RAIL - 4 };

/** the string of lanterns: where lantern k hangs */
const lantern = (k: number) => {
  const x = 10 + (k * 140) / (N_LANTERNS - 1);
  const u = (x - 80) / 80;
  return { x: Math.round(x), y: Math.round(4 + 10 * (1 - u * u)) };
};
const LANTERN_OFF = ['.rrr.', 'QQQQQ', 'QuQuQ', 'QQQQQ', 'QuQuQ', '.rrr.', '..8..'];
const LANTERN_ON = ['.rrr.', 'XXXXX', 'XwXwX', 'XXwXX', 'XXXXX', '.rrr.', '..8..'];
/** a pearl tea, its straw, the dark pearls at the bottom */
const TEA = ['...K', '..K.', 'xxxx', 'x66x', 'x66x', 'x00x', '.xx.'];
const TEA_B = ['...K', '..K.', 'xxxx', 'x60x', 'x06x', 'x66x', '.xx.'];
/** a floating tavern: a low boat, a lit cabin, red lanterns */
const TAVERN = ['..r.....r..', '.rrrrrrrrr.', '..lll.lll..', '..lll.lll..', 'ppppppppppp', '.ppppppppp.'];
/** the cat on the railing, and its tail */
const CAT_ROWS = ['R...C', 'RR.CC', 'RKCKC', 'CCCCC', '.CRRC', '.CCRRC'];
const GONDOLA = ['..K..', 'rrrrr', 'rlrlr', 'rrrrr'];
const SKY_LANTERN = ['.l.', 'lyl', 'lll', '.6.'];

function buildBase(): Grid {
  const g = new Grid(W, H);
  const r = rng(13);

  // the night, warmed at the bottom by the city
  g.vgrad(0, W - 1, [
    [0, '0'],
    [16, '1'],
    [32, '2'],
    [44, '3'],
    [SHORE - 4, '4'],
  ]);
  for (let k = 0; k < 16; k++) g.set(Math.floor(r() * W), Math.floor(r() * 26), r() < 0.3 ? 'y' : 'i');
  // the mountains behind the city, and the gondola's cable
  g.ridge(0, W - 1, (x) => 28 + Math.round(6 * Math.sin(x / 17) + 3 * Math.sin(x / 7 + 1)), SHORE, 'j');
  g.ridge(0, W - 1, (x) => 38 + Math.round(4 * Math.sin(x / 11 + 2)), SHORE, '1');
  g.line(0, 26, 70, 34, 'V');

  // ---- the tower: tiers stacked like a stalk of bamboo, a spire ----
  const T = TOWER;
  g.vline(T, 2, 10, '2');
  g.rect(T - 2, 10, 5, 4, '2');
  for (let k = 0; k < 8; k++) {
    const y = 14 + k * 4;
    g.poly(
      [
        [T - 3.5, y],
        [T + 4.5, y],
        [T + 5.5, y + 4],
        [T - 4.5, y + 4],
      ],
      '2',
    );
    g.hline(T - 4, T + 4, y, 'X');
  }
  g.rect(T - 6, 46, 13, SHORE - 46, '2');
  for (let y = 48; y < SHORE; y += 3) g.hline(T - 5, T + 5, y, 'l');

  // ---- the city along the shore: towers, shops, red signs ----
  for (let x = 0; x < W; ) {
    const w = 4 + Math.floor(r() * 7);
    const top = SHORE - 6 - Math.floor(r() * 12);
    if (Math.abs(x - T) > 8) {
      g.rect(x, top, w, SHORE - top, r() < 0.5 ? '1' : '2');
      for (let y = top + 2; y < SHORE - 1; y += 2) for (let i = x + 1; i < x + w - 1; i += 2) if (r() < 0.45) g.set(i, y, r() < 0.7 ? 'l' : 'X');
      if (r() < 0.35) g.vline(x + w - 1, top + 2, top + 6, r() < 0.5 ? 'r' : '8');
    }
    x += w;
  }
  // the hill of red lanterns on the left, like a street climbing in the dark
  for (let k = 0; k < 18; k++) {
    const x = 4 + k * 2 + (k % 3);
    const y = 40 - Math.floor(k * 0.6) + (k % 2) * 2;
    g.set(x, y, k % 3 ? 'r' : '8');
  }

  // ---- the port: black water ----
  g.vgrad(0, W - 1, [
    [SHORE, 'u'],
    [SHORE + 6, '0'],
    [RAIL, '0'],
  ]);
  for (let k = 0; k < 40; k++) {
    const x = Math.floor(r() * W);
    g.hline(x, x + 1 + Math.floor(r() * 3), SHORE + 1 + Math.floor(r() * 4), r() < 0.5 ? 'l' : '7');
  }

  // ---- the terrace: red lacquer railing, wooden deck ----
  g.rect(0, RAIL + 4, W, H - RAIL - 4, 'o');
  for (let y = RAIL + 6; y < H; y += 3) g.hline(0, W - 1, y, 'p');
  g.rect(0, RAIL, W, 2, 'r');
  g.hline(0, W - 1, RAIL, '8');
  for (let x = 1; x < W; x += 7) g.rect(x, RAIL + 2, 2, 4, 'q');
  g.hline(0, W - 1, RAIL + 5, 'q');
  return g;
}

let base: Grid | null = null;
const rows = () => (base ??= buildBase()).rows();

/** The jade dragon, a sinuous line of scales with a head and whiskers. */
function dragonPts(t: number, x0: number, y0: number): { body: Pt[]; head: Pt[] } {
  const body: Pt[] = [];
  for (let i = 0; i < 26; i++) body.push([x0 + i, y0 + Math.round(Math.sin(t * 5 + i * 0.45) * 2)]);
  const hy = y0 + Math.round(Math.sin(t * 5) * 2);
  const head: Pt[] = [
    [x0 - 1, hy],
    [x0 - 2, hy],
    [x0 - 1, hy - 1],
    [x0 - 3, hy - 1],
    [x0 - 3, hy + 1],
  ];
  return { body, head };
}

function draw(ctx: CanvasRenderingContext2D, t: number, s: number, { taps, progress, nap }: SceneState) {
  const b = brushes(ctx, s, t, taps);
  const { dots, sprite, since, glow } = b;
  b.chart(rows(), 'perles');
  const lit = Math.round(Math.min(1, Math.max(0, progress)) * N_LANTERNS);
  // the finale: the last lantern sputters, then (at 1.2 s) every lantern flares and a volley of sky lanterns goes up
  const fin = since('finale');
  const flare = fin >= 1.2 && fin < 4 ? 1 - (fin - 1.2) / 2.8 : 0;
  const cheer = fin > 1.5 && fin < 6;

  // the city glows; the tower's light breathes
  glow(80, SHORE, 80, '#ff8a6a', 0.08);
  glow(TOWER, 20, 14, '#7fe0da', 0.1 + (phase(t, 3.3) < 0.5 ? 0.04 : 0));
  if (phase(t, 1.6) < 0.5) dots([[TOWER, 2]], '8');

  // stars
  const sr = rng(5);
  for (let k = 0; k < 8; k++) {
    const x = Math.floor(sr() * W);
    const y = Math.floor(sr() * 22);
    if (phase(t, 3 + sr() * 5, k) < 0.15) dots([[x, y]], 'w');
  }

  // the gondola on its cable, slowly over the mountains
  const gp = phase(t, 38, 6);
  const gx = Math.round(gp * 70);
  const gy = Math.round(26 + gp * 8);
  sprite(GONDOLA, 'gondola', gx - 2, gy);
  if (since('gondola') < 1) glow(gx, gy + 2, 4, '#ffd27a', 0.5);

  // ---- the distracted jade dragon: now and then, or when the sky is touched ----
  const dg = Math.min(phase(t, 120, 70) * 120, since('dragon'));
  if (dg < 6) {
    const x0 = Math.round(W + 4 - (dg / 6) * (W + 40));
    const { body, head } = dragonPts(t, x0, 18 + Math.round(Math.sin(dg) * 3));
    dots(body, 'J');
    dots(body.map(([x, y]) => [x, y + 1] as Pt), 'F');
    dots(body.filter((_, i) => i % 3 === 0).map(([x, y]) => [x, y - 1] as Pt), 'E');
    dots(head, 'r');
    dots(head.map(([x, y]) => [x, y + 1] as Pt), 'r');
    dots([[x0 - 2, 17 + Math.round(Math.sin(dg) * 3) + Math.round(Math.sin(t * 5) * 2) - 1]], 'y');
  }

  // ---- the city's lights on the black water: a few threads swapped on a stepped clock, like an old palette cycling ----
  const gr = rng(29);
  const GLINT = ['u', 'l', '7', 'l'];
  for (let k = 0; k < 30; k++) {
    const x = Math.floor(gr() * (W - 3));
    const y = SHORE + 2 + Math.floor(gr() * 15);
    const len = 1 + Math.floor(gr() * 3);
    const step = Math.floor(t * (2 + (k % 3)) + k) % GLINT.length;
    dots(run(x + (step % 2), y, len), GLINT[step]!, 0.5);
  }

  // ---- the floating taverns, rocking; touched, their lanterns blink ----
  for (const [k, x0] of [[0, 20], [1, 98]] as const) {
    const x = Math.round(x0 + Math.sin(t * 0.12 + k * 2) * 6);
    const rock = phase(t, 3.6 + k, k) < 0.5 ? 0 : 1;
    sprite(TAVERN, 'tavern', x, SHORE + 7 + rock);
    const blink = since('tavern') < 2 && Math.floor(t * 6) % 2;
    glow(x + 5, SHORE + 9, 6, '#ffcf7a', blink ? 0.6 : 0.25);
    dots([[x + 3, SHORE + 15 + rock], [x + 7, SHORE + 16 + rock]], 'l', 0.35);
  }

  // depth: the night air over the city and the mountains; the terrace and its lanterns stay close and sharp
  b.haze(0, 0, W, SHORE + 12, '#2e3260', 0.4);

  // ---- the lanterns over the terrace: one lit for each word found, its reflection in the water ----
  const string: Pt[] = [];
  for (let x = 0; x < W; x += 2) {
    const u = (x - 80) / 80;
    string.push([x, Math.round(2 + 10 * (1 - u * u))]);
  }
  dots(string, '4');
  for (let k = 0; k < N_LANTERNS; k++) {
    const { x, y } = lantern(k);
    // (the last one, in the finale's wind-up, sputters)
    const on = k < lit || (fin < 1.2 && fin > 0.5 && k === lit && Math.floor(t * 9) % 3 === 0);
    const sway = phase(t, 4 + (k % 3) * 0.7, k) < 0.5 ? 0 : 1;
    sprite(on ? LANTERN_ON : LANTERN_OFF, on ? 'lan-on' : 'lan-off', x - 2 + sway, y + 1);
    if (on) {
      glow(x + 0.5, y + 4, 9 + flare * 14, '#7fe0da', 0.32 + flare * 0.5);
      if (flare > 0.75) dots([[x, y + 3], [x + 1, y + 3], [x, y + 4], [x + 1, y + 4]], 'w', (flare - 0.75) * 4);
      // a trembling streak on the black water
      const ry = SHORE + 8 + (k % 3) * 3;
      dots([[x, ry], [x + 1, ry + 2]], phase(t, 1.3, k) < 0.5 ? 'X' : 'U', 0.55);
    }
  }
  // a sky lantern floats away
  const sky = since('sky');
  if (sky < 9) sprite(SKY_LANTERN, 'sky-lan', 70 + Math.round(Math.sin(sky * 0.8) * 3 + sky * 2), 30 - sky * 4, sky > 7 ? (9 - sky) / 2 : 1);
  if (sky < 9) glow(71 + Math.sin(sky * 0.8) * 3 + sky * 2, 31 - sky * 4, 5, '#ffcf7a', 0.4);

  // the volley: a dozen sky lanterns rise from the terrace, wobbling, each at its own pace
  if (fin > 1.25 && fin < 12) {
    for (let k = 0; k < 12; k++) {
      const u = fin - 1.25 - k * 0.14;
      if (u < 0) continue;
      const x = 8 + ((k * 53) % 144) + Math.round(Math.sin(u * 1.1 + k) * 3);
      const y = RAIL - 6 - u * (8 + (k % 4) * 2.5);
      if (y < -8) continue;
      sprite(SKY_LANTERN, 'sky-lan', x, y);
      glow(x + 1, y + 1, 5, '#ffcf7a', 0.42);
    }
  }
  if (fin < 9) b.fireworks(fin, 1.9, 10, 8, 140, 30, 'XrylG');
  if (flare) glow(80, SHORE + 8, 60, '#7fe0da', 0.25 * flare);

  // ---- the two of them at the railing, their pearl teas ----
  b.vignette(60, 70, 30, 110, 0.4, W, H);
  b.shadow(JOR.x, JOR.floor, 14);
  b.shadow(ASH.x, ASH.floor, 16);
  const ashW = since('ashael') < 2.2 || since('word') < 1.6 || cheer;
  const jorW = since('jorren') < 2.2 || since('word') < 1.6 || cheer;
  drawActor(ctx, 'ash', ashW ? 'wave' : 'idle', ashW ? Math.min(since('ashael'), since('word'), fin) : t, ASH.x, ASH.floor, s);
  drawActor(ctx, 'jor', jorW ? 'wave' : 'idle', jorW ? Math.min(since('jorren'), since('word'), fin) : t + 1.7, JOR.x, JOR.floor, s, true);
  const sip = since('tea') < 2;
  sprite(sip && Math.floor(t * 4) % 2 ? TEA_B : TEA, sip && Math.floor(t * 4) % 2 ? 'tea-b' : 'tea', 75, RAIL - 6);
  sprite(TEA, 'tea', 80, RAIL - 6);
  if (sip) dots([[78, RAIL - 8 - Math.floor(since('tea') * 3)]], '6', 1 - since('tea') / 2);
  const pet = since('diddy');
  drawActor(ctx, 'did', pet < 2 ? 'sneeze' : nap ? 'nap' : 'idle', pet < 2 ? pet + 0.5 : t, DID.x, DID.floor, s);
  if (nap && pet >= 2) b.zzz(DID.x + 3, DID.floor - 17);

  // ---- the cat on the railing: its tail swings; touched, it looks at us ----
  const look = since('cat') < 2.5 || cheer;
  sprite(look ? CAT_ROWS.map((row, i) => (i === 2 ? 'KwKwK' : row)) : CAT_ROWS, look ? 'cat-l' : 'cat', CAT.x, CAT.y - 2);
  const tail = phase(t, 1.8) < 0.5;
  dots(tail ? [[CAT.x + 5, CAT.y + 1], [CAT.x + 6, CAT.y], [CAT.x + 6, CAT.y - 1]] : [[CAT.x + 5, CAT.y + 2], [CAT.x + 6, CAT.y + 2], [CAT.x + 7, CAT.y + 1]], 'K');
}

const HITS: Hit[] = [
  { id: 'dragon', x: 0, y: 12, w: 100, h: 14, label: 'Le ciel' },
  { id: 'gondola', x: 0, y: 24, w: 74, h: 14, label: 'La nacelle' },
  { id: 'tavern', x: 10, y: SHORE + 4, w: 120, h: 12, label: 'Les tavernes flottantes' },
  { id: 'sky', x: 0, y: 0, w: W, h: 12, label: 'Les lanternes' },
  { id: 'tea', x: 73, y: RAIL - 8, w: 13, h: 9, label: 'Les thés aux perles' },
  { id: 'cat', x: CAT.x - 1, y: CAT.y - 3, w: 10, h: 9, label: 'Le chat' },
  { id: 'ashael', x: ASH.x - 9, y: ASH.floor - 26, w: 18, h: 26, label: 'Ashaël' },
  { id: 'jorren', x: JOR.x - 9, y: JOR.floor - 23, w: 18, h: 23, label: 'Jorren' },
  { id: 'diddy', x: DID.x - 9, y: DID.floor - 15, w: 18, h: 15, label: 'Diddy' },
];

export const PERLES: LivingScene = {
  id: 'perles',
  W,
  H,
  focus: { x: 18, y: 0, w: 124, h: 90 },
  hits: HITS,
  diddy: () => ({ x: DID.x, y: DID.floor - 5.5 }),
  label: 'La Ville des Perles, la nuit : une terrasse au-dessus du port, les lanternes turquoise, la tour, les tavernes flottantes. Ashaël et Jorren à la balustrade rouge, avec leurs thés aux perles.',
  draw,
};
