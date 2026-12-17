import { useState } from 'preact/hooks';
import { Stitched } from '../art/Stitched.tsx';
import { downloadPng } from './postcard.ts';
import { keepsakeBlob, type Keepsake } from './keepsake.ts';

export function Keepsakes() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function save(kind: Keepsake) {
    setBusy(true);
    setError(false);
    try {
      const blob = await keepsakeBlob(kind);
      if (!blob) throw new Error('PNG');
      downloadPng(blob, kind === 'voyage' ? 'kaelith-noel-2026.png' : 'lettre-pour-alice.png');
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div class="keepsakes">
      <button type="button" class="btn-patch" disabled={busy} onClick={() => save('voyage')}>
        <Stitched name="star" s={3} />Garder un souvenir de notre aventure
      </button>
      <button type="button" class="btn-patch" disabled={busy} onClick={() => save('letter')}>
        <Stitched name="letter" s={2} />Télécharger la lettre de Noël
      </button>
      {error && <span role="alert">Impossible de créer l’image. Réessaie dans un instant.</span>}
    </div>
  );
}
