import { useEffect, useState } from 'preact/hooks';
import { sfx } from '../audio/sound.ts';
import type { Island } from '../data.ts';
import { Scene } from '../story/scenes.tsx';
import { CHAPTER_CARDS, OUTROS } from '../story/text.ts';

/** Where we are in her story, shown when an island is opened. */
export function ChapterCard({ island, onClose }: { island: Island; onClose: () => void }) {
  const card = CHAPTER_CARDS[island.id];
  useEffect(() => sfx.page(), []);
  return (
    <div class="story-card" role="dialog" aria-modal="true" aria-labelledby="chapter-title">
      <div class="story-inner">
        <p class="kicker">{card.kicker}</p>
        <h2 id="chapter-title">{island.name}</h2>
        <div class="story-scene">
          <Scene id={card.scene} />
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
        </div>
      </div>
    </div>
  );
}

/** The island's last word is found: its part of the story plays out. */
export function IslandOutro({ island, nextLabel, onNext, onReview }: { island: Island; nextLabel: string; onNext: () => void; onReview: () => void }) {
  const outro = OUTROS[island.id];
  const last = outro.beats[outro.beats.length - 1]!.at;
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), (last + 1.4) * 1000);
    // the lines they say ring a note each: low for Jorren, high for Ashaël
    const voices = outro.beats.flatMap((b) => (b.voice ? [setTimeout(() => sfx.voice(b.voice!), (b.at + 0.3) * 1000)] : []));
    return () => [t, ...voices].forEach(clearTimeout);
  }, []);
  return (
    <div class="story-card outro" role="dialog" aria-modal="true" aria-label={`${island.name} : île terminée`}>
      <div class="story-inner">
        <p class="kicker">Île terminée</p>
        <div class="story-scene">
          <Scene id={outro.scene} />
        </div>
        {outro.beats.map((b, i) => (
          <p key={i} class={`beat ${b.voice ?? ''}`} style={{ animationDelay: `${b.at + 0.3}s` }}>
            {b.text}
          </p>
        ))}
        <div class="story-actions" style={{ visibility: ready ? 'visible' : 'hidden' }}>
          <button type="button" class="btn big" onClick={onNext}>
            {nextLabel}
          </button>
          <button type="button" class="btn ghost" onClick={onReview}>
            Revoir la grille
          </button>
        </div>
      </div>
    </div>
  );
}
