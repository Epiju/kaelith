import { useMemo, useState } from 'preact/hooks';
import { stitchMarkup } from '../art/sprites.ts';
import { StitchG } from '../art/Stitched.tsx';
import type { Island } from '../data.ts';
import type { Save } from '../engine/progress.ts';

/** Island shapes are embroidered too: a noisy disc of stitches with a darker rim. */
function islandRows(r: number, seed: number, fill: string, rim: string, sand: string) {
  const rows: string[] = [];
  const size = r * 2 + 1;
  for (let y = 0; y < size; y++) {
    let row = '';
    for (let x = 0; x < size; x++) {
      const dx = x - r;
      const dy = (y - r) * 1.15;
      const a = Math.atan2(dy, dx);
      const edge = r * (0.8 + 0.12 * Math.sin(a * 3 + seed) + 0.08 * Math.sin(a * 5 + seed * 2));
      const d = Math.hypot(dx, dy);
      row += d > edge ? '.' : d > edge - 1.2 ? sand : d > edge - 2.3 ? rim : fill;
    }
    rows.push(row);
  }
  return rows;
}

// labels sit beside their island, on the open-sea side
const SPOTS = [
  { x: 86, y: 92, r: 9, seed: 1, fill: 'Y', rim: 'O', icon: 'carpet' as const, side: 'right' as const },
  { x: 272, y: 232, r: 9, seed: 4, fill: 'r', rim: 'q', icon: 'lantern' as const, side: 'left' as const },
  { x: 90, y: 376, r: 9, seed: 7, fill: 'W', rim: 'n', icon: 'book' as const, side: 'right' as const },
];
const VW = 360;
const VH = 470;
const S = 6;

function waves() {
  const out: string[] = [];
  let s = 11;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) out.push(`${Math.round(rnd() * 330)},${Math.round(rnd() * (VH - 10))}`);
  return out;
}

interface Props {
  islands: Island[];
  save: Save;
  unlocked: (i: number) => boolean;
  allDone: boolean;
  atelier: boolean;
  onOpen: (id: string) => void;
  onFinale: () => void;
  onReset: () => void;
}

export function MapScreen({ islands, save, unlocked, allDone, atelier, onOpen, onFinale, onReset }: Props) {
  const [confirm, setConfirm] = useState(false);
  const art = useMemo(() => {
    const isl = SPOTS.map((p) => {
      const rows = islandRows(p.r, p.seed, p.fill, p.rim, 'a');
      const w = rows[0]!.length * S;
      return `<g transform="translate(${p.x - w / 2},${p.y - w / 2})">${stitchMarkup(rows, S)}</g>`;
    }).join('');
    const sea = waves()
      .map((xy) => `<g transform="translate(${xy})">${stitchMarkup(['s.s', '.s.'], 5)}</g>`)
      .join('');
    return sea + isl;
  }, []);

  const [a, b, c] = SPOTS as [typeof SPOTS[0], typeof SPOTS[0], typeof SPOTS[0]];
  const path = `M${a.x + 40} ${a.y + 40} C ${a.x + 90} ${a.y + 90}, ${b.x - 90} ${b.y - 70}, ${b.x - 44} ${b.y - 46} M${b.x - 40} ${b.y + 46} C ${b.x - 70} ${b.y + 90}, ${c.x + 110} ${c.y - 70}, ${c.x + 44} ${c.y - 44}`;

  return (
    <main class="screen map">
      <header class="map-head">
        <h1>L’Archipel de Kaelith</h1>
        <p>Trois îles, trois grilles. La suivante s’ouvre quand la précédente est terminée.</p>
      </header>
      <div class="map-wrap">
        <svg class="map-art" viewBox={`0 0 ${VW} ${VH}`} aria-hidden="true">
          <g dangerouslySetInnerHTML={{ __html: art }} />
          <path d={path} class="route" />
          {SPOTS.map((p, i) => (
            <StitchG key={i} name={p.icon} s={4} x={p.x - (p.icon === 'carpet' ? 22 : p.icon === 'book' ? 18 : 10)} y={p.y - 14} />
          ))}
          <StitchG name="diddy" s={2.4} x={150} y={292} />
        </svg>
        {islands.map((isl, i) => {
          const spot = SPOTS[i]!;
          const done = !!save.islands[isl.id]?.doneAt;
          const open = unlocked(i);
          const started = save.islands[isl.id]?.entries.some(Boolean);
          const status = done ? 'Terminée' : !open ? 'Encore dans la brume' : started ? 'En cours' : 'À explorer';
          return (
            <button
              type="button"
              key={isl.id}
              class={`island-btn ${done ? 'done' : ''} ${open ? '' : 'locked'}`}
              style={{
                top: `${(spot.y / VH) * 100}%`,
                ...(spot.side === 'right' ? { left: `${((spot.x + 60) / VW) * 100}%` } : { right: `${((VW - spot.x + 60) / VW) * 100}%` }),
              }}
              disabled={!open}
              onClick={() => onOpen(isl.id)}
            >
              <span class="island-name">{isl.name}</span>
              <span class="island-status">{status}</span>
            </button>
          );
        })}
      </div>
      <footer class="map-foot">
        {allDone ? (
          <button type="button" class="btn big" onClick={onFinale}>
            Ouvrir le grimoire
          </button>
        ) : (
          <p class="quiet">Le grimoire s’ouvrira à la fin du voyage.</p>
        )}
        {atelier && <p class="quiet">Mode atelier : toutes les îles sont ouvertes.</p>}
        {confirm ? (
          <p class="reset-row">
            Tout effacer ?{' '}
            <button type="button" class="link" onClick={() => (onReset(), setConfirm(false))}>
              Oui, recommencer
            </button>{' '}
            <button type="button" class="link" onClick={() => setConfirm(false)}>
              Non
            </button>
          </p>
        ) : (
          <button type="button" class="link" onClick={() => setConfirm(true)}>
            Recommencer le voyage
          </button>
        )}
      </footer>
    </main>
  );
}
