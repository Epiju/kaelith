import { StitchRows } from '../art/Stitched.tsx';
import { SPRITES } from '../art/sprites.ts';
import type { ThemeId } from '../data.ts';

// Centres in the same stitch coordinates as the island scenes.
export const TRAIL = {
  brume: {
    x: 65, y: 54, label: 'Un fil rouge sur le mur', line: 'Une piste !',
    rows: ['rr....', '..r.r.', '.r.r.r', '..r.r.', '...r..', '....r.'],
  },
  tapis: {
    x: 110, y: 84, label: 'Des rayures sous le tapis', line: 'Fausse alerte. C’est une écharpe.',
    rows: ['WWrrWWrrW.', '.WWrrWWrrW', 'WWrrWWrrW.'],
  },
  perles: {
    x: 117, y: 72, label: 'Un poisson rayé', line: 'Nous ne parlerons plus de cet incident.',
    rows: ['...WWW....', '.WrWrWW..r', 'WKrWrWWrrr', '.WrWrWW..r', '...WWW....'],
  },
  grimoire: {
    x: 48, y: 84, label: 'Un dessin dans la marge', line: 'Portrait-robot.',
    rows: ['..KKK', '..K.K', '.K..K', 'K...K', '.KKK.'],
  },
  chardons: {
    x: 48, y: 77, label: 'Une chaussette écossaise', line: 'Suspect n° 8.',
    rows: ['..WWWW', '..rFrF', '..FrFr', '..rFrF', '..FrFr', '.rFrFr', 'WrFrFW', 'WWWWW.'],
  },
  enfers: {
    x: 43, y: 69, label: 'Une chaussette dans la serviette', line: 'WOUF !!!',
    rows: SPRITES.sock,
  },
};

interface Props {
  island: ThemeId;
  bar: number;
  compact: boolean;
  onFind: (line: string) => void;
}

export function SockTrail({ island, bar, compact, onFind }: Props) {
  const { label, line, rows } = TRAIL[island];
  const w = rows[0]!.length;
  const h = rows.length;
  return (
    <button type="button" aria-label={label} class={compact ? 'sock-trail compact' : 'sock-trail'}
      style={{ '--bar-height': `${bar}px` }}
      onClick={() => onFind(line)}
    >
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: `calc(${w} * var(--trail-stitch, 3px))` }} aria-hidden="true">
        <StitchRows rows={rows} s={1} />
      </svg>
    </button>
  );
}
