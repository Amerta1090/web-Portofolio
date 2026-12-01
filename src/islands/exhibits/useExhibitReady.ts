/**
 * MOTION-27 — the shared gate between a flagship still and its instrument.
 *
 * The still is server-rendered by `FlagshipStage.astro`; the instrument renders
 * only after hydration, so the no-JS page keeps an image and numbers and never
 * shows a control that cannot work (Rule 4). `ready` is `false` on the server
 * and on the first client render, which is also what keeps React hydration
 * identical to the HTML Astro sent.
 */
import { useEffect, useRef, useState } from "react";

export function useExhibitReady<T extends HTMLElement>() {
  const [ready, setReady] = useState(false);
  const ref = useRef<T>(null);

  useEffect(() => {
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    // The still sits under the instrument; hide it from layout and the
    // accessibility tree once the real panel is drawn, or a screen reader
    // would read the caption twice.
    const figure = ref.current?.closest("[data-flagship-exhibit]");
    if (figure instanceof HTMLElement) figure.setAttribute("data-exhibit-live", "");
  }, [ready]);

  return { ready, ref };
}
