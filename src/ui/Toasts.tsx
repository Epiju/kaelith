import { useEffect } from 'preact/hooks';
import { Patch } from '../art/Patch.tsx';
import { sfx } from '../audio/sound.ts';
import { badgeById } from '../game/badges.ts';

/** A badge just earned slides in from the top, is embroidered, and goes. */
export function Toast({ id, onDone }: { id: string; onDone: () => void }) {
  const b = badgeById(id);
  useEffect(() => {
    sfx.badge();
    const t = setTimeout(onDone, 3600);
    return () => clearTimeout(t);
  }, [id]);
  if (!b) return null;
  return (
    <div class="toast" role="status" onClick={onDone}>
      <Patch icon={b.icon} earned size={48} />
      <span class="toast-text">
        <span class="toast-kicker">Badge brodé !</span>
        <span class="toast-name">{b.name}</span>
      </span>
    </div>
  );
}

/** Between two screens, a square of stitches covers the page and unpicks itself. */
export function Wipe({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    sfx.whoosh();
    const t = setTimeout(onDone, 1000);
    return () => clearTimeout(t);
  }, []);
  const cells = [];
  for (let r = 0; r < 12; r++) for (let c = 0; c < 6; c++) cells.push(<span key={`${r}-${c}`} style={{ '--k': r + c }} />);
  return (
    <div class="wipe" aria-hidden="true">
      {cells}
    </div>
  );
}
