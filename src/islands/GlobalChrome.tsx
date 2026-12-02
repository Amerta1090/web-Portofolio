import { Toaster } from "sonner";
import AssistantBot from "./AssistantBot";
import CommandPalette from "./CommandPalette";

/**
 * Composite island: global chrome — sonner Toaster, assistant FAB, and command
 * palette — as ONE React root per page.
 * (MOTION-13 removed CustomCursor from GlobalChrome and AmbientScene from BaseLayout.)
 */
export default function GlobalChrome() {
  return (
    <>
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: "var(--color-surface-secondary)",
            color: "var(--color-text-primary)",
            border: "1px solid var(--color-border)",
            boxShadow: "var(--shadow-3)",
          },
        }}
      />
      <AssistantBot />
      <CommandPalette />
    </>
  );
}
