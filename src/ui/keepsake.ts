import { standing, threadsOf, type Who } from '../art/dolls/index.ts';
import { floatingIsland, seeded } from '../art/shapes.ts';
import { SPRITES, THREADS, type SpriteName } from '../art/sprites.ts';
import { drawStitches } from '../art/stitch.ts';
import { BOOK } from '../data.ts';
import { CHRISTMAS } from '../story/text.ts';
import { loadCanvasFonts } from './postcard.ts';

export type Keepsake = 'voyage' | 'letter';
type Context = CanvasRenderingContext2D;
const W = 1440, H = 1800;
const gold = '#e3b04b', cream = '#fbf4e2', ink = '#1b1f3b';

function motif(c: Context, name: SpriteName, x: number, y: number, size: number) {
  const rows = SPRITES[name];
  const width = Math.max(...rows.map(r => r.length));
  drawStitches(c, rows, size, THREADS, x - width * size / 2, y - rows.length * size / 2);
}

function heroes(c: Context, centre: number, floor: number, size: number) {
  const draw = (who: Who, x: number, y: number) => {
    const rows = standing(who);
    drawStitches(c, rows, size, threadsOf(who), x - rows[0]!.length * size / 2, y - rows.length * size);
  };
  draw('ash', centre - 20 * size, floor);
  draw('jor', centre + 20 * size, floor);
  draw('did', centre, floor + 8 * size);
}

function linen(c: Context, night: boolean) {
  const shade = c.createRadialGradient(720, 750, 0, 720, 750, 1150);
  shade.addColorStop(0, night ? '#383762' : '#fffbee');
  shade.addColorStop(1, night ? '#15192e' : '#ead3a9');
  c.fillStyle = shade;
  c.fillRect(0, 0, W, H);
  c.fillStyle = night ? '#f4ecdc0c' : '#783f160a';
  for (let x = 0; x < W; x += 6) c.fillRect(x, 0, 2, H);
  for (let y = 0; y < H; y += 6) c.fillRect(0, y, W, 2);
  c.strokeStyle = night ? gold : '#a76835';
  c.lineWidth = 3;
  c.strokeRect(42, 42, W - 84, H - 84);
  c.setLineDash([12, 10]);
  c.strokeRect(58, 58, W - 116, H - 116);
  c.setLineDash([]);
  for (const x of [50, W - 50]) for (const y of [50, H - 50]) motif(c, 'star', x, y, 9);
}

function voyage(c: Context) {
  const rand = seeded(11);
  for (let i = 0; i < 150; i++) {
    const x = 100 + rand() * 1240, y = 310 + rand() * 850;
    drawStitches(c, i % 9 ? ['y'] : ['.i.', 'iyi', '.i.'], 3 + rand() * 4, THREADS, x, y);
  }
  c.textAlign = 'center';
  c.fillStyle = cream;
  c.font = '400 74px "IM Fell French Canon", serif';
  c.fillText(BOOK.title, 720, 174, 1160);
  c.fillStyle = gold;
  c.font = '600 53px "Pixelify Sans", monospace';
  c.fillText(BOOK.chapter, 720, 252);
  // Follow the chapter order counterclockwise, from the parchment to the hot springs.
  const route = [
    ['parchment', 325, 410], ['carpet', 212, 725], ['lantern', 325, 1040],
    ['book', 1115, 1040], ['thistle', 1228, 725], ['onsen', 1115, 410],
  ] as const;
  c.strokeStyle = gold;
  c.lineWidth = 5;
  c.setLineDash([13, 14]);
  c.beginPath();
  c.moveTo(325, 410);
  c.bezierCurveTo(170, 600, 180, 840, 325, 1040);
  c.bezierCurveTo(490, 1240, 950, 1240, 1115, 1040);
  c.bezierCurveTo(1260, 840, 1270, 600, 1115, 410);
  c.stroke();
  c.setLineDash([]);
  route.forEach(([icon, x, y], index) => {
    drawStitches(c, floatingIsland(23, 5, index + 1), 10, THREADS, x - 115, y + 45);
    motif(c, icon, x, y - 15, 13);
  });
  motif(c, 'star', 720, 405, 26);
  heroes(c, 720, 934, 8.5);
  c.fillStyle = cream;
  c.font = '400 54px Kalam, cursive';
  c.fillText('Pour Alice,', 720, 1284);
  c.fillText('qui a écrit les dix premiers chapitres', 720, 1365);
  c.fillText('et tous ceux que j’ai envie de vivre.', 720, 1440);
  c.font = '700 59px Kalam, cursive';
  c.fillText('Julien', 685, 1552);
  motif(c, 'heart', 806, 1530, 8);
  c.fillStyle = gold;
  c.font = '600 46px "Pixelify Sans", monospace';
  c.fillText('Noël 2026', 720, 1660);
  motif(c, 'sock', 1265, 1595, 21);
}

function letter(c: Context) {
  const { greeting, lines, signature } = CHRISTMAS;
  c.fillStyle = ink;
  c.font = '400 54px Kalam, cursive';
  let y = 204;
  for (const paragraph of [greeting, ...lines]) {
    let line = '';
    for (const word of paragraph.split(' ')) {
      const next = line ? line + ' ' + word : word;
      if (c.measureText(next).width > W - 310) {
        c.fillText(line, 155, y);
        y += 75;
        line = word;
      } else line = next;
    }
    c.fillText(line, 155, y);
    y += 111;
  }
  c.textAlign = 'right';
  c.font = '700 72px Kalam, cursive';
  c.fillStyle = '#0b5d63';
  c.fillText(signature, W - 164, y);
  heroes(c, 720, 1630, 5);
  motif(c, 'bouquet', 1190, 177, 14);
  motif(c, 'sock', 180, 1590, 15);
}

/** Render locally, including on a phone without a network connection. */
export async function keepsakeBlob(kind: Keepsake): Promise<Blob | null> {
  const fonts = ['400 54px Kalam', '700 72px Kalam'];
  if (kind === 'voyage') fonts.push('400 74px "IM Fell French Canon"', '600 53px "Pixelify Sans"');
  await loadCanvasFonts(fonts);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d')!;
  linen(c, kind === 'voyage');
  if (kind === 'voyage') voyage(c);
  else letter(c);
  return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
}
