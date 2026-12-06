/**
 * The title, embroidered: KAWAII in saffron (Ashaël's colour) over WIZARDS in teal (Jorren's), in a little
 * pixel font where every pixel is four cross-stitches. When `sew` is set, the stitches go in one by one,
 * left to right, as if a needle were working across the cloth.
 */

const GLYPHS: Record<string, string[]> = {
  K: ['1...1', '1..1.', '1.1..', '11...', '1.1..', '1..1.', '1...1'],
  A: ['.111.', '1...1', '1...1', '11111', '1...1', '1...1', '1...1'],
  W: ['1...1', '1...1', '1...1', '1.1.1', '1.1.1', '11.11', '1...1'],
  I: ['111', '.1.', '.1.', '.1.', '.1.', '.1.', '111'],
  Z: ['11111', '....1', '...1.', '..1..', '.1...', '1....', '11111'],
  R: ['1111.', '1...1', '1...1', '1111.', '1.1..', '1..1.', '1...1'],
  D: ['1111.', '1...1', '1...1', '1...1', '1...1', '1...1', '1111.'],
  S: ['.1111', '1....', '1....', '.111.', '....1', '....1', '1111.'],
};

const PALETTES = {
  saffron: ['#FFD45C', '#F2B21B', '#D9800F'],
  teal: ['#3DB5B0', '#0E7C7B', '#0A5453'],
};
const SHADOW = '#0B1230';

interface Pixel {
  x: number; // in font pixels
  y: number;
  glyph: number;
  colour: string;
}

const LINES: { text: string; palette: keyof typeof PALETTES }[] = [
  { text: 'KAWAII', palette: 'saffron' },
  { text: 'WIZARDS', palette: 'teal' },
];

function layout() {
  const widths = LINES.map((l) => [...l.text].reduce((w, ch, i) => w + GLYPHS[ch]![0]!.length + (i ? 1 : 0), 0));
  const W = Math.max(...widths);
  const pixels: Pixel[] = [];
  let glyph = 0;
  LINES.forEach((line, li) => {
    let x = Math.floor((W - widths[li]!) / 2);
    const y0 = li * 9;
    for (const ch of line.text) {
      const rows = GLYPHS[ch]!;
      rows.forEach((row, gy) =>
        [...row].forEach((c, gx) => {
          if (c !== '1') return;
          const shade = gy === 0 ? 0 : gy === rows.length - 1 ? 2 : 1;
          pixels.push({ x: x + gx, y: y0 + gy, glyph, colour: PALETTES[line.palette][shade]! });
        }),
      );
      x += rows[0]!.length + 1;
      glyph++;
    }
  });
  return { W, H: 16, pixels, glyphs: glyph };
}

const LAYOUT = layout();
const S = 4; // one stitch, in viewBox units; a font pixel is 2 x 2 stitches

/** The path of a 2 x 2 block of cross-stitches at font pixel (x, y). */
function block(x: number, y: number, dx = 0) {
  let d = '';
  const inset = S * 0.18;
  for (let sy = 0; sy < 2; sy++)
    for (let sx = 0; sx < 2; sx++) {
      const px = (x * 2 + sx) * S + dx;
      const py = (y * 2 + sy) * S + dx;
      d += `M${px + inset} ${py + inset}L${px + S - inset} ${py + S - inset}M${px + S - inset} ${py + inset}L${px + inset} ${py + S - inset}`;
    }
  return d;
}

export function StitchedLogo({ sew = false, start = 0, dur = 4, class: cls = '' }: { sew?: boolean; start?: number; dur?: number; class?: string }) {
  const { W, H, pixels, glyphs } = LAYOUT;
  const vw = W * 2 * S + S;
  const vh = H * 2 * S + S;
  // sewing order: the first line, then the second, column by column
  const line = (p: Pixel) => (p.y < 9 ? 0 : 1);
  const order = [...pixels].sort((a, b) => line(a) - line(b) || a.x - b.x || a.y - b.y);
  const delay = new Map(order.map((p, i) => [p, start + (i / order.length) * dur]));
  const byGlyph = Array.from({ length: glyphs }, (_, g) => pixels.filter((p) => p.glyph === g));
  const sw = (S * 0.42).toFixed(2);
  return (
    <svg class={`logo ${sew ? 'sew' : ''} ${cls}`} viewBox={`0 0 ${vw} ${vh}`} role="img" aria-label="Kawaii Wizards">
      {byGlyph.map((ps, g) => (
        <g key={g} class="lg" style={{ '--i': g }}>
          {ps.map((p, k) => (
            <path key={`s${k}`} class="lp" d={block(p.x, p.y, S)} stroke={SHADOW} stroke-width={sw} stroke-linecap="round" style={{ '--d': `${delay.get(p)!.toFixed(2)}s` }} />
          ))}
          {ps.map((p, k) => (
            <path key={`f${k}`} class="lp" d={block(p.x, p.y)} stroke={p.colour} stroke-width={sw} stroke-linecap="round" style={{ '--d': `${delay.get(p)!.toFixed(2)}s` }} />
          ))}
        </g>
      ))}
    </svg>
  );
}

/** How many stitches the logo has, for sound timing. */
export const LOGO_PIXELS = LAYOUT.pixels.length;
