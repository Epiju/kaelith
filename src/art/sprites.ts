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
  // Diddy, after Maki the shiba
  t: '#E2716B', // tongue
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
  // props of the story
  c: '#C98B3E', // bread crust
  k: '#3A2216', // black coffee
  i: '#DCEBF0', // pale light: steam, cicada wings, moon, sails' shine
  f: '#3F7A4A', // leaves, fir
  F: '#285634', // leaf shade
  J: '#2F9C7A', // jade dragon
  y: '#FFE38A', // warm glow, sparks
  e: '#CBBFA6', // unlit: a star not earned, a badge still to win
  I: '#B8C3CF', // needle steel
  M: '#6F7C8C', // steel shade
  '@': '#8E5BA8', // thistle purple, and the die of the bards
};

export type SpriteName =
  | 'ashael'
  | 'jorren'
  | 'diddy'
  | 'crystal'
  | 'cracked'
  | 'heart'
  | 'latte'
  | 'coffee'
  | 'carpet'
  | 'lantern'
  | 'book'
  | 'parchment'
  | 'letter'
  | 'quill'
  | 'bread'
  | 'cicada'
  | 'nacelle'
  | 'ship'
  | 'pagoda'
  | 'tree'
  | 'fir'
  | 'moon'
  | 'bubbletea'
  | 'dragon'
  | 'spark'
  | 'mote'
  | 'flame'
  | 'star'
  | 'starOff'
  | 'needle'
  | 'wand'
  | 'paw'
  | 'hat'
  | 'gift'
  | 'giftb'
  | 'snow'
  | 'cloud'
  | 'makihead'
  | 'die'
  | 'thistle'
  | 'onsen'
  | 'turnip'
  | 'umbrella'
  | 'teapot'
  | 'duck'
  | 'haggis'
  | 'flipflop'
  | 'bouquet'
  | 'sock'
  | 'mailbox'
  | 'balloon';

export const SPRITES: Record<SpriteName, string[]> = {
  ashael: [
    '..........OO......',
    '.........YYO......',
    '........YYYY......',
    '.......YYYYY......',
    '......YYyYYYY.....',
    '.....YYYYYYYYY....',
    '...OOOOOOOOOOOO...',
    '.YYYYYYYYYYYYYYYY.',
    '.HHhSSSSSSSSSShHH.',
    'hHHSgggSSSSgggSHHh',
    'HHHgSKSggggSKSgHHH',
    'HhHSgggSSSSgggSHhH',
    'HHESPSSSSSSSSPSEHH',
    'HhESSSSmwwmSSSSEhH',
    '.HH.SSSSmmSSSS.HH.',
    '..h...SSSSSS...h.X',
    '....OYYYYYYYYO..Xn',
    '...YYYYYYYYYYYY..n',
    '..YYyYYYYYYYYyYYSn',
    '.SYYYYYYYyYYYYYY.n',
    '..YYYYYYYYYYYYYY.n',
    '..YYYyYYYYYYyYYY.n',
    '..YYYYYYYYYYYYYY..',
    '..OOOOOOOOOOOOOO..',
    '.....KK....KK.....',
    '.....nn....nn.....',
  ],
  jorren: [
    '............TTD...',
    '..........TTTD....',
    '.........TTTT.....',
    '.......TTTTT......',
    '.......TTyTT......',
    '......TTTTTTT.....',
    '.....TTTTTTTT.....',
    '....EEEEEEEEEE....',
    '.DDDDDDDDDDDDDDDD.',
    '...NLLLLLLLLLLN...',
    '...NLNNLLLLNNLN...',
    '...LLKKLLLLKKLL...',
    '...LPLLLLLLLLPL..X',
    '...LzLLmLLmLLzL.XX',
    '....zLzLmmLzLz...n',
    '......LLLLLL.....n',
    '....TTTTEETTTT...n',
    '...TTTTTTTTTTTT..n',
    '.LTTTTTTyTTTTTTTLn',
    '..TTTTTyyyTTTTTT.n',
    '..TTTTTTyTTTTTTT.n',
    '..DDDDDDDDDDDDDD.n',
    '.....KK....KK.....',
  ],
  diddy: [
    '....R..........R....',
    '....RR........RR....',
    '....RPR......RPR....',
    '....RPRRRRRRRRPR....',
    '...RRRRRRRRRRRRRR...',
    '...RRRCRRRRRRCRRR...',
    '...RRRKRRRRRRKRRR...',
    '...RCCCCCCCCCCCCR...',
    '..RCCCCCCKKCCCCCCR..',
    '...RCCCCKttKCCCCR...',
    '....RBBBBEEBBBBR.RR.',
    '....RRRCCCCCCRRRRCR.',
    '...RRRRCCCCCCRRRRR..',
    '...RRRCCRCCRCCRRR...',
    '..RRRRCC....CCRRRR..',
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
  coffee: [
    '.i..i...',
    '..i..i..',
    'WWWWWW..',
    'WkkkkWW.',
    'WkkkkW.W',
    'WkkkkWW.',
    '.WWWW...',
  ],
  cracked: [
    '..X..',
    '.XKX.',
    'XXwKX',
    '.KXX.',
    '..X..',
  ],
  letter: [
    '.aaaaaaaaaa.',
    'aWWWWWWWWWWa',
    'aWKKKKWWWWWa',
    'aWWWWWWWWWWa',
    'aWKKKKKKKWWa',
    'aWKKKKKKWWWa',
    'aWWWWWWWWWWa',
    'aWKKKKKKKKWa',
    'aWKKKKWWWWWa',
    'aWWWWWWWWWWa',
    'aWWWWWWKKKWa',
    'aWWWWWWWWWWa',
    '.aaaaaaaaaa.',
  ],
  quill: [
    '......WW',
    '.....WWi',
    '....WWi.',
    '...WWi..',
    '..WWi...',
    '..Wi....',
    '.K......',
    'K.......',
  ],
  bread: [
    '..cccccccc..',
    '.ccCccCccCc.',
    'cccCccCccCcc',
    'cccccccccccc',
    '.cccccccccc.',
  ],
  cicada: [
    'K.......K',
    '.K.fff.K.',
    '..fKfKf..',
    'iiifffiii',
    'iiifffiii',
    '.iiFfFii.',
    '...F.F...',
  ],
  nacelle: [
    '...rrrrrr...',
    '..rrYYYYrr..',
    '.rrrrYYrrrr.',
    'rrYrrrrrrYrr',
    'rrYYrrrrYYrr',
    'rrrrrYYrrrrr',
    '.rrrrYYrrrr.',
    '..rrrrrrrr..',
    '...rqqqqr...',
    '....c..c....',
    '....c..c....',
    '...c....c...',
    '..nnnnnnnn..',
    '..naanaana..',
    '...nnnnnn...',
  ],
  ship: [
    '........c.........',
    '.......iW.........',
    '......iWW....c....',
    '.....iWWW....W....',
    '....iWWWW...iWW...',
    '...iWWWWW..iWWW...',
    '..iWWWWWW.iWWWW...',
    '.iWWWWWWW.WWWWW...',
    '........c....c....',
    'nn......c....c..nn',
    '.nnnnnnnnnnnnnnnn.',
    '..nYnnnnnnnnnnYn..',
    '...nnnnnnnnnnnn...',
  ],
  pagoda: [
    '......qq......',
    '....rrrrrr....',
    'q.rrrrrrrrrr.q',
    '.qqqqqqqqqqqq.',
    '...aXaaaaXa...',
    '...aaaaaaaa...',
    '..rrrrrrrrrr..',
    'qrrrrrrrrrrrrq',
    '.qqqqqqqqqqqq.',
    '..aaXaaaaXaa..',
    '..aaaaKKaaaa..',
    '..aaaaKKaaaa..',
    '..aaaaKKaaaa..',
    '.qqqqqqqqqqqq.',
  ],
  tree: [
    '...ffff....',
    '.ffFffffF..',
    'fffffFffff.',
    'fFffffffFff',
    'ffffFffffff',
    '.fffffFfff.',
    '..ffFffff..',
    '....nn.....',
    '....nn.....',
    '....nn.....',
    '...nnnn....',
  ],
  fir: [
    '.....Y.....',
    '....YwY....',
    '.....f.....',
    '....fFf....',
    '...ffFEf...',
    '..fffFfff..',
    '....fFf....',
    '...fXFfP...',
    '..ffffFff..',
    '.ffPfFffXf.',
    '....fFf....',
    '..ffEfFfff.',
    '.fXfffFfPf.',
    'ffffffFffff',
    '.....n.....',
    '....nnn....',
  ],
  moon: [
    '..iii.',
    '.ii...',
    'ii....',
    'ii....',
    'ii....',
    '.ii...',
    '..iii.',
  ],
  bubbletea: [
    '....r.',
    '...r..',
    'iiirii',
    'iaarai',
    '.aara.',
    '.aaaa.',
    '.aKaK.',
    '.KaKa.',
    '..KK..',
  ],
  dragon: [
    '...........G.G..',
    '...........JJJ..',
    '..........JJwJJG',
    '..JJ.....JJJJJ.G',
    '.JGGJ...JJJGJ...',
    'JG..GJJJJGGJ....',
    'J....JGGJJ......',
    '......JJ.JJ.....',
  ],
  spark: [
    '.y.',
    'ywy',
    '.y.',
  ],
  mote: ['y'],
  // their companions in the story are bright, restless fires
  flame: [
    '..y..',
    '.yOy.',
    '.yOOy',
    'yOrOy',
    'yOrOy',
    '.OrO.',
    '..O..',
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
  star: [
    '...E...',
    '..EyE..',
    'EEEyEEE',
    '.EyyyE.',
    '..EEE..',
    '.EE.EE.',
    '.E...E.',
  ],
  starOff: [
    '...e...',
    '..eee..',
    'eeeeeee',
    '.eeeee.',
    '..eee..',
    '.ee.ee.',
    '.e...e.',
  ],
  needle: [
    '......II.',
    '.....I.I.',
    '.....II..',
    '....II...',
    '...IM....',
    '..IM.....',
    '.IM......',
    'IM.......',
    'I........',
  ],
  wand: [
    '.....y..',
    '....yXy.',
    '.....y..',
    '....n...',
    '...n....',
    '..n.....',
    '.n......',
    'n.......',
  ],
  paw: [
    '..RR.RR..',
    '..RR.RR..',
    'RR.....RR',
    'RR.RRR.RR',
    '..RRRRR..',
    '.RRRRRRR.',
    '.RRRRRRR.',
    '..RR.RR..',
  ],
  hat: [
    '.....DT..',
    '....TT...',
    '...TTT...',
    '...TyTT..',
    '..TTTTT..',
    '..TTTTTT.',
    '.EEEEEEE.',
    'DDDDDDDDD',
  ],
  gift: [
    '..E...E..',
    '...E.E...',
    'rrrrErrrr',
    'rrrrErrrr',
    'EEEEEEEEE',
    'rrrrErrrr',
    'rrrrErrrr',
    'rrrrErrrr',
  ],
  giftb: [
    '.Y...Y.',
    '..Y.Y..',
    'TTTYTTT',
    'YYYYYYY',
    'TTTYTTT',
    'TTTYTTT',
    'TTTYTTT',
  ],
  snow: [
    '..w..',
    'w.w.w',
    '.www.',
    'w.w.w',
    '..w..',
  ],
  cloud: [
    '....iiii......',
    '..iiwwwwii....',
    '.iwwwwwwwwii..',
    'iwwwwwwwwwwwi.',
    '.iiiiiiiiiii..',
  ],
  // a die of twenty faces, the bards' kind
  die: [
    '...KKKK...',
    '.KK@ww@KK.',
    'K@@w@@w@@K',
    'K@w@@@@w@K',
    'Kw@@@@@@wK',
    'KwwwwwwwwK',
    '.KK@@@@KK.',
    '...KKKK...',
  ],
  thistle: [
    '.@.@.@.',
    '@@@@@@@',
    '.@@@@@.',
    '.fFfFf.',
    '..fFf..',
    'f..f..f',
    '.f.f.f.',
    '...f...',
  ],
  // a hot-spring bath, steaming
  onsen: [
    '.i..i..i.',
    '..i..i..i',
    '.i..i..i.',
    'IIIIIIIII',
    'IsssssssI',
    'IsXsssXsI',
    'IIIIIIIII',
  ],
  // what Jorren's party spell conjures instead of what he meant, one island after the other
  turnip: [
    '...f.f...',
    '....fF...',
    '...fFf...',
    '..@@@@@..',
    '.@@@@@@@.',
    '.@@WW@@@.',
    '..WWWWW..',
    '...WWW...',
    '....W....',
  ],
  umbrella: [
    '....K....',
    '..rrrrr..',
    '.rrqrrqr.',
    'rrrrrrrrr',
    'q.q.K.q.q',
    '....K....',
    '....K....',
    '..K.K....',
    '...K.....',
  ],
  teapot: [
    '....K....',
    '...XXX...',
    '.XXXXXXX.',
    'XXXwXXXXX',
    'XXXXXXXXXX',
    '.XXXXXXXX.',
    '..XXXXXX..',
  ],
  duck: [
    '...YYY...',
    '..YYKYO..',
    '..YYYYOO.',
    'Y..YYY...',
    'YYYYYYYY.',
    'YYYYYYYY.',
    '.YYYYYY..',
  ],
  haggis: [
    '...k.k...',
    '..ccccc..',
    '.ccckccc.',
    'cckcccckc',
    'ccccckccc',
    '.ccccccc.',
    '..ccccc..',
  ],
  flipflop: [
    '..BBBB...',
    '.BBrrBB..',
    '.BrBBrB..',
    '.BBBBBB..',
    '.BBBBBB..',
    '..BBBB...',
  ],
  bouquet: [
    '.Y.r.P.Y.',
    'YyYrrPPYy',
    '.Y.r.P.Y.',
    '..f.f.f..',
    '...fff...',
    '...rrr...',
    '...fff...',
    '....f....',
  ],
  // Diddy's favourite striped sock, lost and found again
  sock: [
    '..WWW',
    '..rrr',
    '..WWW',
    '..rrr',
    '.WWWW',
    'WWWWW',
    'WWWW.',
  ],
  balloon: [
    '...8888...',
    '..888888..',
    '.8w88888r.',
    '.8w88888r.',
    '.8888888r.',
    '.888888rr.',
    '..8888rr..',
    '...88rr...',
    '....rr....',
    '....K.....',
    '.....K....',
    '....K.....',
    '..BBYBB...',
    '..YYYYY...',
    '..BBYBB...',
    '..BBYBB...',
  ],
  mailbox: [
    '..rrrrr..',
    '.rrrrrrr.',
    '.rWWWWWr.',
    '.rrrrrrr.',
    '.rrrrrrrE',
    '.rrrrrrrE',
    '....p....',
    '....p....',
    '...ppp...',
  ],
  makihead: [
    '....R..........R....',
    '....RR........RR....',
    '....RPR......RPR....',
    '....RPRRRRRRRRPR....',
    '...RRRRRRRRRRRRRR...',
    '...RRRCRRRRRRCRRR...',
    '...RRRKRRRRRRKRRR...',
    '...RCCCCCCCCCCCCR...',
    '..RCCCCCCKKCCCCCCR..',
    '...RCCCCKttKCCCCR...',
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

/**
 * Characters that stand on the ground keep their feet where a sprite this many rows tall would have them,
 * whatever their own height: Alice (1 m 76) is drawn taller than Julien (1 m 60), and both still stand on the same floor.
 */
const FOOT: Partial<Record<SpriteName, number>> = { ashael: 24, jorren: 24 };

export function footOffset(name: SpriteName, s: number) {
  const f = FOOT[name];
  return f ? (f - SPRITES[name].length) * s : 0;
}

export function spriteSize(name: SpriteName, s: number) {
  const rows = SPRITES[name];
  return { w: Math.max(...rows.map((r) => r.length)) * s, h: rows.length * s };
}
