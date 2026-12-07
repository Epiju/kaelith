import { useEffect, useState } from 'preact/hooks';
import { Patch } from '../art/Patch.tsx';
import { Stitched } from '../art/Stitched.tsx';
import { sfx } from '../audio/sound.ts';
import type { Island } from '../data.ts';
import type { Save } from '../engine/progress.ts';
import { BADGES, MAX_STARS, islandStars, totalStars, badgeById } from '../game/badges.ts';
import { shareText } from '../game/share.ts';
import { BOOK } from '../data.ts';
import { ShareButton } from './ShareButton.tsx';

const fmt = (d: string) => {
  const date = new Date(d);
  return isNaN(+date) ? '' : date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
};

/** The album: stars won on each island and the embroidered badges, earned or still to win. */
export function Souvenirs({ save, islands, onBack }: { save: Save; islands: Island[]; onBack: () => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const earned = BADGES.filter((b) => save.badges?.[b.id]).length;
  const b = open ? badgeById(open) : undefined;
  const got = b ? save.badges?.[b.id] : undefined;
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null);
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);
  return (
    <main class="screen souvenirs">
      <header class="page-head">
        <button type="button" class="icon-btn" aria-label="Retour au menu" onClick={onBack}>
          <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
            <path d="M14 4l-7 7 7 7" />
          </svg>
        </button>
        <div>
          <h1>Souvenirs</h1>
          <p>
            {earned} badges sur {BADGES.length} · {totalStars(save)} étoiles sur {MAX_STARS}
          </p>
        </div>
      </header>

      <section class="album-stars" aria-label="Étoiles">
        {islands.map((isl, k) => {
          const n = islandStars(save, isl.id);
          return (
            <div class="star-row" key={isl.id} style={{ animationDelay: `${k * 0.08}s` }}>
              <span class="star-row-name">{isl.name}</span>
              <span class="star-row-stars" aria-label={`${n} étoiles sur 3`}>
                {[0, 1, 2].map((s) => (
                  <Stitched key={s} name={s < n ? 'star' : 'starOff'} s={3.2} />
                ))}
              </span>
            </div>
          );
        })}
      </section>

      <h2 class="album-title">Badges brodés</h2>
      <div class="badge-grid">
        {BADGES.map((badge, k) => {
          const has = !!save.badges?.[badge.id];
          const hidden = badge.secret && !has;
          return (
            <button
              type="button"
              key={badge.id}
              class={`badge-cell ${has ? 'earned' : ''}`}
              style={{ animationDelay: `${0.15 + k * 0.04}s` }}
              onClick={() => (sfx.tap(), setOpen(badge.id))}
            >
              <Patch icon={hidden ? 'star' : badge.icon} earned={has} size={64} />
              <span>{hidden ? 'Secret' : badge.name}</span>
            </button>
          );
        })}
      </div>

      {totalStars(save) + earned > 0 && <ShareButton text={() => shareText(save, islands, `Les Aventures des Kawaii Wizards · ${BOOK.chapter}`)} />}

      {b && (
        <div class="sheet-wrap" onClick={(e) => e.target === e.currentTarget && setOpen(null)}>
          <div class="sheet badge-sheet" role="dialog" aria-modal="true" aria-labelledby="badge-name">
            <Patch icon={b.secret && !got ? 'star' : b.icon} earned={!!got} size={112} />
            <h2 id="badge-name">{b.secret && !got ? 'Badge secret' : b.name}</h2>
            <p>{b.secret && !got ? 'Un secret bien caché… Continue d’explorer, de jouer, de caresser.' : b.how}</p>
            <p class="quiet">{got ? `Brodé le ${fmt(got)}` : 'Pas encore brodé'}</p>
            <button type="button" class="btn" onClick={() => setOpen(null)}>
              Fermer
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
