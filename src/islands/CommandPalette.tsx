import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    __COMMAND_PALETTE_READY?: boolean;
  }
}

export const PALETTE_OPEN_EVENT = "opencode:palette";

const LazyCommandPaletteDialog = lazy(() => import("./CommandPaletteDialog"));

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const prevFocusRef = useRef<HTMLElement | null>(null);

  const handleClose = useCallback(() => {
    setOpen(false);
    prevFocusRef.current?.focus?.();
    prevFocusRef.current = null;
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((wasOpen) => {
          if (!wasOpen) prevFocusRef.current = document.activeElement as HTMLElement | null;
          else {
            prevFocusRef.current?.focus?.();
            prevFocusRef.current = null;
          }
          return !wasOpen;
        });
      }
    };
    const onOpenEvent = () => {
      prevFocusRef.current = document.activeElement as HTMLElement | null;
      setOpen(true);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(PALETTE_OPEN_EVENT, onOpenEvent);
    if (typeof window !== "undefined") window.__COMMAND_PALETTE_READY = true;
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(PALETTE_OPEN_EVENT, onOpenEvent);
    };
  }, []);

  if (!open) return null;
  return (
    <Suspense fallback={null}>
      <LazyCommandPaletteDialog onClose={handleClose} />
    </Suspense>
  );
}
