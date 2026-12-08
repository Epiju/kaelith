/**
 * Little comfort settings, remembered between visits: big text, the gentle mode (wrong letters show as you type),
 * and the haptic tick of the keys.
 */
import { useEffect, useState } from 'preact/hooks';

export type Comfort = 'big' | 'gentle' | 'haptics';
const DEFAULTS: Record<Comfort, boolean> = { big: false, gentle: false, haptics: true };
const listeners = new Set<() => void>();

export function getComfort(k: Comfort): boolean {
  try {
    const v = localStorage.getItem(`kaelith:${k}`);
    return v === null ? DEFAULTS[k] : v === '1';
  } catch {
    return DEFAULTS[k];
  }
}

export function setComfort(k: Comfort, on: boolean) {
  try {
    localStorage.setItem(`kaelith:${k}`, on ? '1' : '0');
  } catch {
    /* private mode: for this visit only */
  }
  applyComfort();
  listeners.forEach((f) => f());
}

/** Big text is a class on the page, so every screen follows. */
export function applyComfort() {
  document.documentElement.classList.toggle('big-text', getComfort('big'));
}

export function useComfort(k: Comfort) {
  const [on, setOn] = useState(() => getComfort(k));
  useEffect(() => {
    const f = () => setOn(getComfort(k));
    listeners.add(f);
    return () => void listeners.delete(f);
  }, [k]);
  return on;
}

/** Only phones and tablets have a haptic tick to offer. */
export const touchDevice = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
