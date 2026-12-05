import { MessageSquare, X } from "lucide-react";
import { Suspense, lazy, useCallback, useState } from "react";

const LazyAssistantBotDrawer = lazy(() => import("./AssistantBotDrawer"));

export default function AssistantBot() {
  const [open, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);

  const toggle = () => {
    setHasOpened(true);
    setOpen((v) => !v);
  };

  const handleClose = useCallback(() => setOpen(false), []);

  return (
    <>
      <button
        type="button"
        aria-label={open ? "Tutup assistant" : "Buka assistant detAIministic"}
        onClick={toggle}
        className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-[9997] flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-brand text-on-brand ring-2 ring-bg-primary shadow-lg shadow-black/40 transition-transform hover:scale-105 active:scale-95"
      >
        {open ? <X className="h-6 w-6" /> : <MessageSquare className="h-6 w-6" />}
      </button>

      {hasOpened && (
        <Suspense fallback={null}>
          <LazyAssistantBotDrawer open={open} onClose={handleClose} />
        </Suspense>
      )}
    </>
  );
}
