/**
 * The tavern at the end of the world, on Christmas night: where the story is told. The opening film starts and ends
 * here, and it stays behind the menu. A big stone hearth with its fire, snow at the window, a little fir with its
 * gifts, the counter and its barrels. And, for those who listen to a certain magical tavern every week: a badger
 * asleep on a barrel (who is not always a badger), a blue wizard's hat with stars on a hook, and an old microphone,
 * because someone here records everything.
 *
 * The heroes are not part of the scene: the film and the menu bring them in (see heroes()).
 */
import { drawActor, type AnimName, type Who } from '../art/actor.ts';
import type { Accessory } from '../art/dolls/index.ts';
import { Grid, rng } from '../art/grid.ts';
import { brushes, phase, type Hit, type LivingScene, type Pt, type SceneState } from './kit.ts';

export const W = 160;
export const H = 90;

const FLOOR = 76;
const HEARTH = { x: 60, y: 28, w: 40 };
const FIRE = { x: 70, y: 58, w: 20 };
const WIN = { x: 26, y: 14, w: 22, h: 26 };
const DOOR = { x: 4, y: 34, w: 16 };
const FIR = { x: 40, y: 44 };
const COUNTER = { x: 116, y: 56 };
const BADGER = { x: 136, y: 46 };
const HAT = { x: 108, y: 18 };
const MIC = { x: 124, y: 49 };
/** where the three of them stand in front of the fire */
// on the rug: Jorren half a step back by the fire, Ashaël beside him, Diddy in front
export const SPOTS: Record<Who, { x: number; floor: number }> = {
  ash: { x: 62, floor: 87 },
  jor: { x: 81, floor: 85 },
  did: { x: 99, floor: 89 },
};

const BADGER_ROWS = ['..KK..KK..', '.KxKKKKxK.', 'KxxKxxKxxK', 'KKKxxxxKKK', '.ZZZZZZZZZ', 'ZZZZZZZZZZ'];
const BADGER_AWAKE = ['..KK..KK..', '.KxKKKKxK.', 'KxyKxxKyxK', 'KKKxxxxKKK', '.ZZZZZZZZZ', 'ZZZZZZZZZZ'];
/** ...who is sometimes a cat */
const CAT_ROWS = ['..R....R..', '..RR..RR..', '..RyRRyR..', '..RRCCRR..', '.RRRRRRRR.', 'RRRRRRRRRR'];
const WIZ_HAT = ['.....Q..', '....uQ..', '...uQQ..', '...QwQ..', '..uQQQ..', '..QQyQQ.', '.uQQQQQQ', 'uuuuuuuuu'];
const MIC_ROWS = ['.III.', 'IMIMI', 'IMIMI', '.III.', '..K..', '..K..', '.KKK.'];
const MUG = ['xxx.', 'bbbx', 'bbbx', 'bbb.'];

function buildBase(): Grid {
  const g = new Grid(W, H);
  const r = rng(29);

  // ---- the walls: timber frame and warm plaster above, stone below ----
  g.rect(0, 0, W, FLOOR, '=');
  g.vgrad(0, W - 1, [
    [0, '%'],
    [16, '='],
    [FLOOR, '='],
  ]);
  for (let x = 0; x < W; x += 22) g.rect(x, 0, 2, FLOOR, 'p');
  g.rect(0, 6, W, 2, 'p');
  g.rect(0, 46, W, 2, 'p');
  g.rect(0, 48, W, FLOOR - 48, 'Z');
  for (let y = 49; y < FLOOR; y += 3)
    for (let x = (y % 2) * 4; x < W; x += 8) {
      g.hline(x, x + 6, y, 'A');
      g.set(x + 7, y, 'V');
    }
  // ---- the floorboards ----
  g.rect(0, FLOOR, W, H - FLOOR, 'o');
  for (let y = FLOOR + 3; y < H; y += 4) g.hline(0, W - 1, y, 'p');
  for (let y = FLOOR; y < H; y += 4) for (let x = (y * 5) % 19; x < W; x += 19) g.vline(x, y, y + 3, 'p');
  // a rug by the fire
  g.ellipse(80, 85, 30, 4, '8');
  g.ellipse(80, 85, 27, 3, '5');
  g.ellipse(80, 85, 22, 2, '8');

  // ---- the hearth: a big stone chimney, the fire inside, the mantel ----
  const Hh = HEARTH;
  g.rect(Hh.x, Hh.y, Hh.w, FLOOR - Hh.y, 'Z');
  for (let y = Hh.y + 1; y < FLOOR; y += 3) for (let x = Hh.x + (y % 2) * 3; x < Hh.x + Hh.w; x += 6) g.hline(x, x + 4, y, 'A');
  g.rect(Hh.x - 4, 46, Hh.w + 8, 3, 'p');
  g.hline(Hh.x - 4, Hh.x + Hh.w + 3, 46, 'o');
  g.rect(FIRE.x - 2, 52, FIRE.w + 4, FLOOR - 52, 'V');
  g.ellipse(80, 53, 12, 4, 'V');
  g.rect(FIRE.x, 54, FIRE.w, FLOOR - 54, '0');
  // the logs
  g.rect(FIRE.x + 2, 72, 16, 2, 'p');
  g.rect(FIRE.x + 4, 70, 12, 2, 'o');
  // things on the mantel: mugs, a candle, a little clock
  g.stamp(MUG, Hh.x - 1, 42);
  g.stamp(MUG, Hh.x + 5, 42);
  g.rect(Hh.x + 18, 39, 4, 7, 'p');
  g.rect(Hh.x + 19, 40, 2, 2, 'x');
  g.rect(Hh.x + 34, 40, 2, 6, 'x');
  g.set(Hh.x + 34, 39, 'l');
  // a holly garland along the mantel
  for (let x = Hh.x - 3; x < Hh.x + Hh.w + 3; x += 2) g.set(x, 49, x % 6 ? 'd' : '8');

  // ---- the window: snow and the moon ----
  g.rect(WIN.x - 2, WIN.y - 2, WIN.w + 4, WIN.h + 4, 'p');
  g.vgrad(WIN.x, WIN.x + WIN.w - 1, [
    [WIN.y, '1'],
    [WIN.y + WIN.h, '2'],
  ]);
  g.ellipse(WIN.x + 16, WIN.y + 6, 3, 3, 'i');
  g.rect(WIN.x, WIN.y + WIN.h - 5, WIN.w, 5, 'x');
  g.ridge(WIN.x, WIN.x + WIN.w - 1, (x) => WIN.y + WIN.h - 8 + Math.round(2 * Math.sin(x / 3)), WIN.y + WIN.h - 5, 'j');
  g.vline(WIN.x + WIN.w / 2, WIN.y, WIN.y + WIN.h - 1, 'p');
  g.hline(WIN.x, WIN.x + WIN.w - 1, WIN.y + 12, 'p');
  g.hline(WIN.x - 3, WIN.x + WIN.w + 2, WIN.y + WIN.h + 2, 'b');

  // ---- the door they come in by ----
  g.rect(DOOR.x - 1, DOOR.y - 1, DOOR.w + 2, FLOOR - DOOR.y + 1, 'p');
  g.rect(DOOR.x, DOOR.y, DOOR.w, FLOOR - DOOR.y, '1');
  g.ellipse(DOOR.x + DOOR.w / 2, DOOR.y, DOOR.w / 2, 5, 'p');
  g.ellipse(DOOR.x + DOOR.w / 2, DOOR.y + 1, DOOR.w / 2 - 1, 4, '1');
  g.speckle(DOOR.x, DOOR.y - 3, DOOR.w, FLOOR - DOOR.y + 3, '1', 'x', 18, 3);
  // a wreath above it
  g.ellipse(DOOR.x + DOOR.w / 2, DOOR.y - 9, 4, 4, 'd');
  g.ellipse(DOOR.x + DOOR.w / 2, DOOR.y - 9, 2, 2, '=');
  g.set(DOOR.x + DOOR.w / 2, DOOR.y - 5, '8');

  // ---- the little fir in the corner ----
  for (let k = 0; k < 5; k++) {
    const y = FIR.y + k * 5;
    const half = 3 + k * 2;
    g.poly(
      [
        [FIR.x, y - 2],
        [FIR.x + half, y + 5],
        [FIR.x - half, y + 5],
      ],
      k % 2 ? 'd' : 'j',
    );
  }
  g.rect(FIR.x - 1, FIR.y + 29, 3, 3, 'p');
  g.set(FIR.x, FIR.y - 3, 'E');

  // ---- the counter, its barrels, the shelves of bottles ----
  const C = COUNTER;
  g.rect(C.x, C.y, W - C.x, FLOOR - C.y, 'p');
  g.rect(C.x - 1, C.y - 2, W - C.x + 1, 3, 'o');
  for (let x = C.x + 2; x < W; x += 6) g.vline(x, C.y + 2, FLOOR - 1, 'o');
  for (const sy of [20, 30]) {
    g.hline(118, 159, sy, 'p');
    for (let x = 120; x < 158; x += 3 + Math.floor(r() * 2)) {
      const c = ['d', 'b', '8', 'U', 'o', '9'][Math.floor(r() * 6)]!;
      g.rect(x, sy - 5, 2, 5, c);
      g.set(x, sy - 6, c);
    }
  }
  // a barrel for the badger
  g.rect(BADGER.x - 2, BADGER.y + 6, 14, 4, 'o');
  return g;
}

let base: Grid | null = null;
const rows = () => (base ??= buildBase()).rows();

function draw(ctx: CanvasRenderingContext2D, t: number, s: number, { taps }: SceneState) {
  const b = brushes(ctx, s, t, taps);
  const { dots, sprite, since, glow } = b;
  b.chart(rows(), 'taverne');

  // ---- snow outside, falling slowly; the moon ----
  const flakes: Pt[] = [];
  for (let k = 0; k < 14; k++) {
    const x = WIN.x + ((k * 7 + Math.floor(t * 0.7 + k)) % WIN.w);
    const y = WIN.y + Math.floor((t * (1.5 + (k % 3) * 0.5) + k * 5) % (WIN.h - 5));
    if (x !== WIN.x + WIN.w / 2 && y !== WIN.y + 12) flakes.push([x, y]);
  }
  dots(flakes, 'x', 0.9);
  const star = since('window');
  if (star < 1.4) {
    const k = Math.floor(star / 0.1);
    dots([[WIN.x + 3 + k, WIN.y + 2 + Math.floor(k / 2)], [WIN.x + 2 + k, WIN.y + 2 + Math.floor(k / 2)]], k < 9 ? 'w' : 'i', 1 - star / 1.4);
  }

  // ---- the fire: flames climbing a stitch at a time, sparks; touched, it roars ----
  const roar = since('fire') < 2.5 ? 1 - since('fire') / 2.5 : 0;
  const flame: [string, Pt[]][] = [
    ['8', []],
    ['6', []],
    ['7', []],
    ['l', []],
  ];
  for (let i = 0; i < FIRE.w; i++) {
    const x = FIRE.x + i;
    const edge = Math.min(i + 1, FIRE.w - i) / (FIRE.w / 2);
    const h = Math.round((5 + 9 * edge) * (0.75 + 0.25 * Math.sin(t * 7 + i * 1.7) + 0.12 * Math.sin(t * 13 + i)) * (1 + roar * 0.4));
    for (let j = 0; j < h; j++) {
      const y = 71 - j;
      const band = j > h * 0.75 ? 0 : j > h * 0.5 ? 1 : j > h * 0.25 ? 2 : 3;
      flame[band]![1].push([x, y]);
    }
  }
  for (const [c, pts] of flame) dots(pts, c);
  for (let k = 0; k < 4 + roar * 8; k++) {
    const u = phase(t, 1.6 + (k % 3) * 0.4, k * 0.37);
    dots([[FIRE.x + 4 + ((k * 5) % 12) + Math.round(Math.sin(u * 6 + k)), 60 - u * 12]], 'y', 1 - u);
  }
  glow(80, 64, 40, '#ff8a3c', 0.3 + roar * 0.2 + (phase(t, 0.9) < 0.5 ? 0.03 : 0));
  glow(80, 60, 70, '#ff9d5c', 0.1);

  // the candle on the mantel flickers
  if (phase(t, 0.7) < 0.5) dots([[HEARTH.x + 34, HEARTH.y + 10]], 'y');
  glow(HEARTH.x + 34, HEARTH.y + 11, 6, '#ffd27a', 0.25);
  // the mugs clink
  if (since('mugs') < 0.8) dots([[HEARTH.x + 4, 40], [HEARTH.x + 5, 39], [HEARTH.x + 3, 39]], 'w', 1 - since('mugs') / 0.8);

  // ---- the fir: its lights in turn; touched, they dance ----
  const dance = since('fir') < 3;
  const lights: Pt[] = [];
  for (let k = 0; k < 12; k++) {
    const row = k % 5;
    const y = FIR.y + row * 5 + 3;
    const half = 2 + row * 2;
    lights.push([FIR.x - half + ((k * 7) % (half * 2 + 1)), y]);
  }
  lights.forEach((p, k) => {
    const on = dance ? (Math.floor(t * 8) + k) % 3 === 0 : phase(t, 2.4, k * 0.4) < 0.6;
    if (on) dots([p], ['y', '8', 'X', 'l'][k % 4]!);
  });
  if (phase(t, 1.5) < 0.5 || dance) glow(FIR.x, FIR.y - 3, 5, '#ffe38a', 0.5);
  // the gifts under it: touched, a heart floats up
  const gifts: [number, number, string, string][] = [
    [FIR.x - 12, 72, '8', 'E'],
    [FIR.x + 4, 71, 'T', 'E'],
    [FIR.x - 4, 73, 'E', '8'],
  ];
  for (const [gx, gy, c, rib] of gifts) {
    sprite([`${rib}.${rib}..`.slice(0, 5), c.repeat(2) + rib + c.repeat(2), c.repeat(2) + rib + c.repeat(2), c.repeat(2) + rib + c.repeat(2)], `gift-${c}`, gx, gy);
  }
  const love = since('gifts');
  if (love < 1.8) sprite(['P.P', 'PPP', '.P.'], 'heart-small', FIR.x - 4, 68 - love * 10, 1 - love / 1.8);

  // ---- the badger asleep on its barrel; touched, it wakes, and once in a while it is a cat ----
  const poke = since('badger');
  const nudges = taps.filter((x) => x.id === 'badger').length;
  const cat = poke < 2 && nudges % 4 === 0;
  sprite(cat ? CAT_ROWS : poke < 2 ? BADGER_AWAKE : BADGER_ROWS, cat ? 'badger-cat' : poke < 2 ? 'badger-awake' : 'badger', BADGER.x, BADGER.y);
  if (poke >= 2) {
    // a little "z" floats up from time to time
    const z = phase(t, 3.2);
    if (z < 0.7) dots([[BADGER.x + 10 + Math.round(z * 4), BADGER.y - 2 - Math.round(z * 6)]], 'x', 0.8 - z);
  }
  if (cat && poke < 0.4) glow(BADGER.x + 5, BADGER.y + 2, 8, '#d7b9ff', 0.6);

  // ---- the wizard's hat on its hook: it hops when touched, its stars glint ----
  const hop = since('hat') < 1.2 ? ([1, 2, 1, 0, 1, 0][Math.floor(since('hat') / 0.2)] ?? 0) : 0;
  dots([[HAT.x + 4, HAT.y + 9]], 'K');
  sprite(WIZ_HAT, 'wiz-hat', HAT.x, HAT.y - hop);
  if (phase(t, 3.7) < 0.15 || hop) dots([[HAT.x + 5, HAT.y + 2 - hop]], 'y');

  // ---- the microphone: someone is always recording ----
  sprite(MIC_ROWS, 'mic', MIC.x, MIC.y);
  const rec = phase(t, 1.2) < 0.5;
  if (rec) dots([[MIC.x + 5, MIC.y + 6]], '8');
  const talk = since('mic');
  if (talk < 1.6) {
    const k = Math.floor(talk / 0.25);
    for (let i = 0; i < 3; i++) {
      const rr = 2 + i * 2 + (k % 2);
      dots([[MIC.x - rr, MIC.y + 1], [MIC.x - rr, MIC.y + 2], [MIC.x + 4 + rr, MIC.y + 1], [MIC.x + 4 + rr, MIC.y + 2]], 'U', 0.8 - i * 0.2);
    }
  }

  // depth: the room's corners sink into the dark, the light gathers by the fire
  b.vignette(80, 70, 34, 112, 0.42, W, H);

  // a warm lantern hanging from the beam
  dots(Array.from({ length: 6 }, (_, i) => [120 + 10, i] as Pt), 'K');
  sprite(['.KKK.', 'lllll', 'lyyyl', 'lllll', '.KKK.'], 'lamp', 128, 6);
  glow(130, 8, 22, '#ffc070', 0.22);
}

const HITS: Hit[] = [
  { id: 'fire', x: FIRE.x - 2, y: 52, w: FIRE.w + 4, h: 22, label: 'Le feu' },
  { id: 'window', x: WIN.x, y: WIN.y, w: WIN.w, h: WIN.h, label: 'La fenêtre' },
  { id: 'fir', x: FIR.x - 12, y: FIR.y - 4, w: 24, h: 27, label: 'Le sapin' },
  { id: 'gifts', x: FIR.x - 13, y: 70, w: 24, h: 6, label: 'Les cadeaux' },
  { id: 'badger', x: BADGER.x - 1, y: BADGER.y - 2, w: 12, h: 9, label: 'Le blaireau' },
  { id: 'hat', x: HAT.x - 1, y: HAT.y - 2, w: 11, h: 11, label: 'Le chapeau du mage bleu' },
  { id: 'mic', x: MIC.x - 2, y: MIC.y - 1, w: 9, h: 8, label: 'Le micro' },
  { id: 'mugs', x: HEARTH.x - 2, y: 41, w: 12, h: 6, label: 'Les chopes' },
];

export const TAVERNE: LivingScene = {
  id: 'taverne',
  W,
  H,
  focus: { x: 34, y: 14, w: 96, h: 76 },
  hits: HITS,
  label: 'La taverne du bout du monde, un soir de Noël : le feu dans la cheminée, la neige à la fenêtre, un petit sapin et ses cadeaux.',
  draw,
};

/** The heroes in the tavern: where each stands and what each is doing (the film and the menu decide). */
export function heroes(ctx: CanvasRenderingContext2D, s: number, cast: { who: Who; x: number; anim: AnimName; t: number; left?: boolean; accessory?: Accessory }[]) {
  const b = brushes(ctx, s, 0, []);
  // the one furthest back is drawn first, so the nearer ones stand in front
  const order = [...cast].sort((a, z) => SPOTS[a.who].floor - SPOTS[z.who].floor);
  for (const c of order) {
    b.shadow(Math.round(c.x), SPOTS[c.who].floor, c.who === 'did' ? 14 : 16, 0.34);
    drawActor(ctx, c.who, c.anim, c.t, c.x, SPOTS[c.who].floor, s, c.left, c.accessory);
  }
}
