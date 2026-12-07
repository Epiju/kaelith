import { useEffect, useState } from 'preact/hooks';
import { audioWaiting, onSoundChange, setSound, soundOn, unlock } from '../audio/sound.ts';

/**
 * The little speaker in the corner: sound on or off, remembered between visits.
 * `inline` puts it in the flow of the page, with words, where a corner would crowd a title.
 */
export function SoundToggle({ inline = false }: { inline?: boolean }) {
  const [on, setOn] = useState(soundOn());
  // the browser may hold the sound back until one more tap: then this button starts it instead of cutting it
  const [waiting, setWaiting] = useState(audioWaiting());
  useEffect(() => {
    const f = () => (setOn(soundOn()), setWaiting(audioWaiting()));
    const t = setInterval(f, 1000);
    const off = onSoundChange(f);
    return () => (clearInterval(t), off());
  }, []);
  const label = waiting ? 'Activer le son' : on ? 'Couper le son' : 'Activer le son';
  return (
    <button
      type="button"
      class={`sound-btn ${on && !waiting ? '' : 'off'} ${waiting ? 'waiting' : ''} ${inline ? 'inline' : ''}`}
      aria-label={inline ? undefined : label}
      onClick={() => (waiting ? (unlock(), setWaiting(false)) : setSound(!on))}
    >
      <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
        <path class="spk" d="M3 8h3.5L11 4v14l-4.5-4H3z" />
        {on && !waiting ? <path class="waves" d="M14 8.2c1 .8 1 4.8 0 5.6M16.6 6c2.2 2 2.2 8 0 10" /> : <path class="waves" d="M14.5 8.5l5 5M19.5 8.5l-5 5" />}
      </svg>
      {inline && <span>{label}</span>}
    </button>
  );
}
