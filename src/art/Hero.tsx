/**
 * The three heroes, alive: they breathe, they blink, and they react when touched.
 * Drawn inside an existing <svg>, feet on the ground like StitchG.
 */
import { SPRITES, footOffset, stitchMarkup, spriteSize } from './sprites.ts';
import { StitchG } from './Stitched.tsx';

export type HeroName = 'ashael' | 'jorren' | 'diddy';

/** Where the eyes are, and the thread of the eyelids that close over them. */
const EYES: Record<HeroName, { row: number; skin: string }> = {
  ashael: { row: 10, skin: 'S' },
  jorren: { row: 11, skin: 'L' },
  diddy: { row: 6, skin: 'R' },
};

const lidCache = new Map<string, string>();
function lids(name: HeroName, s: number) {
  const key = `${name}@${s}`;
  let m = lidCache.get(key);
  if (!m) {
    const { row, skin } = EYES[name];
    const rows = SPRITES[name].map((r, i) => (i === row ? r.replace(/[^K]/g, '.').replace(/K/g, skin) : '.'.repeat(r.length)));
    m = stitchMarkup(rows, s);
    lidCache.set(key, m);
  }
  return m;
}

interface Props {
  name: HeroName;
  s: number;
  x: number;
  y: number;
  /** bump to play the reaction again */
  react?: number;
  /** seconds: so the three do not blink together */
  blinkDelay?: number;
  class?: string;
  onTap?: () => void;
  label?: string;
}

export function Hero({ name, s, x, y, react = 0, blinkDelay = 0, class: cls = '', onTap, label }: Props) {
  const { w, h } = spriteSize(name, s);
  return (
    <g
      class={`hero hero-${name} ${cls}`}
      transform={`translate(${x},${y + footOffset(name, s)})`}
      role={onTap ? 'button' : undefined}
      tabIndex={onTap ? 0 : undefined}
      aria-label={label}
      onClick={onTap}
      onKeyDown={onTap ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onTap()) : undefined}
    >
      {/* a generous invisible hit area, fingers are bigger than stitches */}
      {onTap && <rect x={-s * 2} y={-s * 2} width={w + s * 4} height={h + s * 4} fill="transparent" />}
      <g class="hero-breath">
        <g key={react} class={react ? 'hero-react' : undefined}>
          <StitchG name={name} s={s} grounded={false} />
          <g class="hero-lids" style={{ animationDelay: `${blinkDelay}s` }} dangerouslySetInnerHTML={{ __html: lids(name, s) }} />
        </g>
      </g>
    </g>
  );
}

/** A burst of sparks from a point, replayed whenever its key changes. */
export function Sparkles({
  x,
  y,
  n = 8,
  reach = 34,
  colour = 'gold',
}: {
  x: number;
  y: number;
  n?: number;
  reach?: number;
  colour?: 'gold' | 'teal' | 'saffron';
}) {
  return (
    <g class={`sparkles sp-${colour}`} transform={`translate(${x},${y})`}>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + (i % 2) * 0.3;
        const r = reach * (0.7 + ((i * 37) % 10) / 30);
        return (
          <g key={i} class="spk" style={{ '--dx': `${Math.cos(a) * r}px`, '--dy': `${Math.sin(a) * r}px`, animationDelay: `${(i % 3) * 0.03}s` }}>
            <StitchG name={i % 3 ? 'spark' : 'mote'} s={2.6} x={-4} y={-4} />
          </g>
        );
      })}
    </g>
  );
}

/** A little speech bubble, stitched round the edges. */
export function Bubble({ x, y, text, minX = 4, maxX = 356 }: { x: number; y: number; text: string; minX?: number; maxX?: number }) {
  const w = Math.max(44, text.length * 6.9 + 20);
  // the bubble stays inside the scene; its tail still points at the speaker
  const left = Math.min(Math.max(x - w / 2, minX), maxX - w);
  const tx = Math.min(Math.max(x - left, 12), w - 12);
  return (
    <g transform={`translate(${left},${y - 30})`}>
      <g class="bubble">
        <path d={`M8 0H${w - 8}Q${w} 0 ${w} 8V16Q${w} 24 ${w - 8} 24H${tx + 6}L${tx} 31L${tx - 6} 24H8Q0 24 0 16V8Q0 0 8 0Z`} class="bubble-bg" />
        <path d={`M8 3H${w - 8}Q${w - 3} 3 ${w - 3} 8V16Q${w - 3} 21 ${w - 8} 21H8Q3 21 3 16V8Q3 3 8 3Z`} class="bubble-stitch" />
        <text x={w / 2} y={16.5} text-anchor="middle" class="bubble-text">
          {text}
        </text>
      </g>
    </g>
  );
}
