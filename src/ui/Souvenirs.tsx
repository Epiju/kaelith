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
import { solvedWords } from '../engine/puzzle.ts';
import { sendPostcard } from './postcard.ts';

/**
 * An island's notebook: the words found there, each with its line of the story and, once found, Diddy's
 * second clue (free to read now: it is a keepsake, not a hint any more). Words still hidden stay as dots.
 */
function Carnet({ island, save, onClose }: { island: Island; save: Save; onClose: () => void }) {
  const pz = island.puzzle;
  const saved = save.islands[island.id];
  const found = new Set(saved?.doneAt ? pz.words.map(w => w.id) : saved?.found ?? solvedWords(pz, saved?.entries ?? []));
  const words = [...pz.words].sort((a, b) => a.number - b.number || (a.dir === 'across' ? -1 : 1));
  return (
    <div class="sheet-wrap" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div class={`sheet carnet-sheet isl-${island.id}`} role="dialog" aria-modal="true" aria-labelledby="carnet-title">
        <h2 id="carnet-title">Le carnet</h2>
        <p class="carnet-island">{island.name}</p>
        {found.size === 0 && <p class="quiet">Pas encore de mot trouvé ici. Le carnet se remplit à chaque mot.</p>}
        <ol class="carnet-list">
          {words.map((w) =>
            found.has(w.id) ? (
              <li key={w.id} class="found">
                <span class="carnet-word">{w.display}</span>
                {w.fragment && <span class="carnet-line">{w.fragment}</span>}
                {w.hint && <span class="carnet-hint">Diddy : « {w.hint} »</span>}
              </li>
            ) : (
              <li key={w.id} class="hidden" aria-label={`Mot pas encore trouvé, ${w.answer.length} lettres`}>
                <span class="carnet-word" aria-hidden="true">
                  {'·'.repeat(w.answer.length)}
                </span>
              </li>
            ),
          )}
        </ol>
        {save.islands[island.id]?.doneAt && <PostcardButton island={island} />}
        <button type="button" class="btn" onClick={onClose}>
          Fermer
        </button>
      </div>
    </div>
  );
}

/** The island's scene as a postcard, to keep or to send. */
function PostcardButton({ island }: { island: Island }) {
  const [said, setSaid] = useState<string | null>(null);
  return (
    <button
      type="button"
      class="share-btn btn-patch postcard-btn"
      onClick={async () => {
        sfx.tap();
        setSaid('Je brode la carte…');
        const r = await sendPostcard(island);
        if (r === 'shared' || r === 'saved') sfx.badge();
        setSaid(r === 'saved' ? 'Carte enregistrée !' : r === 'failed' ? 'Oups, impossible ici' : null);
        setTimeout(() => setSaid(null), 2400);
      }}
    >
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
        <path d="M2 4h14v10H2z M2 4l7 5 7-5" />
      </svg>
      <span aria-live="polite">{said ?? 'Envoyer la carte postale'}</span>
    </button>
  );
}

const fmt = (d: string) => {
  const date = new Date(d);
  return isNaN(+date) ? '' : date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
};

/** The album: stars won on each island and the embroidered badges, earned or still to win. */
export function Souvenirs({ save, islands, onBack }: { save: Save; islands: Island[]; onBack: () => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const [carnet, setCarnet] = useState<Island | null>(null);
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

      <section class="album-stars" aria-label="Étoiles et carnets">
        <p class="carnet-tip">Touche une île pour relire son carnet.</p>
        {islands.map((isl, k) => {
          const n = islandStars(save, isl.id);
          return (
            <button type="button" class="star-row" key={isl.id} style={{ animationDelay: `${k * 0.08}s` }} onClick={() => (sfx.page(), setCarnet(isl))} aria-label={`${isl.name}, ${n} étoiles sur 3 : relire le carnet`}>
              <span class="star-row-name">{isl.name}</span>
              <span class="star-row-stars" aria-hidden="true">
                {[0, 1, 2].map((s) => (
                  <Stitched key={s} name={s < n ? 'star' : 'starOff'} s={3.2} />
                ))}
              </span>
            </button>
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

      {carnet && <Carnet island={carnet} save={save} onClose={() => setCarnet(null)} />}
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
