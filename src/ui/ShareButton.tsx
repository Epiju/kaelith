import { useEffect, useRef, useState } from 'preact/hooks';
import { sfx } from '../audio/sound.ts';
import { share } from '../game/share.ts';

/** Sends the stars as a little text postcard; says "Copié !" when there was only the clipboard. */
export function ShareButton({ text, url, label = 'Partager mes étoiles', class: cls = 'btn-patch' }: { text: () => string; url?: () => string; label?: string; class?: string }) {
  const [said, setSaid] = useState<string | null>(null);
  const t = useRef(0);
  useEffect(() => () => clearTimeout(t.current), []);
  const go = async () => {
    sfx.tap();
    const r = await share(text(), url?.());
    const msg = r === 'copied' ? 'Copié !' : r === 'failed' ? 'Oups, impossible ici' : null;
    if (r === 'shared' || r === 'copied') sfx.badge();
    setSaid(msg);
    clearTimeout(t.current);
    if (msg) t.current = window.setTimeout(() => setSaid(null), 2200);
  };
  return (
    <button type="button" class={`share-btn ${cls}`} onClick={go}>
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
        <path d="M9 11V2M5.5 5.5L9 2l3.5 3.5M4 9H3v7h12V9h-1" />
      </svg>
      <span aria-live="polite">{said ?? label}</span>
    </button>
  );
}
