import { useLayoutEffect, useMemo, useRef } from 'preact/hooks';
import { LivingView } from '../scenes/LivingView.tsx';
import { curtainCall, type Home } from '../scenes/home.ts';

export function Encore({ home, onClose }: { home: Home; onClose: () => void }) {
  const room = useMemo(() => curtainCall(home), [home]);
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog class="encore" ref={dialog} aria-labelledby="encore-title" onCancel={onClose}>
      <h2 id="encore-title">Un dernier rappel</h2>
      <LivingView scene={room} start={2.8} interactive={false} />
      <button class="btn" type="button" onClick={onClose}>Retour aux souvenirs</button>
    </dialog>
  );
}
