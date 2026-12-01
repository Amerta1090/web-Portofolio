/**
 * MOTION-27 — Tafsir, operable: the assistant's sparse retrieval step, re-run
 * over its own passages. Four questions, the top passage with sura/ayah, BM25
 * score and retrieval time, plus the next two hits.
 *
 * The dense half and the generated answer are not run here; `tafsirCaption()`
 * says so with the dimensions measured in the exported data file.
 *
 * The outer box always renders (see `useExhibitReady`): `client:visible` needs a
 * box, and the panel appears only after mount so no control exists pre-JS.
 */
import { type ReactNode, useState } from "react";
import { groupThousands } from "../../lib/exhibits/format";
import { hitLine, nextHits, tafsirCaption, tafsirData } from "../../lib/exhibits/tafsir";
import { useExhibitReady } from "./useExhibitReady";

export default function TafsirExhibit() {
  const { ready, ref } = useExhibitReady<HTMLDivElement>();
  const [selected, setSelected] = useState(0);

  let panel: ReactNode = null;
  if (ready) {
    const question = tafsirData.questions[selected] ?? tafsirData.questions[0];
    const hit = question.hits[0];

    panel = (
      <div className="flex h-full flex-col justify-center gap-4 overflow-y-auto bg-surface-secondary px-[4vw] pb-10 pt-20 text-text-primary">
        <p className="max-w-[62ch] text-sm leading-relaxed text-text-secondary">
          The retrieval step of the assistant, re-run on its {groupThousands(tafsirData.passages)}{" "}
          tafsir passages with the app&rsquo;s own tokenizer. Pick a question:
        </p>

        <fieldset className="grid gap-1.5">
          <legend className="sr-only">Question</legend>
          {tafsirData.questions.map((item, i) => (
            <label key={item.q} className="flex items-start gap-2.5 text-sm text-text-primary">
              <input
                type="radio"
                name="tafsir-question"
                value={i}
                checked={selected === i}
                onChange={() => setSelected(i)}
                className="mt-1 accent-brand"
              />
              <span>{item.q}</span>
            </label>
          ))}
        </fieldset>

        <div className="grid gap-2 bg-surface-tertiary px-5 py-4" aria-live="polite">
          <p className="font-mono text-xs uppercase tracking-wide text-text-secondary">
            {hitLine(question, hit)}
          </p>
          <p className="font-medium">{hit.head}</p>
          <p className="max-w-[70ch] text-sm leading-relaxed text-text-secondary">{hit.body}</p>
          <p className="text-xs text-text-secondary">Next: {nextHits(question)}</p>
        </div>

        <p className="max-w-[64ch] text-sm leading-relaxed text-text-secondary">
          {tafsirCaption()}
        </p>
      </div>
    );
  }

  return (
    <div
      ref={ref}
      data-exhibit-panel=""
      className={ready ? "absolute inset-0" : "pointer-events-none absolute inset-0"}
    >
      {panel}
    </div>
  );
}
