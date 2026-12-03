import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { Project } from "../types/projects";
import {
  buildProjectEvidence,
  hasServedProjectImage,
  parseProjectHighlights,
  parseProjectPeriod,
} from "./project-detail";

const raw = JSON.parse(readFileSync(resolve(process.cwd(), "data/projects.json"), "utf-8")) as {
  projects: Project[];
};
const projects = raw.projects;

describe("parseProjectPeriod", () => {
  it("parses a multi-month range with inclusive month count", () => {
    const p = parseProjectPeriod("Sep 2024 – Jan 2025");
    expect(p.startIndex).toBe(2024 * 12 + 8);
    expect(p.endIndex).toBe(2025 * 12 + 0);
    expect(p.durationMonths).toBe(5);
    expect(p.durationLabel).toBe("5 mo");
    expect(p.isPresent).toBe(false);
  });

  it("parses a single-month project", () => {
    const p = parseProjectPeriod("Mar 2026 – Mar 2026");
    expect(p.durationMonths).toBe(1);
    expect(p.durationLabel).toBe("1 mo");
  });

  it("parses an active Present project deterministically using presentIndex", () => {
    const p = parseProjectPeriod("Jun 2026 – Present", 2026 * 12 + 5);
    expect(p.isPresent).toBe(true);
    expect(p.endIndex).toBe(2026 * 12 + 5);
    expect(p.durationLabel).toBe("Active");
  });

  it("parses every period in data/projects.json without null indices", () => {
    for (const project of projects) {
      const parsed = parseProjectPeriod(project.period, 2026 * 12 + 5);
      expect(parsed.startIndex, project.title).not.toBeNull();
      expect(parsed.endIndex, project.title).not.toBeNull();
    }
  });
});

describe("buildProjectEvidence", () => {
  it("selects image only for SVG or raster with responsive WebP variants", () => {
    const served = projects.filter(hasServedProjectImage);
    // Tafsir (SVG), Red Devil, IJO PLIS, NyatetDuwit, Retro Game (WebP variants).
    // Sudoku has a 1.85 MB PNG with no WebP variants and stays unserved (ASSETS.md §15.2).
    expect(served.map((p) => p.title)).toEqual([
      "Retro Game-Inspired Portfolio Website",
      "NyatetDuwit — Offline-First Personal Finance PWA",
      "IJO PLIS — IHSG & USD/IDR Forecasting Platform",
      "Red Devil Dynamics — AI Goal Timing Predictor for Manchester United",
      "AI Quranic Tafsir Assistant: Hybrid Sparse-Dense Retrieval & RAG",
    ]);
  });

  it("produces a valid evidence model with bounded timeline fractions for all 22 projects", () => {
    expect(projects.length).toBe(22);
    for (const project of projects) {
      const ev = buildProjectEvidence(project, projects);
      expect(ev.timeline.startFrac).toBeGreaterThanOrEqual(0);
      expect(ev.timeline.startFrac).toBeLessThanOrEqual(1);
      expect(ev.timeline.endFrac).toBeGreaterThanOrEqual(ev.timeline.startFrac);
      expect(ev.timeline.endFrac).toBeLessThanOrEqual(1);
      expect(ev.skills.length).toBeGreaterThan(0);
      expect(ev.categoryColorVar).toMatch(/^--color-data-/);
      if (ev.kind === "image") {
        expect(ev.image?.src).toBeTruthy();
      } else {
        expect(ev.image).toBeNull();
      }
      // Never invent a headline figure: must match flagship_figure verbatim or be null.
      expect(ev.headlineFigure).toEqual(project.flagship_figure ?? null);
    }
  });
});

describe("parseProjectHighlights", () => {
  it("splits TreeMake labelled parts into structured items", () => {
    const treemake = projects.find((p) => p.title.startsWith("TreeMake"));
    if (!treemake) throw new Error("TreeMake project missing");
    const parsed = parseProjectHighlights(treemake.description);
    expect(parsed.structured).toBe(true);
    expect(parsed.lead).toContain("boilerplate friction");
    expect(parsed.items.map((i) => i.label)).toEqual([
      "Logic & Parsing",
      "System Integration",
      "Efficiency Gain",
    ]);
  });

  it("splits numbered Key Features / Key Contributions and trailing Components Used", () => {
    const coop = projects.find((p) => p.title.includes("Chicken Coop"));
    if (!coop) throw new Error("Chicken Coop project missing");
    const parsed = parseProjectHighlights(coop.description);
    expect(parsed.structured).toBe(true);
    expect(parsed.sectionLabel).toBe("Key Features");
    expect(parsed.items.map((i) => i.label)).toEqual([
      "Real-time Monitoring",
      "Automated Climate Control",
      "Power Management",
    ]);
    expect(parsed.trailingLabelled?.label).toBe("Components Used");
    expect(parsed.trailingLabelled?.body).toContain("ESP8266");
  });

  it("splits Retro Game semicolon highlights while preserving closing sentence", () => {
    const retro = projects.find((p) => p.title.startsWith("Retro Game"));
    if (!retro) throw new Error("Retro Game project missing");
    const parsed = parseProjectHighlights(retro.description);
    expect(parsed.structured).toBe(true);
    expect(parsed.sectionLabel).toBe("Key highlights");
    expect(parsed.items.length).toBe(8);
    expect(parsed.closing).toContain("The goal of this project");
  });

  it("keeps plain prose unstructured without inventing labels", () => {
    const sweetlife = projects.find((p) => p.title.startsWith("SweetLife"));
    if (!sweetlife) throw new Error("SweetLife project missing");
    const parsed = parseProjectHighlights(sweetlife.description);
    expect(parsed.structured).toBe(false);
    expect(parsed.items).toEqual([]);
    expect(parsed.lead).toBe(sweetlife.description);
  });

  it("preserves all meaningful words across all 22 projects (lossless split)", () => {
    const tokenize = (s: string) =>
      s
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim()
        .split(/\s+/)
        .filter((w) => w.length > 2 && !/^\d+$/.test(w));

    for (const project of projects) {
      const parsed = parseProjectHighlights(project.description);
      const rebuilt = [
        parsed.lead,
        parsed.sectionLabel ?? "",
        ...parsed.items.flatMap((i) => [i.label ?? "", i.body]),
        parsed.trailingLabelled?.label ?? "",
        parsed.trailingLabelled?.body ?? "",
        parsed.closing ?? "",
      ].join(" ");

      expect(tokenize(rebuilt), project.title).toEqual(tokenize(project.description));
    }
  });
});
