import { useLayoutEffect } from 'preact/hooks';

/** Native dialogs handle Escape themselves. Leave Enter to focused controls and forms. */
export function usePageKeys({ next, dismiss }: { next?: () => void; dismiss?: () => void }) {
  useLayoutEffect(() => {
    if (!next && !dismiss) return;
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return;
      const action = e.key === 'Escape' ? dismiss : e.key === 'Enter' ? next : undefined;
      if (!action) return;
      if (e.key === 'Enter' && e.target instanceof Element && e.target.closest('button, input, select, textarea, a, [contenteditable]')) return;
      e.preventDefault();
      if (!e.repeat) action();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [dismiss, next]);
}
