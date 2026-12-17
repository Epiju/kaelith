import { useEffect, useState } from 'preact/hooks';

export function usePuzzleActivity() {
  const [nap, setNap] = useState(false);
  // two minutes without a touch: the phone has been put down, the screen may go to sleep as usual
  const [drowsy, setDrowsy] = useState(false);
  useEffect(() => {
    let last = Date.now();
    const poke = () => {
      last = Date.now();
      setNap(false);
      setDrowsy(false);
    };
    const id = window.setInterval(() => {
      const idle = Date.now() - last;
      if (idle > 40000) setNap(true);
      if (idle > 120000) setDrowsy(true);
    }, 4000);
    window.addEventListener('pointerdown', poke);
    window.addEventListener('keydown', poke);
    return () => {
      clearInterval(id);
      window.removeEventListener('pointerdown', poke);
      window.removeEventListener('keydown', poke);
    };
  }, []);

  // the screen stays awake while she thinks (not once the phone has been put down: the battery matters on a trip)
  useEffect(() => {
    if (drowsy) return;
    let lock: WakeLockSentinel | null = null;
    let alive = true;
    const ask = () => {
      if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
      navigator.wakeLock
        .request('screen')
        .then((l) => {
          if (alive) lock = l;
          else void l.release();
        })
        .catch(() => {});
    };
    ask();
    document.addEventListener('visibilitychange', ask);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', ask);
      lock?.release().catch(() => {});
    };
  }, [drowsy]);

  return nap;
}
