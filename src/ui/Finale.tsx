import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Stitched } from '../art/Stitched.tsx';
import { sfx, useMusic } from '../audio/sound.ts';
import { BOOK } from '../data.ts';
import { Scene } from '../story/scenes.tsx';
import { CHRISTMAS, FINALE, GOLD_PS } from '../story/text.ts';
import { GOLD_SHOWN } from '../game/gold.ts';
import { LetterPaper } from './Letter.tsx';
import { SoundToggle } from './SoundToggle.tsx';
import { ShareButton } from './ShareButton.tsx';
import { EmbroideryBack } from './EmbroideryBack.tsx';

/**
 * Chapter 11: her story told again, page by page, in cross-stitch. The last page is new:
 * the twenty-fifth day of the twelve moons, and a letter from Julien to Alice.
 */
/** A one-off shower of stitched hearts when the letter appears. */
function HeartRain() {
  const hearts = useMemo(
    () =>
      Array.from({ length: 16 }, (_, k) => ({
        x: 8 + ((k * 61) % 84),
        d: (k % 8) * 0.11,
        s: 2 + (k % 3) * 0.6,
        r: ((k * 37) % 40) - 20,
        h: 160 + ((k * 53) % 200),
      })),
    [],
  );
  return (
    <div class="heart-rain" aria-hidden="true">
      {hearts.map((h, k) => (
        <span key={k} style={{ left: `${h.x}%`, '--d': `${h.d}s`, '--r': `${h.r}deg`, '--h': `${-h.h}px` }}>
          <Stitched name="heart" s={h.s} />
        </span>
      ))}
    </div>
  );
}

const DODGE = ['Pas tout de suite…', 'Encore un petit peu ?', 'Diddy l’a léché. Bon, d’accord.'];

export function Finale({ onBack, onEnd, share }: { onBack: () => void; onEnd?: () => void; share?: () => string }) {
  const [i, setI] = useState(0);
  const atLetter = i >= FINALE.length;
  // on the letter, the way out is shy: it dodges twice ("not yet…"), then Diddy licks it and it gives in
  const [dodge, setDodge] = useState(0);
  // the credits are on the back of the embroidery
  const [back, setBack] = useState(false);
  const leave = () => {
    if (!atLetter || dodge >= 3) return onBack();
    sfx.boing(0.6 + dodge * 0.2);
    if (dodge === 2) {
      sfx.bark();
      setTimeout(onBack, 1400);
    }
    setDodge(dodge + 1);
  };
  useEffect(() => {
    if (!atLetter) return;
    onEnd?.();
    const t = setTimeout(() => sfx.tada(), 350);
    return () => clearTimeout(t);
  }, [atLetter]);
  const page = FINALE[Math.min(i, FINALE.length - 1)]!;

  useMusic('lullaby');
  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else sfx.page();
  }, [i]);

  useEffect(() => {
    if (atLetter) return;
    const t = setTimeout(() => setI((n) => n + 1), (page.hold ?? 7) * 1000);
    return () => clearTimeout(t);
  }, [i]);

  const next = () => setI((n) => Math.min(n + 1, FINALE.length));

  return (
    <main class="screen finale story-page">
      <SoundToggle />
      <div class="story-inner">
        <header class="finale-head">
          <h1>{BOOK.chapter}</h1>
          <p>{BOOK.chapterName}</p>
        </header>

        {atLetter ? (
          <>
            <div class="christmas-art" aria-hidden="true">
              <HeartRain />
              <Stitched name="ashael" s={3.4} />
              <Stitched name="heart" s={3} />
              <Stitched name="jorren" s={3.4} />
            </div>
            <LetterPaper
              letter={CHRISTMAS}
              start={0.6}
              step={1.6}
              ps={
                <>
                  {GOLD_PS[0]}
                  <b class="gold-word">{GOLD_SHOWN}</b>
                  {GOLD_PS[1]}
                </>
              }
            />
            {share && <ShareButton text={share} class="btn-patch finale-share" />}
            <button type="button" class="link emb-link" onClick={() => (sfx.page(), setBack(true))}>
              Voir l’envers de la broderie
            </button>
            {back && <EmbroideryBack onClose={() => setBack(false)} />}
          </>
        ) : (
          <button type="button" class="page" key={i} onClick={next} aria-label="Page suivante">
            <Scene id={page.scene} progress={page.progress} />
            <p class="page-text">{page.text}</p>
          </button>
        )}

        <nav class="finale-nav" aria-label="Lecture">
          <span class="leave-wrap">
            <button type="button" class={`btn ghost leave dodge-${dodge}`} onClick={leave}>
              Archipel
            </button>
            {atLetter && dodge > 0 && (
              <span class="leave-note" key={dodge} role="status">
                {DODGE[dodge - 1]}
              </span>
            )}
            {atLetter && dodge >= 3 && (
              <span class="leave-diddy" aria-hidden="true">
                <Stitched name="diddy" s={1.6} />
              </span>
            )}
          </span>
          <span class="dots" role="img" aria-label={`Page ${Math.min(i + 1, FINALE.length + 1)} sur ${FINALE.length + 1}`}>
            {[...FINALE, null].map((_, k) => (
              <span key={k} class={k === i ? 'dot on' : k < i ? 'dot past' : 'dot'} />
            ))}
          </span>
          {atLetter ? (
            <button type="button" class="btn" onClick={() => setI(0)}>
              Relire
            </button>
          ) : (
            <button type="button" class="btn" onClick={next}>
              Suivant
            </button>
          )}
        </nav>
      </div>
    </main>
  );
}
