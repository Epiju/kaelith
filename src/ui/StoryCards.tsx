import { ShareButton } from './ShareButton.tsx';
import { voyageLink } from '../game/share.ts';
import { useEffect, useState } from 'preact/hooks';
import { StitchG } from '../art/Stitched.tsx';
import { sfx } from '../audio/sound.ts';
import { say as speak, sayAll, stopVoice, type Speaker } from '../audio/voice.ts';
import type { Island } from '../data.ts';
import { Scene } from '../story/scenes.tsx';
import { CHAPTER_CARDS, OUTROS, SPELLS } from '../story/text.ts';

/** Where we are in her story, shown when an island is opened. */
export function ChapterCard({ island, onClose, onRestart }: { island: Island; onClose: () => void; onRestart?: () => void }) {
  const card = CHAPTER_CARDS[island.id];
  useEffect(() => {
    sfx.page();
    // Ashaël reads the chapter's opening, a moment after the page turns
    const t = setTimeout(() => void sayAll('ashael', card.lines), 600);
    return () => (clearTimeout(t), stopVoice());
  }, []);
  return (
    <div class="story-card" role="dialog" aria-modal="true" aria-labelledby="chapter-title">
      <div class="story-inner">
        <p class="kicker">{card.kicker}</p>
        <h2 id="chapter-title">{island.name}</h2>
        <div class="story-scene">
          <Scene id={card.scene} progress={0} />
        </div>
        {card.lines.map((line, i) => (
          <p key={i} class="narr" style={{ animationDelay: `${0.5 + i * 0.9}s` }}>
            {line}
          </p>
        ))}
        <div class="story-actions" style={{ animationDelay: `${0.6 + card.lines.length * 0.9}s` }}>
          <button type="button" class="btn big" onClick={onClose}>
            {card.action}
          </button>
          {onRestart && (
            <button type="button" class="btn ghost small-btn" onClick={onRestart}>
              Recommencer la grille
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** The island's last word is found: its part of the story plays out. */
const STAR_WORDS = ['', 'Une étoile… et quelques éternuements.', 'Deux étoiles : joli voyage !', 'Trois étoiles, sans aucune aide !'];
const STARS_AT = 0.5;

export function IslandOutro({
  island,
  stars,
  nextLabel,
  onNext,
  onReview,
  code,
}: {
  island: Island;
  stars: number;
  nextLabel: string;
  onNext: () => void;
  onReview: () => void;
  code?: string | null;
}) {
  const outro = OUTROS[island.id];
  const last = outro.beats[outro.beats.length - 1]!.at;
  const [ready, setReady] = useState(false);
  const [lit, setLit] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), (last + 1.4) * 1000);
    // the stars light up one by one, each a note higher
    const st = Array.from({ length: stars }, (_, k) => setTimeout(() => (setLit(k + 1), sfx.star(k)), (STARS_AT + k * 0.45) * 1000));
    if (stars === 3) st.push(setTimeout(() => sfx.tada(), (STARS_AT + 1.5) * 1000));
    // the lines, read in their own voices as they appear (Ashaël tells, Jorren and she speak), then the spell;
    // a line waits for the one before it to end
    let alive = true;
    const t0 = performance.now();
    void (async () => {
      const lines: [Speaker, string, number][] = [...outro.beats.map((b) => [b.voice ?? 'ashael', b.text, b.at + 0.3] as [Speaker, string, number]), ['ashael', SPELLS[island.id].text, last + 1.6]];
      for (const [who, text, at] of lines) {
        const wait = at * 1000 - (performance.now() - t0);
        if (wait > 0) await new Promise((r) => setTimeout(r, wait));
        if (!alive) return;
        await speak(who, text);
        if (!alive) return;
      }
    })();
    return () => {
      alive = false;
      stopVoice();
      [t, ...st].forEach(clearTimeout);
    };
  }, []);
  return (
    <div class="story-card outro" role="dialog" aria-modal="true" aria-label={`${island.name} : île terminée`}>
      <div class="story-inner">
        <div class="outro-top">
          <div>
            <p class="kicker">Île terminée</p>
            <p class="outro-star-words" style={{ animationDelay: `${STARS_AT + stars * 0.45}s` }}>
              {STAR_WORDS[stars]}
            </p>
          </div>
          <div class="outro-stars" role="img" aria-label={`${stars} étoiles sur 3`}>
            {[0, 1, 2].map((k) => (
              <svg key={k} class={k < lit ? 'o-star lit' : 'o-star'} viewBox="0 0 28 28" width="34" height="34" aria-hidden="true">
                <StitchG name={k < lit ? 'star' : 'starOff'} s={4} />
              </svg>
            ))}
          </div>
        </div>
        <div class="story-scene">
          <Scene id={outro.scene} />
        </div>
        {outro.beats.map((b, i) => (
          <p key={i} class={`beat ${b.voice ?? ''}`} style={{ animationDelay: `${b.at + 0.3}s` }}>
            {b.text}
          </p>
        ))}
        <p class="spell" style={{ animationDelay: `${last + 1.1}s` }}>
          <span class="spell-pop" aria-hidden="true">
            <svg viewBox="0 0 40 40" width="32" height="32">
              <StitchG name={SPELLS[island.id].sprite} s={4} x={2} y={4} />
            </svg>
          </span>
          {SPELLS[island.id].text}
        </p>
        {code && (
          <div class="travel-code" style={{ visibility: ready ? 'visible' : 'hidden' }}>
            <p class="tc-line">
              <span>Code de voyage</span>
              <strong>{code}</strong>
            </p>
            <ShareButton class="btn-patch small" label="Envoyer" text={() => 'Mon voyage dans le chapitre 11'} url={() => voyageLink(code)} />
            <small>À noter : il reprend le voyage sur un autre appareil (Options).</small>
          </div>
        )}
        <div class="story-actions" style={{ visibility: ready ? 'visible' : 'hidden' }}>
          <button type="button" class="btn big" onClick={onNext}>
            {nextLabel}
          </button>
          <button type="button" class="btn ghost small-btn" onClick={onReview}>
            Revoir la grille
          </button>
        </div>
      </div>
    </div>
  );
}
