import { useEffect, useState } from 'preact/hooks';

/** True while the media query matches; follows the window as it is resized or rotated. */
export function useMedia(query: string) {
  const [on, setOn] = useState(() => typeof matchMedia === 'function' && matchMedia(query).matches);
  useEffect(() => {
    const m = matchMedia(query);
    const f = () => setOn(m.matches);
    f();
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, [query]);
  return on;
}

/** A computer-sized window: the scene beside the puzzle. */
export const WIDE = '(min-width: 900px) and (min-height: 560px)';
/** ...with a real keyboard and a mouse or trackpad: no keyboard on screen, the clues listed instead. */
export const DESK = `${WIDE} and (hover: hover) and (pointer: fine)`;
/** A phone held sideways: too short for the grid above the keyboard, so they sit side by side. */
export const LAND = '(orientation: landscape) and (max-height: 560px)';
