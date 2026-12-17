import { PerfectNote } from './PerfectNote.tsx';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { islandRows } from '../art/shapes.ts';
import { stitchMarkup } from '../art/sprites.ts';
import { StitchG } from '../art/Stitched.tsx';
import { sfx, useMusic } from '../audio/sound.ts';
import { sayAll, stopVoice } from '../audio/voice.ts';
import { islandStars, MAX_STARS, totalStars } from '../game/badges.ts';
import type { Island } from '../data.ts';
import type { Save } from '../engine/progress.ts';
import { ChristmasSnow } from './NightSky.tsx';
import { SoundToggle } from './SoundToggle.tsx';
import { DELIVERY_PAGE, DIDDY_LETTERS, LETTER_PAGE } from '../story/text.ts';
import type { ThemeId } from '../data.ts';
import { GOLD_SHOWN, goldLetters } from '../game/gold.ts';
import { usePageKeys } from './usePageKeys.ts';

/** Diddy's letters, one after each island finished: the newest first. Opening the box marks them read. */
function Mailbox({ ids, onClose }: { ids: ThemeId[]; onClose: () => void }) {
  usePageKeys({ dismiss: onClose });
  // Diddy says the start of his newest letter
  useEffect(() => {
    const newest = ids[ids.length - 1];
    if (newest) void sayAll('diddy', DIDDY_LETTERS[newest].slice(0, 2));
    return () => stopVoice('diddy');
  }, []);
  return (
    <div class="sheet-wrap" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div class="sheet mail-sheet" role="dialog" aria-modal="true" aria-labelledby="mail-title">
        <h2 id="mail-title">Le courrier de Diddy</h2>
        {ids.length === 0 && <p class="quiet">Pas encore de lettre. Diddy écrit après chaque île.</p>}
        {[...ids].reverse().map((id) => (
          <div class="paw-letter" key={id}>
            {DIDDY_LETTERS[id].slice(0, -1).map((l, k) => (
              <p key={k}>{l}</p>
            ))}
            <p class="paw-sign">
              {DIDDY_LETTERS[id][DIDDY_LETTERS[id].length - 1]}
              <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
                <StitchG name="paw" s={2.4} />
              </svg>
            </p>
          </div>
        ))}
        <button type="button" class="btn" onClick={onClose}>
          Fermer
        </button>
      </div>
    </div>
  );
}

type Icon = 'parchment' | 'carpet' | 'lantern' | 'book' | 'thistle' | 'onsen';
/**
 * The gold thread's sampler: six slots, one gold letter for each island finished. A new letter flies in when
 * the map opens after its island; the sixth completes the word, and the sampler shines.
 */
function Sampler({ islands, save, onSeen }: { islands: Island[]; save: Save; onSeen: (key: string) => void }) {
  const done = islands.map((isl) => !!save.islands[isl.id]?.doneAt);
  const letters = goldLetters(done);
  const [fresh] = useState(() => islands.map((isl, i) => done[i]! && !save.seen?.includes(`gold-${isl.id}`)));
  const count = letters.filter(Boolean).length;
  const complete = count === letters.length;
  useEffect(() => {
    if (!fresh.some(Boolean)) return;
    const t = [
      setTimeout(() => sfx.gold(), 1500),
      setTimeout(() => complete && sfx.tada(), 2300),
      setTimeout(() => islands.forEach((isl, i) => fresh[i] && onSeen(`gold-${isl.id}`)), 3000),
    ];
    return () => t.forEach(clearTimeout);
  }, []);
  return (
    <div class={`sampler ${complete ? 'complete' : ''}`} role="img" aria-label={complete ? `Le fil d’or : ${GOLD_SHOWN}` : `Le fil d’or : ${count} lettre${count > 1 ? 's' : ''} sur ${letters.length}`}>
      <span class="sampler-label" aria-hidden="true">
        Le fil d’or
      </span>
      <span class="sampler-slots" aria-hidden="true">
        {letters.map((ch, i) => (
          <span key={i} class={`slot ${ch ? 'on' : ''} ${fresh[i] ? 'new' : ''}`} style={{ '--k': i }}>
            {ch ?? ''}
          </span>
        ))}
      </span>
    </div>
  );
}

// her four islands, then, past the mist, the two far lands; labels sit beside their island, on the open-sea side
const SPOTS: { x: number; y: number; r: number; seed: number; fill: string; rim: string; icon: Icon; side: 'left' | 'right' }[] = [
  { x: 86, y: 80, r: 8, seed: 2, fill: 'e', rim: 'I', icon: 'parchment', side: 'right' },
  { x: 272, y: 200, r: 9, seed: 1, fill: 'Y', rim: 'O', icon: 'carpet', side: 'left' },
  { x: 88, y: 326, r: 9, seed: 4, fill: 'r', rim: 'q', icon: 'lantern', side: 'right' },
  { x: 270, y: 452, r: 9, seed: 7, fill: 'W', rim: 'n', icon: 'book', side: 'left' },
  { x: 90, y: 640, r: 9, seed: 5, fill: 'f', rim: 'F', icon: 'thistle', side: 'right' },
  { x: 268, y: 770, r: 9, seed: 3, fill: 'c', rim: 'k', icon: 'onsen', side: 'left' },
];
/** where the archipelago ends and the far lands begin */
const FAR_Y = 548;
const VW = 360;
const VH = 850;
const S = 6;
const ICON_DX: Record<Icon, number> = { parchment: 14, carpet: 22, lantern: 10, book: 18, thistle: 14, onsen: 18 };

function waves() {
  const out: string[] = [];
  let s = 11;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) out.push(`${Math.round(rnd() * 330)},${Math.round(rnd() * (VH - 10))}`);
  return out;
}

type Pt = [number, number];
interface Seg {
  p0: Pt;
  c1: Pt;
  c2: Pt;
  p3: Pt;
}
// the dashed route between the islands, one curve per crossing, swinging from one side of the sea to the other
const SEGS: Seg[] = SPOTS.slice(1).map((b, i) => {
  const a = SPOTS[i]!;
  const d = Math.sign(b.x - a.x);
  const far = b.y - a.y > 160;
  return {
    p0: [a.x + d * 40, a.y + 42],
    c1: [a.x + d * 90, a.y + (far ? 120 : 90)],
    c2: [b.x - d * 100, b.y - (far ? 110 : 70)],
    p3: [b.x - d * 44, b.y - 46],
  };
});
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
  bookmark: number;
  onFinale: (restart: boolean) => void;
  onLetter: () => void;
  onMenu: () => void;
  /** a letter from Diddy has been read */
  onSeen: (key: string) => void;
}

export function MapScreen({ islands, save, unlocked, allDone, atelier, voyage, onVoyageDone, onOpen, bookmark, onFinale, onLetter, onMenu, onSeen }: Props) {
  const [mail, setMail] = useState(false);
  // Don't give away what's inside the stocking before Diddy delivers it.
  const delivered = save.seen?.includes('mail-enfers') || bookmark >= DELIVERY_PAGE;
  const letters = islands.filter(({ id }) => save.islands[id]?.doneAt && (id !== 'enfers' || delivered)).map(isl => isl.id);
  const unread = letters.filter((id) => !save.seen?.includes(`mail-${id}`)).length;
  useMusic('tavern', { volume: 0.45 });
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
      <ChristmasSnow />
      <nav class="map-top">
        <button type="button" class="chip" onClick={() => (sfx.tap(), onMenu())}>
          <svg width="16" height="16" viewBox="0 0 22 22" aria-hidden="true">
            <path d="M14 4l-7 7 7 7" />
          </svg>
          Menu
        </button>
        <button
          type="button"
          class={`chip mail-chip ${unread ? 'new' : ''}`}
          aria-label={unread ? `Le courrier de Diddy : ${unread} nouvelle${unread > 1 ? 's' : ''} lettre${unread > 1 ? 's' : ''}` : 'Le courrier de Diddy'}
          onClick={() => {
            sfx.tap();
            if (unread) sfx.bark();
            setMail(true);
            letters.forEach((id) => onSeen(`mail-${id}`));
          }}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <StitchG name="mailbox" s={2} />
          </svg>
          {unread > 0 && <span class="mail-count">{unread}</span>}
        </button>
        <span class="chip star-chip" role="img" aria-label={`${totalStars(save)} étoiles sur ${MAX_STARS}`}>
          <svg width="16" height="16" viewBox="0 0 14 14" aria-hidden="true">
            <StitchG name="star" s={2} />
          </svg>
          {totalStars(save)}/{MAX_STARS}
        </span>
      </nav>
      <header class="map-head">
        <h1>L’Archipel de Kaelith</h1>
        <p>Six îles, six grilles. La suivante s’ouvre quand la précédente est terminée.</p>
        <Sampler islands={islands} save={save} onSeen={onSeen} />
      </header>
      <div class="map-wrap">
        <svg class="map-art" viewBox={`0 0 ${VW} ${VH}`} aria-hidden="true">
          <g dangerouslySetInnerHTML={{ __html: art }} />
          <g class="map-cloud" style={{ animationDelay: '-6s' }}>
            <StitchG name="cloud" s={4} x={0} y={30} />
          </g>
          <g class="map-cloud slow" style={{ animationDelay: '-20s' }}>
            <StitchG name="cloud" s={3} x={0} y={300} />
          </g>
          <path d={path} class="route" />
          {SPOTS.map((p, i) => (
            <StitchG key={i} name={p.icon} s={4} x={p.x - ICON_DX[p.icon]} y={p.y - 14} />
          ))}
          <g class="far-line">
            <path d={`M20 ${FAR_Y} H340`} />
            <text x="180" y={FAR_Y - 10} text-anchor="middle">
              Au-delà de la brume
            </text>
          </g>
          {SPOTS.map((p, i) =>
            !unlocked(i) || i === (travelling ?? -9) + 1 ? <IslandMist key={i} x={p.x} y={p.y} lifting={unlocked(i) && lift} /> : null,
          )}
          {travelling !== undefined ? (
            <Voyage seg={SEGS[travelling]!} flip={SPOTS[travelling + 1]!.x < SPOTS[travelling]!.x} />
          ) : (
            <StitchG name="diddy" s={2.4} x={SPOTS[rest]!.x - 34} y={SPOTS[rest]!.y + 44} flip={SPOTS[rest]!.side === 'left'} />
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
                animationDelay: `${0.25 + i * 0.12}s`,
                top: `${(spot.y / VH) * 100}%`,
                ...(spot.side === 'right' ? { left: `${((spot.x + 60) / VW) * 100}%` } : { right: `${((VW - spot.x + 60) / VW) * 100}%` }),
              }}
              disabled={!open}
              onClick={() => onOpen(isl.id)}
            >
              <span class="island-name">{isl.name}</span>
              <span class="island-status">{status}</span>
              {done && (
                <span class="island-stars" role="img" aria-label={`${islandStars(save, isl.id)} étoiles sur 3`}>
                  {[0, 1, 2].map((k) => (
                    <svg key={k} width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                      <StitchG name={k < islandStars(save, isl.id) ? 'star' : 'starOff'} s={2} />
                    </svg>
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <footer class="map-foot">
        {totalStars(save) === MAX_STARS && <PerfectNote />}
        {allDone ? (
          <>
            <button type="button" class="btn big" onClick={() => onFinale(false)}>
              {bookmark === LETTER_PAGE ? 'Relire la lettre de Noël' : bookmark === DELIVERY_PAGE ? 'Retrouver Diddy' :
                bookmark ? `Reprendre à la page ${bookmark + 1}` : 'Lire le chapitre 11'}
            </button>
            {bookmark > 0 && <button type="button" class="link" onClick={() => onFinale(true)}>Relire le chapitre 11 du début</button>}
          </>
        ) : (
          <p class="quiet">Le chapitre 11 s’écrira à la fin du voyage.</p>
        )}
        {atelier && <p class="quiet">Mode atelier : toutes les îles sont ouvertes.</p>}
        <button type="button" class="link" onClick={onLetter}>
          Relire le parchemin de Julien
        </button>
        <SoundToggle inline />
      </footer>
      {mail && <Mailbox ids={letters} onClose={() => setMail(false)} />}
    </main>
  );
}
