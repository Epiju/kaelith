import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';

/** Keep the page behind a reading sheet inert and return focus to its opener on close. */
export function SheetDialog({ titleId, onClose, children }: {
  titleId: string;
  onClose: () => void;
  children: ComponentChildren;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useLayoutEffect(() => {
    // Unfolding the drawing can replace the button that had focus.
    const el = dialog.current!;
    if (!el.contains(document.activeElement)) el.querySelector('h2')?.focus();
  });
  return (
    <dialog ref={dialog} class="sheet-wrap" aria-labelledby={titleId} onCancel={onClose}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      onKeyDown={e => {
        if (e.key !== 'Tab') return;
        // Cycle the current actions, including the ones revealed by unfolding.
        const buttons = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled'));
        const index = buttons.findIndex(button => button === document.activeElement);
        if (!buttons.length) return;
        e.preventDefault();
        const next = e.shiftKey ? (index <= 0 ? buttons.length - 1 : index - 1) : (index + 1) % buttons.length;
        buttons[next]!.focus();
      }}>
      {children}
    </dialog>
  );
}
