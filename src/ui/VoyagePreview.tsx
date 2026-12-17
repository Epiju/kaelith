import { useLayoutEffect, useRef } from 'preact/hooks';
import { ISLANDS } from '../data.ts';
import { sfx } from '../audio/sound.ts';

interface Props {
  stars: number[];
  onConfirm: () => void;
  onCancel: () => void;
}

/** Show exactly what the code contains before merging it with this device's save. */
export function VoyagePreview({ stars, onConfirm, onCancel }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);

  return (
    <dialog class="voyage-preview" ref={dialog} aria-labelledby="voyage-title" onCancel={onCancel}>
      <div class="sheet">
        <h2 id="voyage-title">Reprendre ce voyage ?</h2>
        <p>Ce code contient {stars.length === 1 ? 'une île terminée' : `${stars.length} îles terminées`}.</p>
        <ul>
          {stars.map((n, i) => (
            <li key={ISLANDS[i]!.id}>
              {ISLANDS[i]!.name}
              <span role="img" aria-label={`${n} étoile${n > 1 ? 's' : ''} sur 3`}>{'★'.repeat(n)}{'☆'.repeat(3 - n)}</span>
            </li>
          ))}
        </ul>
        <p>Ces grilles seront complétées. Tu gardes tes autres îles et tes meilleures étoiles.</p>
        <div class="sheet-confirm-row">
          <button type="button" class="btn ghost" onClick={onCancel}>Annuler</button>
          <button type="button" class="btn" onClick={() => (sfx.tada(), onConfirm())}>Reprendre</button>
        </div>
      </div>
    </dialog>
  );
}
