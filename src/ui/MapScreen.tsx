import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { stitchMarkup } from '../art/sprites.ts';
import { StitchG } from '../art/Stitched.tsx';
import { sfx } from '../audio/sound.ts';
import type { Island } from '../data.ts';
import type { Save } from '../engine/progress.ts';
import { SoundToggle } from './SoundToggle.tsx';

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

type Pt = [number, number];
interface Seg {
  p0: Pt;
  c1: Pt;
  c2: Pt;
  p3: Pt;
}
const [A0, B0, C0] = SPOTS as [(typeof SPOTS)[0], (typeof SPOTS)[0], (typeof SPOTS)[0]];
// the dashed route between the islands, one curve per crossing
const SEGS: Seg[] = [
  { p0: [A0.x + 40, A0.y + 40], c1: [A0.x + 90, A0.y + 90], c2: [B0.x - 90, B0.y - 70], p3: [B0.x - 44, B0.y - 46] },
  { p0: [B0.x - 40, B0.y + 46], c1: [B0.x - 70, B0.y + 90], c2: [C0.x + 110, C0.y - 70], p3: [C0.x + 44, C0.y - 44] },
];
const segPath = ({ p0, c1, c2, p3 }: Seg) => `M${p0} C ${c1} ${c2} ${p3}`;
function at({ p0, c1, c2, p3 }: Seg, t: number): Pt {
  const u = 1 - t;
  const f = (k: 0 | 1) => u * u * u * p0[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t * t * t * p3[k];
  return [f(0), f(1)];
}
const VOYAGE_S = 2.8;

/** Fog over an island that is still out of reach. */
function IslandMist({ x, y, lifting }: { x: number; y: number; lifting: boolean }) {
  return (
    <g class={lifting ? 'isl-mist lifting' : 'isl-mist'}>
      <rect x={x - 70} y={y - 44} width="120" height="30" rx="15" />
      <rect x={x - 46} y={y - 14} width="128" height="34" rx="17" style={{ animationDelay: '-2s' }} />
      <rect x={x - 76} y={y + 18} width="110" height="28" rx="14" style={{ animationDelay: '-4s' }} />
    </g>
  );
}

/** Diddy rolls on the air from the island just finished to the next, leaving crumbs of sun. */
function Voyage({ seg, flip }: { seg: Seg; flip: boolean }) {
  const motion = useRef<SVGAnimateMotionElement>(null);
  useEffect(() => {
    motion.current?.beginElement();
  }, []);
  return (
    <g>
      {Array.from({ length: 9 }, (_, k) => {
        const t = (k + 1) / 10;
        const [x, y] = at(seg, t);
        return (
          <g key={k} class="voyage-spark" style={{ animationDelay: `${0.2 + t * VOYAGE_S}s` }}>
            <StitchG name={k % 2 ? 'mote' : 'spark'} s={3} x={x - 4} y={y - 4} />
          </g>
        );
      })}
      <g>
        <StitchG name="diddy" s={2.4} x={-24} y={-30} flip={flip} />
        {/* Preact's SVG types lack animateMotion's path attribute */}
        <animateMotion ref={motion} dur={`${VOYAGE_S}s`} begin="indefinite" fill="freeze" {...({ path: segPath(seg) } as object)} />
      </g>
    </g>
  );
}

interface Props {
  islands: Island[];
  save: Save;
  unlocked: (i: number) => boolean;
  allDone: boolean;
  atelier: boolean;
  /** index of the island just finished: Diddy travels to the next one */
  voyage?: number;
  onVoyageDone: () => void;
  onOpen: (id: string) => void;
  onFinale: () => void;
  onLetter: () => void;
  onReset: () => void;
}

export function MapScreen({ islands, save, unlocked, allDone, atelier, voyage, onVoyageDone, onOpen, onFinale, onLetter, onReset }: Props) {
  const [confirm, setConfirm] = useState(false);
  const travelling = voyage !== undefined && voyage + 1 < islands.length ? voyage : undefined;
  const [lift, setLift] = useState(false);
  useEffect(() => {
    if (voyage === undefined) return;
    const raf = requestAnimationFrame(() => setLift(true));
    const t = setTimeout(onVoyageDone, (VOYAGE_S + 2.6) * 1000);
    if (voyage + 1 < islands.length) sfx.voyage(VOYAGE_S);
    const m = setTimeout(sfx.mist, (VOYAGE_S - 0.4) * 1000);
    return () => (cancelAnimationFrame(raf), clearTimeout(t), clearTimeout(m));
  }, [voyage]);

  // Diddy waits by the island in progress
  const doneAt = (i: number) => !!save.islands[islands[i]!.id]?.doneAt;
  const here = Math.max(0, islands.findIndex((_, i) => unlocked(i) && !doneAt(i)));
  const rest = allDone && islands.every((_, i) => doneAt(i)) ? SPOTS.length - 1 : here;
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

  const path = SEGS.map(segPath).join(' ');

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
          {SPOTS.map((p, i) =>
            !unlocked(i) || i === (travelling ?? -9) + 1 ? <IslandMist key={i} x={p.x} y={p.y} lifting={unlocked(i) && lift} /> : null,
          )}
          {travelling !== undefined ? (
            <Voyage seg={SEGS[travelling]!} flip={travelling === 1} />
          ) : (
            <StitchG name="diddy" s={2.4} x={SPOTS[rest]!.x - 34} y={SPOTS[rest]!.y + 44} flip={rest === 1} />
          )}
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
            Lire le chapitre 11
          </button>
        ) : (
          <p class="quiet">Le chapitre 11 s’écrira à la fin du voyage.</p>
        )}
        {atelier && <p class="quiet">Mode atelier : toutes les îles sont ouvertes.</p>}
        <button type="button" class="link" onClick={onLetter}>
          Relire le parchemin de Julien
        </button>
        <SoundToggle inline />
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
