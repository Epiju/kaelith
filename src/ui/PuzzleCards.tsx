import { MINI } from '../game/mini.ts';
import { StitchG } from '../art/Stitched.tsx';
import type { Puzzle } from '../engine/puzzle.ts';
import type { StoryMoment } from './useStoryMoments.ts';

/** On a computer, the word and its fragment sit at the foot of the scene. */
export function Moment({ puzzle, moment, onClose }: { puzzle: Puzzle; moment: StoryMoment; onClose: () => void }) {
  const { id: wordId, combo, line, leaving } = moment;
  const w = puzzle.wordById.get(wordId)!;
  return (
    <button type="button" class={`moment caption ${leaving ? 'leaving' : ''}`} onClick={onClose} aria-live="polite">
      <span class="moment-head">
        <span class="moment-word">{w.display}</span>
        <span class={`praise c${Math.min(5, combo)}`}>
          {combo >= 2 && <b class="combo">Combo ×{combo}</b>}
          {line}
        </span>
      </span>
      {w.fragment && <span class="moment-text">{w.fragment}</span>}
    </button>
  );
}

/** Before a grid is started over: what goes (the letters) and what stays (a finished island, its stars). */
export function RestartSheet({ finished, onYes, onNo }: { finished: boolean; onYes: () => void; onNo: () => void }) {
  return (
    <div class="sheet-wrap" onClick={(e) => e.target === e.currentTarget && onNo()}>
      <div class="sheet restart-sheet" role="alertdialog" aria-modal="true" aria-labelledby="restart-title">
        <h2 id="restart-title">Recommencer la grille ?</h2>
        <p>{finished ? 'Les lettres s’effacent pour un nouveau tour. L’île reste terminée, avec ses étoiles.' : 'Les lettres déjà posées s’effacent.'}</p>
        <div class="sheet-confirm-row">
          <button type="button" class="btn" onClick={onYes}>
            Recommencer
          </button>
          <button type="button" class="btn ghost" onClick={onNo}>
            Annuler
          </button>
        </div>
      </div>
    </div>
  );
}

/** The miniature uses the tavern's colours and music, without another chapter or a seventh gold letter. */
export function MiniCard({ completed, onClose, onRestart }: { completed: boolean; onClose: () => void; onRestart?: () => void }) {
  return (
    <div class="story-card mini-card" role="dialog" aria-modal="true" aria-labelledby="mini-title">
      <div class="story-inner">
        <p class="kicker">Grille secrète</p>
        <h2 id="mini-title">{completed ? 'Cinq sur cinq !' : MINI.name}</h2>
        <svg width="140" height="70" viewBox="0 0 140 70" aria-hidden="true"><StitchG name="makihead" s={7} /></svg>
        <p>{completed ? 'Enquête bouclée. Les deux miettes ont disparu.' :
          'Cinq mots pour vérifier que tu as bien lu les rapports de Diddy. Tes étoiles de l’archipel sont à l’abri.'}</p>
        <div class="story-actions">
          <button type="button" class="btn big" onClick={onClose}>{completed ? 'Retour aux souvenirs' : 'Jouer'}</button>
          {onRestart && <button type="button" class="btn ghost" onClick={onRestart}>Recommencer la grille</button>}
        </div>
      </div>
    </div>
  );
}
