import { useEffect, useRef, useState } from 'preact/hooks';
import { sfx } from '../audio/sound.ts';
import type { Island, ThemeId } from '../data.ts';
import { CHAPTER_SCENES } from '../scenes/index.ts';
import { LivingView } from '../scenes/LivingView.tsx';
import { Confetti } from './Confetti.tsx';
import { usePageKeys } from './usePageKeys.ts';

/** When the gag lands: the scene's last step of progress is held until then (the die on 19, one lantern dark). */
export const FINALE_BEAT = 1.2;
/** How long the whole thing lasts before the island's ending card, unless it is skipped. */
const LENGTH = 6;

const SHOUT: Record<ThemeId, string> = {
  brume: 'Atchoum !',
  tapis: 'Boing !',
  perles: 'Tout s’allume !',
  grimoire: 'Clac !',
  chardons: 'Vingt naturel !!',
  enfers: 'Plouf !',
};
const LINE: Record<ThemeId, string> = {
  brume: 'Diddy a éternué la dernière brume jusqu’à la mer.',
  tapis: 'La bosse du tapis a envoyé Diddy jusqu’aux étagères.',
  perles: 'Toutes les lanternes du port s’envolent en même temps.',
  grimoire: 'Le grimoire s’est refermé d’un coup, tout content.',
  chardons: 'Les bardes n’en reviennent pas. Diddy non plus.',
  enfers: 'La lune sort de l’eau comme un canard de bain.',
};

/**
 * An island's last letter, Peggle-style: the scene comes forward in its hoop, winds up, and plays its gag
 * on the beat, with a fanfare and fireworks of stitches. Over the top on purpose, and a tap skips it.
 */
export function IslandFinale({ island, total, onEnd }: { island: Island; total: number; onEnd: () => void }) {
  const scene = CHAPTER_SCENES[island.id];
  const [held, setHeld] = useState(true);
  const ended = useRef(false);
  const born = useRef(performance.now());
  const end = () => {
    if (ended.current) return;
    ended.current = true;
    onEnd();
  };
  useEffect(() => {
    sfx.finale(island.id, FINALE_BEAT);
    const ts = [window.setTimeout(() => setHeld(false), FINALE_BEAT * 1000), window.setTimeout(end, LENGTH * 1000)];
    return () => ts.forEach(clearTimeout);
  }, []);
  // (a tap in the first moment is the end of her typing, not a wish to skip)
  const skip = () => performance.now() - born.current > 900 && end();
  usePageKeys({ dismiss: end, next: end });

  return (
    <div class={`finale-stage isl-${island.id}`} role="dialog" aria-modal="true" aria-label={`${island.name} : terminée !`} onClick={skip}>
      <div class={`finale-hoop ${held ? '' : 'landed'}`}>
        {scene && <LivingView scene={scene} fit="cover" progress={held ? (total - 1) / total : 1} cue="finale" cueLength={LENGTH + 1} interactive={false} />}
      </div>
      {/* the words have their room from the start, so the hoop does not jump when they land */}
      <div class="finale-words">
        {!held && (
          <>
            <p class="finale-shout" aria-live="assertive">
              {SHOUT[island.id]}
            </p>
            <p class="finale-line">{LINE[island.id]}</p>
          </>
        )}
      </div>
      {!held && <Confetti x={window.innerWidth / 2} y={window.innerHeight * 0.42} n={44} spread={2.6} />}
      <button type="button" class="finale-skip" onClick={(e) => (e.stopPropagation(), end())}>
        Passer
      </button>
    </div>
  );
}
