/**
 * Little comfort settings, remembered between visits: big text, the gentle mode (wrong letters show as you type),
 * and the haptic tick of the keys.
 */
import { useEffect, useState } from 'preact/hooks';

export type Comfort = 'big' | 'gentle' | 'haptics' | 'qwerty' | 'zoom';
const DEFAULTS: Record<Comfort, boolean> = { big: false, gentle: false, haptics: true, qwerty: false, zoom: false };
const listeners = new Set<() => void>();
const temporary: Partial<Record<Comfort, boolean>> = {};

export function getComfort(k: Comfort): boolean {
  if (temporary[k] !== undefined) return temporary[k];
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
    delete temporary[k];
  } catch {
    temporary[k] = on;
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

export const KEY_ROWS = {
  azerty: ['AZERTYUIOP', 'QSDFGHJKLM', 'WXCVBN'],
  qwerty: ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'],
};

export function useKeyRows() {
  return useComfort('qwerty') ? KEY_ROWS.qwerty : KEY_ROWS.azerty;
}

export type KeyboardMode = 'auto' | 'screen' | 'physical';

function getKeyboardMode(): KeyboardMode {
  try {
    const mode = localStorage.getItem('kaelith:keyboard');
    if (mode === 'physical' || mode === 'screen') return mode;
  } catch { /* use the device default */ }
  return 'auto';
}

export function useKeyboardMode() {
  const [mode, setMode] = useState(getKeyboardMode);
  return [mode, (value: KeyboardMode) => {
    setMode(value);
    try {
      localStorage.setItem('kaelith:keyboard', value);
    } catch { /* changes still apply in the current puzzle */ }
  }] as const;
}
