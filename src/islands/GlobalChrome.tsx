import AssistantBot from "./AssistantBot";
import CommandPalette from "./CommandPalette";

/**
 * Composite island: global chrome — assistant FAB and command palette —
 * as ONE React root per page.
 * (MOTION-13 removed CustomCursor and AmbientScene; dead sonner Toaster removed.)
 */
export default function GlobalChrome() {
  return (
    <>
      <AssistantBot />
      <CommandPalette />
    </>
  );
}
