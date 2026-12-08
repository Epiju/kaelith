/**
 * The story, embroidered: small animated scenes on coloured cloth, one per moment of "Les Aventures des
 * Kawaii Wizards". They are shared by the prologue, the chapter cards, the island endings and chapter 11.
 * Everything plays on mount; give the <Scene> a new key to play it again.
 */
import type { ComponentChildren } from 'preact';
import { StitchG, StitchRows } from '../art/Stitched.tsx';
import type { SpriteName } from '../art/sprites.ts';
import { BEPPU } from '../scenes/beppu.ts';
import { BRUME } from '../scenes/brume.ts';
import { CHARDONS } from '../scenes/chardons.ts';
import { GRIMOIRE } from '../scenes/grimoire.ts';
import { LivingView } from '../scenes/LivingView.tsx';
import { PERLES } from '../scenes/perles.ts';
import { TAPIS } from '../scenes/tapis.ts';
import { heroes, SPOTS, TAVERNE } from '../scenes/taverne.ts';
import { brushes } from '../scenes/kit.ts';
import { SPRITES } from '../art/sprites.ts';

/** Scenes drawn as little SVG embroideries; the far lands are living canvas scenes (src/scenes). */
type SvgSceneId =
  | 'vent'
  | 'archipel'
  | 'parchemin'
  | 'levain'
  | 'brume'
  | 'cafe'
  | 'cigales'
  | 'lattes'
  | 'tapis'
  | 'nacelle'
  | 'perles'
  | 'hiver'
  | 'grimoire'
  | 'noel';

/** The six places of the book, alive: Oriandre in the mist, the Six Coals, the port of Pearls, the promontory, the citadel, the hills of the hells. */
const LIVING = { oriandre: BRUME, charbons: TAPIS, port: PERLES, promontoire: GRIMOIRE, chardons: CHARDONS, enfers: BEPPU, taverne: TAVERNE } as const;

/** Back in the tavern for the very last page: the three of them by the fire, and the spell that finally worked. */
function tavernEnd(ctx: CanvasRenderingContext2D, t: number, s: number) {
  heroes(ctx, s, [
    { who: 'ash', x: SPOTS.ash.x, anim: 'idle', t },
    { who: 'jor', x: SPOTS.jor.x, anim: 'cast', t },
    { who: 'did', x: SPOTS.did.x, anim: Math.floor(t / 4) % 3 === 2 ? 'sneeze' : 'idle', t: t % 4 },
  ]);
  const b = brushes(ctx, s, t, []);
  const bob = Math.floor(t * 2) % 2;
  b.sprite(SPRITES.bouquet, 'bouquet', SPOTS.jor.x + 4, SPOTS.jor.floor - 34 - bob);
  b.glow(SPOTS.jor.x + 8, SPOTS.jor.floor - 30, 10, '#ffd27a', 0.35);
}
export type SceneId = SvgSceneId | keyof typeof LIVING;

type Fx = 'appear' | 'vanish' | 'bob' | 'spin' | 'pulse' | 'shiver' | 'sway' | 'twinkle';
type XY = [number, number];

interface Motion {
  x: number;
  y: number;
  /** slide to this point; without it the piece stays put */
  to?: XY;
  /** delay and duration of the slide (and the base delay of every effect), in seconds */
  d?: number;
  t?: number;
  /** when a piece with 'vanish' fades out */
  v?: number;
  fx?: Fx[];
}

function vars({ x, y, to, d = 0, t = 0.9, v }: Motion) {
  const style: Record<string, string> = { '--d': `${d}s`, '--t': `${t}s` };
  if (v !== undefined) style['--v'] = `${v}s`;
  if (to) Object.assign(style, { '--fx': `${x}px`, '--fy': `${y}px`, '--tx': `${to[0]}px`, '--ty': `${to[1]}px` });
  return style;
}

/** A group of pieces that moves and plays effects together. Effects nest, so they compose. */
function M(props: Motion & { children: ComponentChildren }) {
  let inner: ComponentChildren = props.children;
  for (const f of props.fx ?? []) inner = <g class={`fx fx-${f}`}>{inner}</g>;
  return props.to ? (
    <g class="mv" style={vars(props)}>
      {inner}
    </g>
  ) : (
    <g transform={`translate(${props.x},${props.y})`} style={vars(props)}>
      {inner}
    </g>
  );
}

/** One embroidered sprite. */
function A({ n, s, flip, ...m }: Motion & { n: SpriteName; s: number; flip?: boolean }) {
  return (
    <M {...m}>
      <StitchG name={n} s={s} flip={flip} />
    </M>
  );
}

/* ---------- embroidered scenery, generated ---------- */

const band = (w: number, h: number, ch: string) => Array.from({ length: h }, () => ch.repeat(w));

/** A flat-topped island or rock: rim on top, fill below, a row of sand at the waterline. */
function mesa(w: number, h: number, fill: string, rim: string, sand = 'a') {
  return Array.from({ length: h }, (_, y) => {
    const k = Math.min(1, y / 3);
    const width = Math.round(w * (0.8 + 0.2 * k));
    const pad = Math.floor((w - width) / 2);
    const ch = y === h - 1 ? sand : y === 0 ? rim : fill;
    const row = ch.repeat(width).split('');
    if (y > 0 && y < h - 1) (row[0] = rim), (row[width - 1] = rim);
    return '.'.repeat(pad) + row.join('');
  });
}

/** The worn carpet of the Six Charbons: teal border, saffron field, madder lozenges, fringes. */
function carpet(w: number) {
  const inner = (m: string) => 'T' + m.repeat(Math.ceil((w - 2) / m.length)).slice(0, w - 2) + 'T';
  return ['K.'.repeat(Math.ceil(w / 2)).slice(0, w), 'T'.repeat(w), inner('YYYOYY'), inner('YYOrOY'), inner('YYYOYY'), 'T'.repeat(w), 'K.'.repeat(Math.ceil(w / 2)).slice(0, w)];
}

/** A window with its pale square of daylight. */
function windowRows(w: number, h: number) {
  return Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) => (x === 0 || y === 0 || x === w - 1 || y === h - 1 || x === w >> 1 || y === h >> 1 ? 'n' : y < h / 2 && x < w / 2 ? 'w' : 'i')).join(''),
  );
}

/** The inn wall of parchments without addressee. */
const NOTICE_BOARD = [
  'nnnnnnnnnnnnnn',
  'nccccccccccccn',
  'ncWWWccWWWWccn',
  'ncWKWccWKKWccn',
  'ncWWWccWWWWccn',
  'nccccccccccccn',
  'ncWWWWccWWWccn',
  'ncWKKWccWKWccn',
  'ncWWWWccWWWccn',
  'nccccccccccccn',
  'nnnnnnnnnnnnnn',
  '.n..........n.',
  '.n..........n.',
];

/* ---------- small effects ---------- */

function Mist({ y = 70, n = 3, thick = false }: { y?: number; n?: number; thick?: boolean }) {
  return (
    <g class={thick ? 'mist thick' : 'mist'}>
      {Array.from({ length: n }, (_, i) => (
        <rect key={i} x={-260 + ((i * 97) % 140)} y={y + i * 34} width={420 + (i % 2) * 80} height={22 + (i % 3) * 6} rx="14" style={{ animationDelay: `${-i * 2.7}s` }} />
      ))}
    </g>
  );
}

function Snow({ n = 18 }: { n?: number }) {
  return (
    <g>
      {Array.from({ length: n }, (_, i) => (
        <rect key={i} class="flake" x={(i * 73) % 356} y={-8} width="3" height="3" style={{ animationDelay: `${-((i * 1.37) % 6)}s`, animationDuration: `${5 + (i % 4)}s` }} />
      ))}
    </g>
  );
}

function Waves({ y, colour }: { y: number; colour: string }) {
  const crests = Array.from({ length: 12 }, (_, i) => [(i * 67) % 340, y + 10 + ((i * 29) % (240 - y - 18))] as const);
  return (
    <g>
      <rect x="0" y={y} width="360" height={240 - y} fill={colour} />
      {crests.map(([x, cy], i) => (
        <StitchRows key={i} rows={['i.i', '.i.']} s={3.5} x={x} y={cy} class="crest" />
      ))}
    </g>
  );
}

/** Golden motes trailing behind something that moves from a to b. */
function Trail({ from, to, d, t, n = 6 }: { from: XY; to: XY; d: number; t: number; n?: number }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <A key={i} n={i % 2 ? 'mote' : 'spark'} s={2.4} x={from[0]} y={from[1] + ((i * 7) % 18)} to={to} d={d + 0.12 * (i + 1)} t={t} v={d + t + 0.1 * i} fx={['vanish']} />
      ))}
    </>
  );
}

/** Pieces flung out of a point, like the contents of the carpet. */
function Burst({ at, d, items, reach = 130 }: { at: XY; d: number; items: SpriteName[]; reach?: number }) {
  return (
    <>
      {items.map((n, i) => {
        const a = Math.PI * (0.08 + (0.84 * i) / Math.max(items.length - 1, 1));
        const r = reach * (0.7 + ((i * 37) % 30) / 100);
        return <A key={i} n={n} s={n === 'parchment' || n === 'heart' ? 2.6 : 2.4} x={at[0]} y={at[1]} to={[at[0] - Math.cos(a) * r, at[1] - Math.sin(a) * r * 0.8]} d={d + (i % 3) * 0.06} t={1.5} fx={['bob']} />;
      })}
    </>
  );
}

function Glow({ x, y, r, colour = '#FFE38A', d = 0 }: { x: number; y: number; r: number; colour?: string; d?: number }) {
  return <circle class="glow-pulse" cx={x} cy={y} r={r} fill={colour} style={{ animationDelay: `${d}s` }} />;
}

/** Ashaël riding Diddy, as every morning down the slopes of Oriandre. */
function Rider() {
  return (
    <>
      <StitchG name="diddy" s={3} x={0} y={52} />
      <StitchG name="ashael" s={2.6} x={6} y={0} />
    </>
  );
}

/* ---------- the scenes ---------- */

const SCENES: Record<SvgSceneId, () => preact.JSX.Element> = {
  vent: () => (
    <>
      <path class="gust" d="M-30 70 C 70 36, 170 104, 390 54" />
      <path class="gust late" d="M-30 136 C 90 104, 210 168, 390 120" />
      <path class="gust" d="M-30 196 C 100 172, 230 214, 390 184" />
      <Trail from={[372, -20]} to={[166, 100]} d={0.3} t={2.3} n={7} />
      <A n="parchment" s={7} x={380} y={-50} to={[155, 86]} d={0.2} t={2.4} fx={['spin', 'bob']} />
      <A n="diddy" s={3} x={-80} y={182} to={[22, 182]} d={2.6} t={1.1} />
      <A n="crystal" s={3} x={300} y={186} fx={['twinkle']} d={1} />
      <A n="crystal" s={2.4} x={40} y={30} fx={['twinkle']} d={2} />
    </>
  ),

  archipel: () => (
    <>
      <Waves y={168} colour="#9DB4BE" />
      <Mist y={36} n={4} thick />
      <StitchRows rows={mesa(66, 9, 'Y', 'O')} s={5} x={15} y={150} />
      <A n="ashael" s={3} x={34} y={80} />
      <A n="diddy" s={2} x={92} y={124} />
      <A n="jorren" s={3} x={272} y={80} />
      <A n="cracked" s={3.4} x={52} y={50} fx={['pulse']} />
      <A n="cracked" s={3.4} x={290} y={50} fx={['pulse']} d={0.9} />
      <Mist y={176} n={1} />
    </>
  ),

  parchemin: () => (
    <>
      <rect x="0" y="196" width="360" height="44" fill="#E09A12" />
      <StitchRows rows={NOTICE_BOARD} s={5} x={278} y={70} />
      <path class="gust" d="M390 60 C 300 40, 220 110, -30 90" />
      <M x={-140} y={104} to={[92, 104]} t={2.2}>
        <Rider />
      </M>
      <Trail from={[-140, 170]} to={[80, 172]} d={0} t={2.2} />
      <A n="parchment" s={3.4} x={290} y={84} to={[140, 104]} d={1.9} t={1.7} fx={['spin']} />
      <A n="spark" s={3} x={124} y={150} d={3.8} fx={['appear', 'pulse']} />
    </>
  ),

  levain: () => (
    <>
      <rect x="0" y="0" width="360" height="118" fill="#D8AE78" />
      <StitchRows rows={band(72, 1, 'n')} s={5} x={0} y={66} />
      <A n="bread" s={3} x={40} y={50} />
      <A n="bread" s={3} x={150} y={50} />
      <A n="bread" s={3} x={262} y={50} />
      <A n="ashael" s={3} x={22} y={96} />
      <A n="jorren" s={3} x={284} y={96} />
      <A n="flame" s={3.6} x={94} y={138} fx={['shiver']} />
      <A n="flame" s={3} x={122} y={146} fx={['shiver']} d={0.2} />
      <A n="flame" s={4} x={246} y={134} fx={['shiver']} d={0.1} />
      <StitchRows rows={band(64, 2, 'n')} s={5} x={20} y={168} />
      <StitchRows rows={['n', 'n', 'n', 'n', 'n']} s={5} x={40} y={178} />
      <StitchRows rows={['n', 'n', 'n', 'n', 'n']} s={5} x={310} y={178} />
      <A n="bread" s={3} x={150} y={154} />
      <A n="bread" s={2.6} x={196} y={157} />
    </>
  ),

  brume: () => (
    <>
      <A n="parchment" s={3} x={86} y={120} to={[176, 92]} d={0.3} t={1.8} v={1.2} fx={['spin', 'vanish']} />
      <A n="parchment" s={3} x={268} y={128} to={[184, 104]} d={1.3} t={1.8} v={2.3} fx={['spin', 'vanish']} />
      <Mist y={56} n={5} thick />
      <M x={86} y={116} to={[258, 116]} d={3.2} t={2.6}>
        <circle class="halo" cx="11" cy="9" r="20" />
        <StitchG name="parchment" s={3.2} />
      </M>
      <A n="ashael" s={3} x={24} y={104} />
      <A n="jorren" s={3} x={282} y={104} />
      <A n="spark" s={3} x={302} y={150} d={5.9} fx={['appear', 'pulse']} />
    </>
  ),

  cafe: () => (
    <>
      <StitchRows rows={windowRows(16, 14)} s={5} x={236} y={22} />
      <circle class="ring" cx="180" cy="128" r="30" />
      <circle class="ring late" cx="180" cy="128" r="30" />
      <A n="jorren" s={3} x={240} y={100} />
      <A n="ashael" s={3} x={-80} y={100} to={[64, 100]} d={0.2} t={2.1} />
      <polygon points="168,168 236,168 248,178 160,178" fill="#FFF4C4" opacity="0.8" />
      <StitchRows rows={band(28, 2, 'n')} s={5} x={110} y={170} />
      <StitchRows rows={['n', 'n', 'n', 'n']} s={5} x={176} y={180} />
      <A n="latte" s={3} x={128} y={149} />
      <A n="coffee" s={3} x={204} y={149} />
      <A n="heart" s={3} x={170} y={72} d={3.8} fx={['appear', 'bob']} />
    </>
  ),

  cigales: () => (
    <>
      <rect x="0" y="198" width="360" height="42" fill="#5E4E8C" />
      <path class="string" d="M-6 30 Q 180 78 366 30" />
      {[40, 96, 152, 208, 264, 320].map((x, i) => {
        const u = (x - 180) / 186;
        return (
          <M key={x} x={x - 7} y={30 + 48 * (1 - u * u) - 20} fx={['sway']} d={i * 0.2}>
            <circle class="lantern-glow" cx="7.5" cy="11" r="15" />
            <StitchG name="lantern" s={3} />
          </M>
        );
      })}
      <A n="tree" s={6} x={-8} y={132} />
      <A n="cicada" s={2.6} x={22} y={160} fx={['shiver']} />
      <A n="cicada" s={2.4} x={300} y={110} fx={['bob', 'shiver']} d={0.4} />
      <A n="cicada" s={2.2} x={244} y={84} fx={['bob', 'shiver']} d={1.1} />
      <M x={-150} y={0} to={[140, 0]} d={0.2} t={4.2}>
        <StitchG name="ashael" s={3} x={0} y={116} />
        <StitchG name="jorren" s={3} x={40} y={122} />
      </M>
    </>
  ),

  lattes: () => (
    <>
      <rect x="0" y="0" width="360" height="96" fill="#B9822F" />
      {[60, 180, 300].map((x, i) => (
        <M key={x} x={x - 7} y={10} fx={['sway']} d={i * 0.4}>
          <circle class="lantern-glow warm" cx="7.5" cy="11" r="16" />
          <StitchG name="lantern" s={3} />
        </M>
      ))}
      <StitchRows rows={carpet(46)} s={5} x={65} y={196} />
      <g class="swell">
        <path d="M128 197 C 150 197 160 178 180 178 C 200 178 210 197 232 197 Z" fill="#0E7C7B" stroke="#1B1F3B" stroke-width="2" />
      </g>
      <A n="ashael" s={3.2} x={26} y={92} />
      <A n="jorren" s={3.2} x={276} y={92} />
      <StitchRows rows={band(26, 2, 'n')} s={5} x={115} y={160} />
      <StitchRows rows={['n', 'n', 'n']} s={5} x={176} y={170} />
      <Glow x={150} y={146} r={17} />
      <Glow x={209} y={146} r={17} d={0.6} />
      <A n="latte" s={3.2} x={138} y={138} />
      <A n="latte" s={3.2} x={196} y={138} />
      <A n="diddy" s={2.2} x={210} y={176} />
      <Burst at={[250, 178]} d={2.6} items={['spark', 'mote', 'spark', 'mote', 'spark']} reach={46} />
      <A n="parchment" s={2.4} x={70} y={64} to={[270, 40]} d={4.4} t={1.6} v={6} fx={['vanish']} />
      <A n="parchment" s={2.4} x={270} y={70} to={[70, 46]} d={4.5} t={1.6} v={6.1} fx={['vanish']} />
    </>
  ),

  tapis: () => (
    <>
      <StitchRows rows={carpet(54)} s={5} x={45} y={190} />
      <g class="dome">
        <g class="dome-shake">
          <path d="M104 191 C 128 191 146 124 180 124 C 214 124 232 191 256 191 Z" fill="#F2B21B" stroke="#1B1F3B" stroke-width="2.4" />
          <path d="M122 186 C 144 186 156 136 180 136 C 204 136 216 186 238 186" fill="none" stroke="#9E1F1A" stroke-width="3" stroke-dasharray="6 5" />
        </g>
      </g>
      <circle class="ring gold" cx="180" cy="160" r="20" />
      <circle class="ring teal" cx="180" cy="160" r="20" />
      <Burst at={[172, 150]} d={1.9} items={['spark', 'crystal', 'parchment', 'mote', 'heart', 'spark', 'crystal', 'parchment', 'spark', 'mote', 'crystal', 'spark']} />
      <Glow x={45} y={160} r={22} colour="#7FE0DA" d={2.4} />
      <Glow x={317} y={122} r={22} colour="#7FE0DA" d={2.6} />
      <A n="ashael" s={3.4} x={14} y={98} />
      <A n="jorren" s={3.4} x={285} y={98} />
    </>
  ),

  nacelle: () => (
    <>
      {[[30, 30], [120, 18], [214, 44], [262, 14], [330, 60], [70, 80]].map(([x, y], i) => (
        <A key={i} n="mote" s={3} x={x!} y={y!} fx={['twinkle']} d={i * 0.3} />
      ))}
      <A n="moon" s={3} x={306} y={20} />
      <A n="dragon" s={3} x={24} y={36} d={1.2} fx={['appear', 'bob']} />
      <A n="mote" s={3.4} x={78} y={64} to={[96, 190]} d={2.4} t={1.6} v={4} fx={['vanish']} />
      <A n="pagoda" s={3.2} x={292} y={150} />
      <A n="pagoda" s={2.4} x={250} y={166} />
      <Waves y={196} colour="#14254A" />
      <A n="nacelle" s={4} x={-70} y={36} to={[170, 64]} t={5.4} fx={['bob']} />
    </>
  ),

  perles: () => (
    <>
      <A n="pagoda" s={3} x={4} y={104} />
      <A n="pagoda" s={2.6} x={62} y={120} />
      <A n="pagoda" s={2.6} x={258} y={120} />
      <A n="pagoda" s={3} x={312} y={104} />
      <rect x="0" y="180" width="360" height="60" fill="#08101F" />
      {[30, 80, 130, 180, 230, 280, 330].map((x, i) => (
        <rect key={x} class="shimmer" x={x - 3} y={194 + (i % 2) * 14} width="6" height="16" rx="3" style={{ animationDelay: `${0.4 * i}s` }} />
      ))}
      <path class="string" d="M-6 14 Q 180 64 366 14" />
      {[30, 80, 130, 180, 230, 280, 330].map((x, i) => {
        const u = (x - 180) / 186;
        return (
          <M key={x} x={x - 7} y={14 + 46 * (1 - u * u) - 18} fx={['appear', 'sway']} d={0.3 + i * 0.35}>
            <circle class="lantern-glow turquoise" cx="7.5" cy="11" r="15" />
            <StitchG name="lantern" s={3} />
          </M>
        );
      })}
      <A n="ashael" s={3} x={104} y={96} />
      <A n="jorren" s={3} x={202} y={96} />
      <StitchRows rows={band(90, 1, 'r')} s={4} x={0} y={176} />
      <A n="bubbletea" s={2.4} x={160} y={154} />
      <A n="bubbletea" s={2.4} x={184} y={154} />
      <A n="heart" s={3} x={170} y={70} d={3.2} fx={['appear', 'bob']} />
    </>
  ),

  hiver: () => (
    <>
      <Waves y={170} colour="#6F8FA6" />
      <StitchRows rows={band(26, 3, 'n')} s={5} x={0} y={168} />
      <A n="ship" s={4} x={140} y={118} to={[290, 104]} d={0.4} t={5.2} v={4.2} fx={['bob', 'vanish']} />
      <Mist y={100} n={2} />
      <A n="ashael" s={3} x={34} y={86} />
      <A n="diddy" s={2.2} x={84} y={136} />
      <M x={390} y={30} to={[112, 104]} d={4.2} t={2.4}>
        <circle class="halo" cx="11" cy="9" r="20" />
        <StitchG name="parchment" s={3.2} />
      </M>
      <Snow n={20} />
    </>
  ),

  grimoire: () => (
    <>
      <rect x="0" y="0" width="360" height="104" fill="#3F78B5" />
      <rect x="0" y="104" width="360" height="22" fill="#E9A23B" />
      <circle cx="252" cy="128" r="26" fill="#FFE38A" />
      <Waves y={128} colour="#2C6FB7" />
      <StitchRows rows={mesa(30, 10, 'n', 'K', 'c')} s={5} x={-12} y={184} />
      <A n="ashael" s={2.8} x={14} y={118} />
      <A n="jorren" s={2.8} x={70} y={118} />
      <A n="diddy" s={1.8} x={120} y={160} />
      <g class="book-open">
        <path d="M166 120 Q 222 108 278 122 Q 334 108 350 120 L350 222 Q 334 210 278 224 Q 222 210 166 222 Z" fill="#3B2418" />
        <path d="M172 125 Q 224 114 276 127 L276 216 Q 224 205 172 214 Z" fill="#FFFFFF" />
        <path d="M280 127 Q 318 114 344 125 L344 214 Q 318 205 280 216 Z" fill="#FFFFFF" />
        {[0, 1, 2, 3, 4].map((k) => (
          <path key={k} class="ink-line" d={`M184 ${146 + k * 14} q 20 -4 40 0 t 40 0`} style={{ animationDelay: `${0.6 + k * 0.7}s` }} />
        ))}
      </g>
      <A n="quill" s={3} x={180} y={120} to={[248, 184]} d={0.6} t={3.6} />
    </>
  ),

  noel: () => (
    <>
      <A n="moon" s={3} x={24} y={20} />
      <rect x="0" y="210" width="360" height="30" fill="#E9EEF2" />
      <A n="fir" s={6} x={147} y={110} />
      {[[172, 140], [188, 166], [162, 186], [196, 196], [176, 120]].map(([x, y], i) => (
        <A key={i} n="spark" s={2.4} x={x!} y={y!} fx={['twinkle']} d={i * 0.35} />
      ))}
      <A n="heart" s={2.6} x={171} y={92} d={2.2} fx={['appear', 'bob']} />
      <A n="ashael" s={3.2} x={46} y={132} />
      <A n="jorren" s={3.2} x={254} y={132} />
      <A n="quill" s={3} x={300} y={170} d={1} fx={['appear', 'bob']} />
      <A n="diddy" s={2.4} x={112} y={190} />
      <A n="book" s={3} x={214} y={196} />
      <Snow n={22} />
    </>
  ),
};

/** Ground colour of each scene, as the cloth the scene is stitched on. */
const GROUND: Record<SvgSceneId, string> = {
  vent: '#EDE3CC',
  archipel: '#D7DDD6',
  parchemin: '#F2B21B',
  levain: '#E9C79A',
  brume: '#C5CDCB',
  cafe: '#E9C79A',
  cigales: '#9C8CC4',
  lattes: '#D9A441',
  tapis: '#0E7C7B',
  nacelle: '#24407A',
  perles: '#0B1630',
  hiver: '#A8B8C6',
  grimoire: '#F6C25A',
  noel: '#14204A',
};

/** progress only matters to the living scenes: 0 at a chapter's start, 1 at its end. */
export function Scene({ id, label, progress = 1, start = 4 }: { id: SceneId; label?: string; progress?: number; start?: number }) {
  if (id in LIVING) {
    return (
      <div class={`scene scene-living scene-${id}`}>
        <LivingView scene={LIVING[id as keyof typeof LIVING]} progress={progress} start={start} overlay={id === 'taverne' ? tavernEnd : undefined} />
      </div>
    );
  }
  const Body = SCENES[id as SvgSceneId];
  return (
    <svg class={`scene scene-${id}`} viewBox="0 0 360 240" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <defs>
        {/* Aida cloth: the little holes of the fabric show through every ground colour */}
        <pattern id={`aida-${id}`} width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="1.3" height="1.3" fill="rgb(0 0 0 / 0.09)" />
        </pattern>
      </defs>
      <rect width="360" height="240" fill={GROUND[id as SvgSceneId]} />
      <Body />
      <rect width="360" height="240" fill={`url(#aida-${id})`} pointer-events="none" />
    </svg>
  );
}
