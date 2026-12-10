import { useEffect, type RefObject } from 'react';

const POPOVER_OPEN_EVENT = 'cad:popover-open';

export function notifyPopoverOpened(id: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<string>(POPOVER_OPEN_EVENT, { detail: id }));
}

/**
 * Coordina popovers para que solo exista uno abierto a la vez y se cierren
 * automáticamente al hacer clic/tap fuera del contenedor o al presionar Escape.
 */
export function useDismissiblePopover(
  id: string,
  isOpen: boolean,
  onClose: () => void,
  containerRef: RefObject<HTMLElement | null>
): void {
  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;
    notifyPopoverOpened(id);

    const onPointerDown = (e: PointerEvent) => {
      const el = containerRef.current;
      if (el && !el.contains(e.target as Node)) {
        onClose();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    const onOtherOpen = (ev: Event) => {
      const otherId = (ev as CustomEvent<string>).detail;
      if (otherId && otherId !== id) {
        onClose();
      }
    };

    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener(POPOVER_OPEN_EVENT, onOtherOpen);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(POPOVER_OPEN_EVENT, onOtherOpen);
    };
  }, [id, isOpen, onClose, containerRef]);
}
