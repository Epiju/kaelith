import { useEffect, useState } from 'preact/hooks';
import { StitchG } from '../art/Stitched.tsx';
import { sfx } from '../audio/sound.ts';
import type { ThemeId } from '../data.ts';
import { Confetti } from './Confetti.tsx';

/** What the balloons carry: two per island, so the same one never comes twice. */
const GIFTS: Record<ThemeId, [string, string]> = {
  brume: ['Un parchemin sans destinataire. Enfin… tu sais très bien pour qui il est.', 'Bon pour un premier rendez-vous supplémentaire.'],
  tapis: ['Une carte de fidélité. Le soixante et unième latté est offert.', 'Un petit mot plié en quatre. Quelqu’un a écrit « Moi aussi » dessus.'],
  perles: ['Bon pour un thé aux perles. Jorren insiste pour inviter.', 'Une toute petite lanterne qui refuse de s’éteindre.'],
  grimoire: ['Un marque-page pour un livre sans fin. Optimiste.', 'Gérard le canard. Il va très bien, merci.'],
  chardons: ['Un dé à vingt faces. Sur chacune d’elles, un vingt.', 'Un parapluie magique. Il ne fonctionne qu’en intérieur.'],
  enfers: ['Une deuxième tong ! Quelqu’un va être très heureux.', 'Bon pour cinq minutes de plus dans le bain. Renouvelable indéfiniment.'],
};

/**
 * Now and then a balloon with a present drifts across the scene. A tap pops it: a little gift, or a joke.
 * If nobody touches it, it floats away, no harm done.
 */
export function Balloon({ island, onGone }: { island: ThemeId; onGone: () => void }) {
  const [gift, setGift] = useState<string | null>(null);
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    // it crosses in sixteen seconds; once popped, its note stays a moment
    const t = setTimeout(onGone, gift ? 5200 : 16500);
    return () => clearTimeout(t);
  }, [gift]);
  if (gift)
    return (
      <>
        {at && <Confetti x={at.x} y={at.y} n={20} />}
        <p class="balloon-gift" role="status">
          {gift}
        </p>
      </>
    );
  return (
    <button
      type="button"
      class="balloon"
      aria-label="Un ballon avec un cadeau"
      onClick={(e) => {
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const box = (e.currentTarget as HTMLElement).offsetParent?.getBoundingClientRect();
        setAt({ x: r.left + r.width / 2 - (box?.left ?? 0), y: r.top + r.height / 3 - (box?.top ?? 0) });
        sfx.pop(1.3);
        sfx.gold();
        setGift(GIFTS[island][Math.random() < 0.5 ? 0 : 1]);
      }}
    >
      <svg viewBox="0 0 30 48" width="30" height="48" aria-hidden="true">
        <StitchG name="balloon" s={3} />
      </svg>
    </button>
  );
}
