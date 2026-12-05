import { useEffect, type RefObject } from 'react';
import { prefersReducedMotion } from './useMediaQuery';

/**
 * Drives a native <dialog> as a modal: showModal() gives focus trapping, an inert
 * page behind it and Escape handling; closing returns focus to the opener.
 * Adds data-state="opening|open|closing" for CSS transitions.
 */
export function useDialog(ref: RefObject<HTMLDialogElement | null>, open: boolean, onClose: () => void) {
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.dataset.state = 'opening';
      dialog.showModal();
      // Start on the element marked data-autofocus (usually the title) so phones don't pop the keyboard.
      dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
      const frame = requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          dialog.dataset.state = 'open';
        }),
      );
      return () => cancelAnimationFrame(frame);
    }
    if (!open && dialog.open) {
      dialog.dataset.state = 'closing';
      const timer = window.setTimeout(
        () => {
          dialog.close();
          dialog.dataset.state = 'closed';
        },
        prefersReducedMotion() ? 0 : 260,
      );
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [open, ref]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const onCancel = (event: Event) => {
      event.preventDefault();
      onClose();
    };
    // A click whose target is the <dialog> itself landed outside the panel (on the dimmed area).
    const onClick = (event: MouseEvent) => {
      if (event.target === dialog) onClose();
    };
    dialog.addEventListener('cancel', onCancel);
    dialog.addEventListener('click', onClick);
    return () => {
      dialog.removeEventListener('cancel', onCancel);
      dialog.removeEventListener('click', onClick);
    };
  }, [onClose, ref]);
}
