/**
 * MOTION-27 — the Tafsir exhibit: the assistant's sparse retrieval step re-run
 * over the repository's own passages.
 *
 * `scripts/build-exhibits.py` builds `rank_bm25.BM25Okapi` over the `text`
 * column of `clean_dataset.csv` with the app's tokenizer (`text.lower().split()`)
 * and stores the top three passages for four questions. This page never calls a
 * model and never generates an answer: the dense half and the generated answer
 * are not run, and the caption says so with the measured dimensions.
 *
 * MOTION-20 recorded a 1024-d query encoder against a 384-d passage index. The
 * script measures both ends now (`dense.queryDim`, `dense.indexDim`) and the
 * caption branches on the measurement instead of repeating the old finding.
 */
import data from "../../../data/exhibits/tafsir.json";
import { groupThousands } from "./format";

export interface TafsirHit {
  sura: string;
  ayah: [number, number];
  score: number;
  head: string;
  body: string;
}

export interface TafsirQuestion {
  q: string;
  ms: number;
  hits: TafsirHit[];
}

export interface TafsirData {
  passages: number;
  tokenizer: string;
  dense: {
    run: boolean;
    model: string;
    indexDim: number;
    queryDim: number;
  };
  questions: TafsirQuestion[];
}

export const tafsirData = data as unknown as TafsirData;

/** "Al-Baqarah 183–184" (one ayah prints once, a range prints both). */
export function ayahLabel(hit: TafsirHit): string {
  const [from, to] = hit.ayah;
  return `${hit.sura} ${from}${to !== from ? `–${to}` : ""}`;
}

/** "Al-Baqarah 183–184 · BM25 22.01 · 12.5 ms" — every number from the row. */
export function hitLine(question: TafsirQuestion, hit: TafsirHit): string {
  return `${ayahLabel(hit)} · BM25 ${hit.score.toFixed(2)} · ${question.ms} ms`;
}

/** The next two hits, as the panel's "Next:" line. */
export function nextHits(question: TafsirQuestion): string {
  return question.hits
    .slice(1)
    .map((hit) => `${ayahLabel(hit)} (${hit.score.toFixed(2)})`)
    .join(", ");
}

/**
 * What is not run, stated from the measured artefacts. If the saved index and
 * the query encoder disagree, the sentence names the mismatch (the MOTION-20
 * finding); if they agree, it says so and names the real limit (no encoder
 * weights and no language-model key on this page).
 */
export function denseNote(source: TafsirData = tafsirData): string {
  const { indexDim, queryDim, model } = source.dense;
  if (indexDim !== queryDim) {
    return `the saved passage index is ${indexDim}-d while the ${model} query encoder returns ${queryDim}-d`;
  }
  return `the saved index and the ${model} query encoder are both ${indexDim}-d, but loading the encoder is not part of this page`;
}

/** The caption under the passage panel, computed from the data file. */
export function tafsirCaption(source: TafsirData = tafsirData): string {
  return `Sparse half only: BM25 over ${groupThousands(source.passages)} passages with the app's own tokenizer. The dense half is not run here — ${denseNote(source)} — and neither is the generated answer, which needs a language-model key.`;
}
