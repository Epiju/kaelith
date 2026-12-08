/**
 * Offline and safe-keeping: the service worker that keeps the whole book on the phone, and the request that the
 * browser keep its save for good. A new version of the book is put in place only where nothing is lost: the title
 * screen before the book is opened, or the map.
 */
import { registerSW } from 'virtual:pwa-register';

let waiting: (() => void) | null = null;

export function installOffline() {
  if (!('serviceWorker' in navigator)) return;
  const update = registerSW({
    onNeedRefresh() {
      waiting = () => void update(true);
    },
  });
  // installed on the home screen, the book asks to keep its save for good (Safari grants it to home-screen apps)
  const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone;
  if (standalone) void navigator.storage?.persist?.().catch(() => {});
}

/** If a new version is waiting, put it in place now (the page reloads where it is). */
export function applyWaitingUpdate() {
  const w = waiting;
  waiting = null;
  w?.();
}
