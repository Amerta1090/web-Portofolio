import { describe, expect, it } from "vitest";
import {
  type TafsirData,
  ayahLabel,
  denseNote,
  hitLine,
  nextHits,
  tafsirCaption,
  tafsirData,
} from "./tafsir";

describe("Tafsir exhibit — BM25 over the repository's passages", () => {
  it("ships four questions, three hits each, from the 1,896-passage corpus", () => {
    expect(tafsirData.passages).toBe(1896);
    expect(tafsirData.questions).toHaveLength(4);
    for (const question of tafsirData.questions) {
      expect(question.q.length).toBeGreaterThan(0);
      expect(question.hits).toHaveLength(3);
      for (const hit of question.hits) {
        expect(hit.sura.length).toBeGreaterThan(0);
        expect(hit.ayah[0]).toBeGreaterThan(0);
        expect(hit.ayah[1]).toBeGreaterThanOrEqual(hit.ayah[0]);
        expect(hit.body.length).toBeGreaterThan(0);
      }
      // Scores are ordered, because the panel prints them in that order.
      expect(question.hits[0].score).toBeGreaterThanOrEqual(question.hits[1].score);
      expect(question.hits[1].score).toBeGreaterThanOrEqual(question.hits[2].score);
    }
  });

  it("builds every printed line from the row it belongs to", () => {
    const question = tafsirData.questions[0];
    const hit = question.hits[0];
    const label = ayahLabel(hit);
    const line = hitLine(question, hit);

    expect(label).toBe(
      hit.ayah[0] === hit.ayah[1]
        ? `${hit.sura} ${hit.ayah[0]}`
        : `${hit.sura} ${hit.ayah[0]}–${hit.ayah[1]}`,
    );
    expect(line).toBe(`${label} · BM25 ${hit.score.toFixed(2)} · ${question.ms} ms`);
    expect(nextHits(question)).toContain(ayahLabel(question.hits[1]));
    expect(nextHits(question)).toContain(ayahLabel(question.hits[2]));
    expect(nextHits(question)).not.toContain(`${label} (`);
  });

  it("states what is not run, with the measured dimensions", () => {
    const { indexDim, queryDim } = tafsirData.dense;
    expect(tafsirData.dense.run).toBe(false);
    expect(denseNote()).toContain(String(indexDim));
    expect(denseNote()).toContain(String(queryDim));
    expect(denseNote()).toContain(tafsirData.dense.model);

    // If the artefacts ever disagree again, the sentence must say so.
    const mismatched: TafsirData = {
      ...tafsirData,
      dense: { ...tafsirData.dense, indexDim: 384, queryDim: 1024 },
    };
    expect(denseNote(mismatched)).toContain("384");
    expect(denseNote(mismatched)).toContain("1024");
    expect(denseNote(mismatched)).toContain("query encoder");
  });

  it("computes the caption from the data file, not from a typed sentence", () => {
    const caption = tafsirCaption();
    expect(caption).toContain("1,896 passages");
    expect(caption).toContain("BM25");
    expect(caption).toContain("dense half is not run");
    expect(caption).toContain("language-model key");

    const edited = tafsirCaption({ ...tafsirData, passages: 7 });
    expect(edited).toContain("7 passages");
    expect(edited).not.toContain("1,896");
  });
});
