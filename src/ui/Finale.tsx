import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Stitched } from '../art/Stitched.tsx';
import { sfx, useMusic } from '../audio/sound.ts';
import { BOOK } from '../data.ts';
import { Scene } from '../story/scenes.tsx';
import { CHRISTMAS, FINALE } from '../story/text.ts';
import { LetterPaper } from './Letter.tsx';
import { SoundToggle } from './SoundToggle.tsx';
import { ShareButton } from './ShareButton.tsx';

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

export function Finale({ onBack, onEnd, share }: { onBack: () => void; onEnd?: () => void; share?: () => string }) {
  const [i, setI] = useState(0);
  const atLetter = i >= FINALE.length;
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
            <LetterPaper letter={CHRISTMAS} start={0.6} step={1.6} />
            {share && <ShareButton text={share} class="btn-patch finale-share" />}
          </>
        ) : (
          <button type="button" class="page" key={i} onClick={next} aria-label="Page suivante">
            <Scene id={page.scene} progress={page.progress} />
            <p class="page-text">{page.text}</p>
          </button>
        )}

        <nav class="finale-nav" aria-label="Lecture">
          <button type="button" class="btn ghost" onClick={onBack}>
            Archipel
          </button>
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
