import { Sketch } from './Sketch.tsx';
import { SheetDialog } from './SheetDialog.tsx';
import { useMemo, useState } from 'preact/hooks';
import { sfx } from '../audio/sound.ts';

/** the threads of the whole chapter: saffron, teal, shiba russet, cream, lantern red, thistle, gold */
const THREADS = ['#F2B21B', '#0E7C7B', '#C8642A', '#F6E3B8', '#C6483B', '#8E5BA8', '#E3B04B', '#2C6FB7'];

/** A little pseudo-random sequence, so the back is the same tangle every time. */
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/**
 * The back of the embroidery, for the credits: what every cross-stitch really looks like from behind,
 * a cheerful tangle of threads and knots, with a little label pinned in the middle.
 */
interface Props {
  onClose: () => void;
  onDiscover: () => void;
  onBonus: () => void;
}

export function EmbroideryBack({ onClose, onDiscover, onBonus }: Props) {
  const [unfolded, setUnfolded] = useState(false);
  const { strands, knots } = useMemo(() => {
    const r = rng(1225);
    const strands = Array.from({ length: 46 }, (_, k) => {
      const p = () => [Math.round(r() * 320), Math.round(r() * 220)] as const;
      const [a, b, c, d] = [p(), p(), p(), p()];
      return { d: `M${a[0]} ${a[1]} C${b[0]} ${b[1]} ${c[0]} ${c[1]} ${d[0]} ${d[1]}`, c: THREADS[k % THREADS.length]!, w: 1.6 + r() * 2.4 };
    });
    const knots = Array.from({ length: 24 }, (_, k) => ({ x: Math.round(r() * 320), y: Math.round(r() * 220), c: THREADS[(k * 3) % THREADS.length]! }));
    return { strands, knots };
  }, []);
  return (
    <SheetDialog titleId="emb-title" onClose={() => (sfx.page(), onClose())}>
      <div class="emb-back">
        <svg class="emb-threads" viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="320" height="220" fill="#efe4cc" />
          {strands.map((s, k) => (
            <path key={k} d={s.d} stroke={s.c} stroke-width={s.w} fill="none" stroke-linecap="round" opacity="0.9" />
          ))}
          {knots.map((k, i) => (
            <circle key={i} cx={k.x} cy={k.y} r="3.2" fill={k.c} stroke="rgb(0 0 0 / 0.25)" stroke-width="0.8" />
          ))}
        </svg>
        <div class="emb-label">
          {unfolded ? (
            <>
              <h2 id="emb-title" tabIndex={-1}>Le croquis d’Ashaël</h2>
              <Sketch />
              <button type="button" class="btn" onClick={onBonus}>Ouvrir la grille secrète</button>
              <button type="button" class="fold-paper" onClick={() => setUnfolded(false)}>Replier le dessin</button>
            </>
          ) : (
            <>
              <h2 id="emb-title" tabIndex={-1}>L’envers de la broderie</h2>
              <p class="emb-credit">Une histoire d’Alice · brodée par Julien</p>
              <ul>
                <li>D’après « Les Aventures des Kawaii Wizards », chapitres 1 à 10 et l’épilogue.</li>
                <li>Ashaël, Jorren et Diddy jouent leur propre rôle.</li>
                <li>Éternuements : Diddy. Sorts ratés : Jorren. Tout le reste : Ashaël.</li>
                <li>Aucun dragon n’a été blessé pendant la broderie.</li>
                <li>Fils utilisés : safran, sarcelle, roux de shiba, crème, rouge lanterne, chardon, or.</li>
              </ul>
              <p class="emb-note">Derrière, c’est toujours un peu le bazar. C’est comme ça qu’on sait que c’est fait main.</p>
              <button type="button" class="fold-paper" onClick={() => {
                sfx.unfold();
                setUnfolded(true);
                onDiscover();
              }}>Un coin de papier dépasse…</button>
            </>
          )}
          <button type="button" class="btn" onClick={() => (sfx.page(), onClose())}>
            Retourner la broderie
          </button>
        </div>
      </div>
    </SheetDialog>
  );
}
