import { useEffect, useState } from 'preact/hooks';
import { onSoundChange, playTheme, soundOn } from './sound.ts';

/** Plays the music box theme while `active`, and starts it again if the sound is turned back on. */
export function useMusic(active: boolean, opts: Parameters<typeof playTheme>[0] = {}) {
  const [on, setOn] = useState(soundOn());
  useEffect(() => onSoundChange(setOn), []);
  useEffect(() => (active && on ? playTheme(opts) : undefined), [active, on]);
}
