import { useEffect, useState } from 'preact/hooks';
import { sfx, useMusic } from '../audio/sound.ts';
import { Scene } from '../story/scenes.tsx';
import { PROLOGUE } from '../story/text.ts';
import { LetterPaper, letterDuration } from './Letter.tsx';
import { SoundToggle } from './SoundToggle.tsx';

/** The wind brings a parchment, as it did in chapter 2. This time it is addressed to her. */
export function Prologue({ onDone }: { onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(false);
    const t = setTimeout(() => setReady(true), open ? letterDuration(PROLOGUE) * 1000 : 3300);
    return () => clearTimeout(t);
  }, [open]);

  // the wind brings the parchment; the music box plays while she reads
  useEffect(() => (open ? undefined : sfx.wind(4.6)), [open]);
  useMusic(open ? 'lullaby' : null, { volume: 0.8 });

  return (
    <main class="screen prologue story-page">
      <SoundToggle />
      <div class="story-inner">
        {open ? (
          <LetterPaper letter={PROLOGUE} voice="jorren" />
        ) : (
          <>
            <p class="kicker">Oriandre, le vent se lève</p>
            <h1>Un parchemin pour toi</h1>
            <div class="story-scene">
              <Scene id="oriandre" progress={0} start={15} label="Oriandre dans la brume : le vent arrache un parchemin du mur et l’apporte à Ashaël" />
            </div>
          </>
        )}
        <div class="story-actions" style={{ visibility: ready ? 'visible' : 'hidden' }}>
          {open ? (
            <button type="button" class="btn big" onClick={onDone}>
              Partir à la recherche des mots
            </button>
          ) : (
            <button type="button" class="btn big" onClick={() => (sfx.unfold(), setOpen(true))}>
              Déplier le parchemin
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
