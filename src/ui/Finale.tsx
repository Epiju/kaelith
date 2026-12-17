import { Fragment } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Stitched, StitchG, StitchRows } from '../art/Stitched.tsx';
import { sfx, useMusic } from '../audio/sound.ts';
import { say as speak, stopVoice } from '../audio/voice.ts';
import { BOOK } from '../data.ts';
import { Scene, type SceneId } from '../story/scenes.tsx';
import { CHRISTMAS, DELIVERY_PAGE, DIDDY_LETTERS, FINALE, LETTER_PAGE } from '../story/text.ts';
import { Keepsakes } from './Keepsakes.tsx';
import { usePageKeys } from './usePageKeys.ts';
import { LetterPaper } from './Letter.tsx';
import { SoundToggle } from './SoundToggle.tsx';
import { ShareButton } from './ShareButton.tsx';
import { EmbroideryBack } from './EmbroideryBack.tsx';

/**
 * Chapter 11: the page Jorren writes, embroidered as one long tapestry. Its places are sewn side by side, a seam
 * between each; the camera travels along the strip from one place to the next, and Jorren reads each page aloud,
 * the words she found stitched in gold. A tap goes on (never on its own). At the end of the strip, a letter from
 * Julien to Alice.
 */

/** A page's text, its [[found words]] in gold thread. */
function Written({ text }: { text: string }) {
  const parts = text.split(/\[\[(.+?)\]\]/);
  return (
    <>
      {parts.map((p, k) =>
        k % 2 ? (
          <b key={k} class="found-word">
            {p}
          </b>
        ) : (
          p
        ),
      )}
    </>
  );
}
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

/** The pages grouped by place: consecutive pages in the same place share one panel of the tapestry. */
const PANELS = FINALE.reduce<{ scene: SceneId; pages: number[] }[]>((acc, f, k) => {
  const last = acc[acc.length - 1];
  if (last && last.scene === f.scene) last.pages.push(k);
  else acc.push({ scene: f.scene, pages: [k] });
  return acc;
}, []);
const PANEL_OF = FINALE.map((_, k) => PANELS.findIndex((g) => g.pages.includes(k)));
const SEAM = 26;

function InkStar({ finished }: { finished: boolean }) {
  return (
    <svg class={finished ? 'ink-star finished' : 'ink-star'} viewBox="0 0 16 14" aria-hidden="true">
      <StitchRows rows={['..K..', '.KKK.', 'KKKKK', '.KKK.', '...K.']} x={5.5} y={4.5} s={1} class="blot" />
      {finished && <StitchG name="star" s={1.7} x={2} y={1} class="ink-light" />}
    </svg>
  );
}

function Delivery() {
  return (
    <section class="delivery" aria-label="Le courrier de Diddy">
      <svg viewBox="0 0 30 21" width="180" role="img" aria-label="Diddy apporte une chaussette rayée avec un parchemin">
        <StitchG name="diddy" s={1} x={5} grounded={false} />
        <g class="stocking">
          <StitchG name="parchment" s={0.65} x={14} y={8} />
          <StitchG name="sock" s={1.3} x={11.8} y={10.2} />
        </g>
      </svg>
      {DIDDY_LETTERS.enfers.map(line => <p key={line}>{line}</p>)}
    </section>
  );
}

/**
 * The strip: every place in a row, the one being read in the middle, its neighbours peeking in at the edges.
 * Only the place in view and its two neighbours are alive; the others wait as bare linen until the camera comes.
 */
function Tapestry({ page, onNext }: { page: number; onNext: () => void }) {
  const box = useRef<HTMLButtonElement>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const cur = PANEL_OF[page] ?? 0;
  const pw = Math.round(w * (w > 700 ? 0.78 : 0.84));
  // within one place, the camera still drifts a little from page to page
  const within = PANELS[cur]!.pages.indexOf(page);
  const drift = (within % 2 ? -1 : 1) * Math.min(14, w * 0.02) * (within ? 1 : 0);
  const x = (w - pw) / 2 - cur * (pw + SEAM) + drift;
  return (
    <button type="button" class="tapestry" ref={box} onClick={onNext} aria-label="Page suivante" style={{ '--pw': `${pw}px`, '--seam': `${SEAM}px` }}>
      <span class="strip" style={{ transform: `translateX(${Math.round(x)}px)` }}>
        {PANELS.map((g, k) => {
          const near = Math.abs(k - cur) <= 1;
          const progress = FINALE[k === cur ? page : k < cur ? g.pages[g.pages.length - 1]! : g.pages[0]!]!.progress ?? 1;
          return (
            <Fragment key={k}>
              {k > 0 && <span class="seam" aria-hidden="true" />}
              <span class={k === cur ? 'panel on' : 'panel'} aria-hidden={k !== cur}>
                {near && w > 0 ? <Scene id={g.scene} progress={progress} /> : <span class="panel-linen" />}
                {k === cur && (page === 0 || page === FINALE.length - 1) && <InkStar finished={page !== 0} />}
              </span>
            </Fragment>
          );
        })}
      </span>
    </button>
  );
}

const DODGE = ['Pas tout de suite…', 'Encore un petit peu ?', 'Diddy l’a léché. Bon, d’accord.'];

interface Props {
  pageIndex: number;
  onPage: (index: number) => void;
  onBack: () => void;
  onEnd?: () => void;
  onDiscover: () => void;
  onBonus: () => void;
  share?: () => string;
}

export function Finale({ pageIndex: i, onPage, onBack, onEnd, onDiscover, onBonus, share }: Props) {
  const delivery = i === DELIVERY_PAGE;
  const atLetter = i === LETTER_PAGE;
  useLayoutEffect(() => window.scrollTo(0, 0), [i]);
  // on the letter, the way out is shy: it dodges twice ("not yet…"), then Diddy licks it and it gives in
  const [dodge, setDodge] = useState(0);
  // the credits are on the back of the embroidery
  const [back, setBack] = useState(false);
  const returnTimer = useRef<number | undefined>(undefined);
  const cancelReturn = () => window.clearTimeout(returnTimer.current);
  useLayoutEffect(() => cancelReturn, [i]);
  const leave = () => {
    if (!atLetter || dodge >= 3) return onBack();
    sfx.boing(0.6 + dodge * 0.2);
    if (dodge === 2) {
      sfx.bark();
      returnTimer.current = window.setTimeout(onBack, 1400);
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
  const shown = useRef(0);
  useEffect(() => {
    const moved = !first.current && PANEL_OF[i] !== PANEL_OF[shown.current];
    if (first.current) first.current = false;
    else sfx.page();
    shown.current = i;
    if (delivery) {
      stopVoice();
      sfx.bark();
      const t = setTimeout(() => void speak('diddy', DIDDY_LETTERS.enfers[0]!), 600);
      return () => clearTimeout(t);
    }
    if (atLetter) return void stopVoice();
    // Jorren reads his page, once the camera has come to its place
    const t = setTimeout(() => void speak('jorren', FINALE[i]!.text), moved ? 1300 : 450);
    return () => clearTimeout(t);
  }, [i]);
  useEffect(() => () => stopVoice(), []);

  // a page turns only when she asks; a double tap does not skip one
  const turned = useRef(0);
  const turn = (d: 1 | -1) => {
    if (Date.now() - turned.current < 400) return;
    turned.current = Date.now();
    onPage(Math.max(0, Math.min(i + d, LETTER_PAGE)));
  };
  const next = () => turn(1);
  usePageKeys({ next: !atLetter ? next : undefined });

  return (
    <main class="screen finale story-page" onClickCapture={(e) => {
      // A different action during Diddy's last bounce takes precedence.
      if (e.target instanceof Element && e.target.closest('button')) cancelReturn();
    }}>
      <SoundToggle />
      <div class="story-inner">
        <header class="finale-head">
          <h1>{BOOK.chapter}</h1>
          <p>{BOOK.chapterName}</p>
        </header>

        {delivery ? <Delivery /> : atLetter ? (
          <>
            <div class="christmas-art" aria-hidden="true">
              <HeartRain />
              <Stitched name="ashael" s={3.4} />
              <Stitched name="heart" s={3} />
              <Stitched name="jorren" s={3.4} />
            </div>
            <LetterPaper letter={CHRISTMAS} voice="jorren" start={0.6} step={1.6} />
            <Keepsakes />
            {share && <ShareButton text={share} class="btn-patch finale-share" />}
            <button type="button" class="link emb-link" onClick={() => (sfx.page(), setBack(true))}>
              Voir l’envers de la broderie
            </button>
            {back && <EmbroideryBack onDiscover={onDiscover} onBonus={onBonus} onClose={() => setBack(false)} />}
          </>
        ) : (
          <div class="page tapestry-page">
            <Tapestry page={i} onNext={next} />
            <p class="page-text" key={i} onClick={next}>
              <Written text={page.text} />
            </p>
          </div>
        )}

        <nav class="finale-nav" aria-label="Lecture">
          {!atLetter && <small class="page-keys">Entrée pour continuer</small>}
          {i > 0 && !atLetter && (
            <button type="button" class="icon-btn page-back" aria-label="Page précédente" onClick={() => turn(-1)}>
              <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
                <path d="M14 4l-7 7 7 7" />
              </svg>
            </button>
          )}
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
          <span class="dots" role="img" aria-label={`Page ${i + 1} sur ${LETTER_PAGE + 1}`}>
            {[...FINALE, null, null].map((_, k) => (
              <span key={k} class={k === i ? 'dot on' : k < i ? 'dot past' : 'dot'} />
            ))}
          </span>
          {atLetter ? (
            <button type="button" class="btn" onClick={() => onPage(0)}>
              Relire
            </button>
          ) : (
            <button type="button" class={delivery ? 'btn open-parchment' : 'btn'} onClick={next}>
              {delivery ? 'Ouvrir le parchemin' : 'Suivant'}
            </button>
          )}
        </nav>
      </div>
    </main>
  );
}
