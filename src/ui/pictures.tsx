import { StitchG } from '../art/Stitched.tsx';
import type { ThemeId } from '../data.ts';

interface Props {
  solved: number;
  total: number;
}

/** Le Tapis : the bump under the carpet grows with every word; Diddy rides it. */
function Tapis({ solved, total }: Props) {
  const t = total ? solved / total : 0;
  const top = 92 - 8 - t * 44; // bump summit
  const half = 34 + t * 26;
  const cx = 180;
  const bump = `M44 92 L${cx - half - 18} 92 C${cx - half} 92 ${cx - half * 0.6} ${top} ${cx} ${top} C${cx + half * 0.6} ${top} ${cx + half} 92 ${cx + half + 18} 92 L316 92 L316 104 L44 104 Z`;
  const fringe = [48, 53, 58, 302, 307, 312].map((x) => <path key={x} d={`M${x} 104v7`} class="fringe" />);
  const diddyS = 3;
  return (
    <svg viewBox="0 0 360 116" class="pic" role="img" aria-label={`La bosse du tapis a grandi : ${solved} mots sur ${total}`}>
      <path d={bump} class="carpet" />
      <path
        d={`M44 98 L${cx - half - 16} 98 C${cx - half + 2} 98 ${cx - half * 0.6} ${top + 6} ${cx} ${top + 6} C${cx + half * 0.6} ${top + 6} ${cx + half - 2} 98 ${cx + half + 16} 98 L316 98`}
        class="carpet-stripe"
      />
      {fringe}
      <g class="pic-hero" style={{ '--d': '0s' }}>
        <StitchG name="ashael" s={4} x={0} y={14} />
      </g>
      <g class="pic-hero" style={{ '--d': '0.12s' }}>
        <StitchG name="jorren" s={4} x={288} y={14} />
      </g>
      <g class="pic-hero" style={{ '--d': '0.24s' }}>
        <StitchG name="diddy" s={diddyS} x={cx - 30} y={top - 14 * diddyS + 2} class="diddy" />
      </g>
    </svg>
  );
}

/** La Ville des Perles : one lantern per word, lit when the word is found. */
function Perles({ solved, total }: Props) {
  const n = Math.max(total, 1);
  const lanterns = Array.from({ length: n }, (_, i) => {
    const x = 26 + (i * 308) / Math.max(n - 1, 1);
    const u = (x - 180) / 180;
    const y = 14 + 26 * (1 - u * u);
    return { x, y, lit: i < solved };
  });
  return (
    <svg viewBox="0 0 360 116" class="pic" role="img" aria-label={`${solved} lanternes allumées sur ${total}`}>
      <rect x="0" y="0" width="360" height="116" rx="14" class="night" />
      <path d="M0 78 h28 v-14 h16 v8 h22 v-20 h14 v20 h26 v-10 h20 v16 h30 v-24 h16 v24 h24 v-12 h22 v12 h30 v-18 h18 v18 h28 v-8 h20 v8 h28 V116 H0Z" class="city" />
      <rect x="0" y="92" width="360" height="24" class="water" />
      <path d="M-4 12 Q180 66 364 12" class="string" />
      {lanterns.map((l, i) => (
        <g key={i} class={l.lit ? 'lantern lit' : 'lantern'}>
          {l.lit && <circle cx={l.x} cy={l.y + 13} r="19" class="glow" />}
          {l.lit && <rect x={l.x - 2.5} y={98} width="5" height="14" rx="2.5" class="reflect" />}
          <rect x={l.x - 9} y={l.y + 3} width="18" height="21" rx="8" class="body" />
          <rect x={l.x - 5} y={l.y + 1} width="10" height="3.5" rx="1" class="cap" />
          <rect x={l.x - 5} y={l.y + 22} width="10" height="3.5" rx="1" class="cap" />
        </g>
      ))}
      <rect x="0" y="88" width="360" height="5" class="rail" />
      <g class="pic-hero" style={{ '--d': '0s' }}>
        <StitchG name="ashael" s={2.6} x={118} y={26} />
      </g>
      <g class="pic-hero" style={{ '--d': '0.12s' }}>
        <StitchG name="latte" s={3} x={168} y={66} />
      </g>
      <g class="pic-hero" style={{ '--d': '0.24s' }}>
        <StitchG name="jorren" s={2.6} x={196} y={26} />
      </g>
      <g class="pic-hero" style={{ '--d': '0s' }}>
        <StitchG name="diddy" s={1.9} x={290} y={62} />
      </g>
    </svg>
  );
}

/** Le Grimoire sans fin : the open book fills with a line of ink per word. */
function Grimoire({ solved, total }: Props) {
  const n = Math.max(total, 1);
  const perPage = Math.ceil(n / 2);
  const lines = Array.from({ length: n }, (_, i) => {
    const page = i < perPage ? 0 : 1;
    const k = page ? i - perPage : i;
    const x0 = page ? 196 : 72;
    const w = 92 - ((i * 37) % 23);
    return { x0, y: 30 + k * (66 / perPage), w, inked: i < solved };
  });
  return (
    <svg viewBox="0 0 360 116" class="pic" role="img" aria-label={`${solved} pages écrites sur ${total}`}>
      <path d="M40 10 Q110 0 180 12 Q250 0 320 10 L320 106 Q250 96 180 108 Q110 96 40 106 Z" class="cover" />
      <path d="M46 14 Q112 5 178 16 L178 102 Q112 92 46 101 Z" class="leaf" />
      <path d="M182 16 Q248 5 314 14 L314 101 Q248 92 182 102 Z" class="leaf" />
      <path d="M180 14 V106" class="spine" />
      {lines.map((l, i) => (
        <path key={i} d={`M${l.x0} ${l.y} q${l.w / 4} -3 ${l.w / 2} 0 t${l.w / 2} 0`} class={l.inked ? 'ink on' : 'ink'} />
      ))}
      <path d="M290 0 v40 l-6 -6 l-6 6 v-40z" class="ribbon" />
      <g class="pic-hero" style={{ '--d': '0.12s' }}>
        <StitchG name="ashael" s={2.2} x={4} y={40} />
      </g>
      <g class="pic-hero" style={{ '--d': '0.24s' }}>
        <StitchG name="jorren" s={2.2} x={316} y={40} />
      </g>
    </svg>
  );
}

export function ProgressPicture({ theme, ...p }: Props & { theme: ThemeId }) {
  if (theme === 'perles') return <Perles {...p} />;
  if (theme === 'grimoire') return <Grimoire {...p} />;
  return <Tapis {...p} />;
}
