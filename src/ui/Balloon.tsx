import { useEffect, useState } from 'preact/hooks';
import { StitchG } from '../art/Stitched.tsx';
import { sfx } from '../audio/sound.ts';
import type { ThemeId } from '../data.ts';
import { Confetti } from './Confetti.tsx';

/** What the balloons carry: two per island, so the same one never comes twice. */
const GIFTS: Record<ThemeId, [string, string]> = {
  brume: ['Dedans : un bon pour un câlin. Valable à vie, sans date d’expiration.', 'Qu’est-ce qui est jaune et qui attend ? Jonathan.'],
  tapis: ['Dedans : une miette de biscuit. Diddy jure qu’elle était déjà là.', 'Dedans : une plume bleue. Diddy ne sait pas du tout d’où elle vient.'],
  perles: ['Dedans : un ticket pour un thé aux perles. Offert par Jorren, perles en supplément.', 'Dedans : un dragon en papier, tout petit, qui fait semblant d’être féroce.'],
  grimoire: ['Que dit un crayon à un autre crayon ? « Tu as bonne mine ! »', 'Dedans : un marque-page brodé. Pour un grimoire sans fin, il en faudra beaucoup.'],
  chardons: ['Dedans : un dé à vingt faces qui ne fait que des 20. C’est louche.', 'Dedans : un chardon en peluche. Il ne pique pas, promis.'],
  enfers: ['Dedans : un œuf d’onsen, encore tiède.', 'Dedans : la tong de Jorren. L’autre ! Enfin la paire.'],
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
