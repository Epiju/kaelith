import { useLayoutEffect, useRef } from 'preact/hooks';
import type { Word } from '../engine/puzzle.ts';
import { starsFor } from '../game/badges.ts';
import { setComfort, useComfort, type KeyboardMode } from './prefs.ts';

export type Panel = 'options' | 'reveal' | 'read';

interface Props {
  panel: Panel;
  word: Word;
  reveals: number;
  mode: KeyboardMode;
  onMode: (mode: KeyboardMode) => void;
  onReveal: () => void;
  onClose: () => void;
}

export const SPELLING_TIP = 'Les accents sont facultatifs. Pour Œ, tape O puis E.';

export function KeyboardSettings({ mode, onMode }: Pick<Props, 'mode' | 'onMode'>) {
  const qwerty = useComfort('qwerty');
  return (
    <>
      <label class="play-choice">Clavier
        <select value={mode} onChange={e => onMode(e.currentTarget.value as KeyboardMode)}>
          <option value="auto">Automatique</option>
          <option value="screen">À l’écran</option>
          <option value="physical">Physique</option>
        </select>
      </label>
      <label class="play-choice">Disposition à l’écran
        <select value={qwerty ? 'qwerty' : 'azerty'} onChange={e => setComfort('qwerty', e.currentTarget.value === 'qwerty')}>
          <option value="azerty">AZERTY</option>
          <option value="qwerty">QWERTY</option>
        </select>
      </label>
    </>
  );
}

export function PuzzlePanel({ panel, word, reveals, mode, onMode, onReveal, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const zoom = useComfort('zoom');
  const before = starsFor(reveals);
  const after = starsFor(reveals + 1);
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={dialog} class="play-panel" aria-labelledby="panel-title" onCancel={onClose}>
      <div class="sheet">
        {panel === 'options' ? (
          <>
            <h2 id="panel-title">Réglages de la grille</h2>
            <label class="play-choice">Agrandir la grille
              <input type="checkbox" checked={zoom} onChange={e => setComfort('zoom', e.currentTarget.checked)} />
            </label>
            {zoom && <p>Fais glisser la grille pour explorer les cases.</p>}
            <KeyboardSettings mode={mode} onMode={onMode} />
            <p>{SPELLING_TIP}</p>
            <p>Flèches pour te déplacer, espace pour changer de sens, Tab pour la suite et Maj + Tab pour revenir.</p>
            <p>Échap ferme ce panneau. Dans la grille, Échap alterne entre la saisie et les commandes accessibles avec Tab.</p>
            <button type="button" class="btn" onClick={onClose}>Fermer</button>
          </>
        ) : panel === 'read' ? (
          <>
            <h2 id="panel-title">{word.display}</h2>
            <p class="reading-line">{word.fragment}</p>
            <button type="button" class="btn" onClick={onClose}>Continuer</button>
          </>
        ) : (
          <>
            <h2 id="panel-title">Révéler une lettre au hasard ?</h2>
            <p>{word.number} {word.dir === 'across' ? 'horizontal' : 'vertical'} · {word.clue} {word.enumeration}</p>
            <p class="reveal-cost">{before === after
              ? `Tu gardes ${after} étoile${after > 1 ? 's' : ''}.`
              : `Tu passes de ${before} à ${after} étoile${after > 1 ? 's' : ''}.`}</p>
            <p>Ton combo s’arrête. L’indice de Diddy ne coûte aucune étoile.</p>
            <div class="sheet-confirm-row">
              <button type="button" class="btn ghost" onClick={onClose}>Annuler</button>
              <button type="button" class="btn" onClick={onReveal}>Révéler</button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
