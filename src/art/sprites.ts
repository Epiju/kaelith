/**
 * The Kawaii Wizards, embroidered by hand, stitch by stitch.
 * One character per string row; '.' is bare linen. Colours are thread colours.
 */

export const THREADS: Record<string, string> = {
  // Ashaël
  H: '#2B1A12', // curls, deep brown
  h: '#7A4A2A', // caramel light in the curls
  S: '#B9794C', // honey-brown skin
  g: '#5C3A1E', // round glasses, thin bronze frames
  E: '#E3B04B', // gold hoops
  Y: '#F2B21B', // saffron mantle
  O: '#D9800F', // saffron folds
  X: '#7FE0DA', // crystal light
  m: '#8C3B3B', // smile
  // Jorren
  T: '#0E7C7B', // teal wool and hoodie
  D: '#0A5453', // teal shade, ribbing
  L: '#F1C6A4', // light skin
  N: '#3A2618', // short dark hair, eyebrows
  z: '#D6AD90', // stubble
  W: '#F4EFE6', // drawstrings
  // Diddy
  R: '#C8642A', // russet fur
  C: '#F6E3B8', // cream belly and snout
  G: '#E9A91C', // gold feathers
  B: '#2C6FB7', // blue feathers
  // shared
  K: '#1B1F3B', // night ink
  P: '#E98A86', // blush
  w: '#FFFFFF', // spark of light
  // places
  r: '#9E1F1A', // lacquer red
  q: '#6E1411', // lacquer shade
  n: '#3B2418', // grimoire leather
  s: '#2C6FB7', // sea
  a: '#E7C98A', // sand
};

export type SpriteName = 'ashael' | 'jorren' | 'diddy' | 'crystal' | 'heart' | 'latte' | 'carpet' | 'lantern' | 'book' | 'parchment';

export const SPRITES: Record<SpriteName, string[]> = {
  ashael: [
    '......hHHHh.......',
    '.....HhHHhHH......',
    '.....HHHhHHh......',
    '......HhHHH.......',
    '...hHHHHHHHHHHh...',
    '..HHhHHHHhHHHHHh..',
    '.hHHHHHHHHHHhHHHh.',
    '.HHHSSSSSSSSSSHHH.',
    'hHHSSSSSSSSSSSSHHh',
    'HHhSSggSSSSggSSHhH',
    'HHSSgKKggggKKgSSHH',
    'hHSSSggSSSSggSSSHh',
    'HHESPSSSSSSSSPSEHH',
    'HhESSSSSmmSSSSSEhH',
    '.HH.SSSSSSSSSS.HH.',
    '..h...SSSSSS...h..',
    '....YYYYYYYYYY....',
    '...YYYYYXXYYYYY...',
    '..YYYYYOYYOYYYYY..',
    '..SYYYYOYYOYYYYS..',
    '...YYYYOYYOYYYY...',
    '...YYYYOYYOYYYY...',
    '....YYYYYYYYYY....',
    '.....KK....KK.....',
  ],
  jorren: [
    '............TT....',
    '..........TTTTD...',
    '........TTTTTD....',
    '.......TTTTTT.....',
    '.....TTTTTTTTT....',
    '....TTTTTTTTTTT...',
    '...TTTTTTXTTTTTT..',
    '..DDDDDDDDDDDDDDD.',
    '..DTDTDTDTDTDTDTD.',
    '...NLLLLLLLLLLN...',
    '...NLNNLLLLNNLN...',
    '...LLKKLLLLKKLL...',
    '...LPLLLLLLLLPL...',
    '...LzLLLmmLLLzL...',
    '....zLzLzLzLzL....',
    '......LLLLLL......',
    '...TTTTWTTWTTTT...',
    '..TTTTTWTTWTTTTT..',
    '..TTTTTTTTTTTTTT..',
    '..LTTTDDDDDDTTTL..',
    '...TTTDTTTTDTTT...',
    '...TTTDDDDDDTTT...',
    '....TTTTTTTTTT....',
    '.....KK....KK.....',
  ],
  diddy: [
    '..............R...R.',
    '.............RPR.RPR',
    '.BB..........RRRRRRR',
    'BGGB........RRRRwKRR',
    'BGBGB.......RRRRKKRC',
    'BGGBGB......RPRRRCCK',
    '.BGBGGB......RRRCCC.',
    '..BGGBGB..BBRRRCCC..',
    '...BGGGGRBGGBRRCC...',
    '....GGRRRRBGBRRRC...',
    '.....RRRRRRRRRRRC...',
    '......RRRRRRRRRCC...',
    '.......R.R....R.R...',
    '.......K.K....K.K...',
  ],
  crystal: [
    '..X..',
    '.XwX.',
    'XXwXX',
    '.XXX.',
    '..X..',
  ],
  heart: [
    '.PP.PP.',
    'PPPPPPP',
    'PPPPPPP',
    '.PPPPP.',
    '..PPP..',
    '...P...',
  ],
  carpet: [
    'K.K.K.K.K.K',
    'TTTTTTTTTTT',
    'TYYOYYYOYYT',
    'TYOrOYOrOYT',
    'TYYOYYYOYYT',
    'TTTTTTTTTTT',
    'K.K.K.K.K.K',
  ],
  lantern: [
    '..K..',
    '.rrr.',
    'XXXXX',
    'XXwXX',
    'XXXXX',
    '.rrr.',
    '..K..',
  ],
  book: [
    'nnnn.nnnn',
    'nWWWnWWWn',
    'nWKWnWTWn',
    'nWWWnWWWn',
    'nWKWnWTWn',
    'nWWWnWWWn',
    'nnnnnnnnn',
  ],
  parchment: [
    '.aaaaaa',
    'aWWWWWa',
    'aWKKKWa',
    'aWWWWWa',
    'aWKKWWa',
    'aaaaaa.',
  ],
  latte: [
    '.w.w..',
    '..w.w.',
    'CCCCCC',
    'CGGGGCK',
    'CGGGGC.K',
    'CGGGGCK',
    '.CCCC..',
  ],
};

/** Cross-stitch: every stitch is an X in its thread colour. Returns SVG markup at scale s. */
export function stitchMarkup(rows: string[], s: number, threads = THREADS): string {
  const sw = (s * 0.42).toFixed(2);
  const inset = s * 0.18;
  const byColour = new Map<string, string[]>();
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch === '.' || ch === ' ') return;
      const px = x * s;
      const py = y * s;
      const a = (n: number) => n.toFixed(1);
      const d = `M${a(px + inset)} ${a(py + inset)}L${a(px + s - inset)} ${a(py + s - inset)}M${a(px + s - inset)} ${a(py + inset)}L${a(px + inset)} ${a(py + s - inset)}`;
      const list = byColour.get(ch) ?? [];
      list.push(d);
      byColour.set(ch, list);
    });
  });
  let out = '';
  for (const [ch, ds] of byColour) {
    const colour = threads[ch] ?? '#ff00ff';
    out += `<path d="${ds.join('')}" stroke="${colour}" stroke-width="${sw}" stroke-linecap="round" fill="none"/>`;
  }
  return out;
}

export function spriteSize(name: SpriteName, s: number) {
  const rows = SPRITES[name];
  return { w: Math.max(...rows.map((r) => r.length)) * s, h: rows.length * s };
}
