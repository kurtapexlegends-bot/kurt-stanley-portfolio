import { useEffect, type RefObject } from 'react';

/** Backdrop-click fallback for browsers lacking native `HTMLDialogElement.closedBy` (e.g. Safari). */
export function useDialogBackdropClose(
  dialogRef: RefObject<HTMLDialogElement | null>
): void {
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) {
      return;
    }

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };

    const onPointerUp = (e: PointerEvent) => {
      const shouldClose = pressedOutside && isOutside(e) && dialog.open;
      pressedOutside = false;
      if (shouldClose) {
        dialog.close();
      }
    };

    const onPointerCancel = () => {
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    dialog.addEventListener('pointercancel', onPointerCancel);

    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
      dialog.removeEventListener('pointercancel', onPointerCancel);
    };
  }, [dialogRef]);
}
