import { useEffect, useRef, useState } from 'preact/hooks';
import { Stitched } from '../art/Stitched.tsx';
import { sfx, useMusic } from '../audio/sound.ts';
import { BOOK } from '../data.ts';
import { Scene } from '../story/scenes.tsx';
import { CHRISTMAS, FINALE } from '../story/text.ts';
import { LetterPaper } from './Letter.tsx';
import { SoundToggle } from './SoundToggle.tsx';

/**
 * Chapter 11: her story told again, page by page, in cross-stitch. The last page is new:
 * the twenty-fifth day of the twelve moons, and a letter from Julien to Alice.
 */
export function Finale({ onBack, onEnd }: { onBack: () => void; onEnd?: () => void }) {
  const [i, setI] = useState(0);
  const atLetter = i >= FINALE.length;
  useEffect(() => {
    if (atLetter) onEnd?.();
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
              <Stitched name="ashael" s={3.4} />
              <Stitched name="heart" s={3} />
              <Stitched name="jorren" s={3.4} />
            </div>
            <LetterPaper letter={CHRISTMAS} start={0.6} step={1.6} />
          </>
        ) : (
          <button type="button" class="page" key={i} onClick={next} aria-label="Page suivante">
            <Scene id={page.scene} />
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
