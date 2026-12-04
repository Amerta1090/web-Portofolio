/**
 * MOTION-22 — Token-sync guard and unit tests for `/design`.
 *
 * Fails if any documented colour, type, spacing, layout, motion, or budget
 * token drifts from the shipped stylesheets/config, or if `src/pages/design.astro`
 * hardcodes literal token values instead of reading them via `buildDesignSpec()`.
 */

import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  buildDesignSpec,
  contrastRatio,
  hexToOklch,
  parseCssBlocks,
  parseCssDeclarations,
  parseCubicBezier,
  wcagGrade,
} from "./design-tokens";
import { distance, duration, stagger } from "./motion";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const themeCss = readFileSync(join(ROOT, "src", "styles", "theme.css"), "utf-8");
const globalCss = readFileSync(join(ROOT, "src", "styles", "global.css"), "utf-8");
const designPage = readFileSync(join(ROOT, "src", "pages", "design.astro"), "utf-8");

const themeBlocks = parseCssBlocks(themeCss);
const lightDecls = parseCssDeclarations(themeBlocks.get(".light") ?? "");
const darkDecls = parseCssDeclarations(themeBlocks.get(".dark") ?? "");
const rootDecls = parseCssDeclarations(parseCssBlocks(globalCss).get(":root") ?? "");

const spec = buildDesignSpec();

describe("design-tokens — colour math (WCAG 2.1 + OKLCH)", () => {
  it("computes exact WCAG 2.1 contrast ratios for known pairs", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBe(21);
    expect(contrastRatio("#dafa9c", "#0f0f0f")).toBeCloseTo(16.55, 1);
    expect(contrastRatio("#3f5410", "#f2f2ee")).toBeCloseTo(7.52, 1);
    expect(contrastRatio("#0f0f0f", "#0f0f0f")).toBe(1);
  });

  it("assigns WCAG grades accurately", () => {
    expect(wcagGrade(7.52)).toBe("AAA");
    expect(wcagGrade(4.5)).toBe("AA");
    expect(wcagGrade(3.1)).toBe("AA Large");
    expect(wcagGrade(1.35)).toBe("Decorative");
  });

  it("converts sRGB hex to OKLCH within expected bounds", () => {
    const lime = hexToOklch("#dafa9c");
    expect(lime.l).toBeCloseTo(94.1, 0);
    expect(lime.c).toBeCloseTo(0.124, 2);
    expect(lime.h).toBeCloseTo(124.1, 0);

    const black = hexToOklch("#000000");
    expect(black.l).toBe(0);
    expect(black.c).toBe(0);

    const white = hexToOklch("#ffffff");
    expect(white.l).toBe(100);
    expect(white.c).toBe(0);
  });

  it("parses cubic-bezier tuples accurately", () => {
    expect(parseCubicBezier("cubic-bezier(0.22, 1, 0.36, 1)")).toEqual([0.22, 1, 0.36, 1]);
    expect(parseCubicBezier("cubic-bezier(0.34, 1.56, 0.64, 1)")).toEqual([0.34, 1.56, 0.64, 1]);
  });
});

describe("design-tokens — stylesheet sync guard (M22.3)", () => {
  it("keeps every documented dark and light swatch identical to src/styles/theme.css", () => {
    expect(spec.palette.dark.length).toBeGreaterThanOrEqual(15);
    expect(spec.palette.light.length).toBe(spec.palette.dark.length);

    for (const swatch of spec.palette.dark) {
      const name = swatch.token.replace(/^--/, "");
      expect(swatch.hex, `dark ${swatch.token}`).toBe(darkDecls.get(name));
      expect(swatch.rgb, `dark ${swatch.token}-rgb`).toBe(darkDecls.get(`${name}-rgb`));
    }

    for (const swatch of spec.palette.light) {
      const name = swatch.token.replace(/^--/, "");
      expect(swatch.hex, `light ${swatch.token}`).toBe(lightDecls.get(name));
      expect(swatch.rgb, `light ${swatch.token}-rgb`).toBe(lightDecls.get(`${name}-rgb`));
    }
  });

  it("keeps every documented type, spacing, layout, and motion token identical to src/styles/global.css", () => {
    for (const step of spec.typography.scale) {
      const name = step.token.replace(/^--/, "");
      expect(step.rawValue, step.token).toBe(rootDecls.get(name));
      expect(step.minPx).toBeGreaterThan(0);
      expect(step.maxPx).toBeGreaterThanOrEqual(step.minPx);
      expect(step.ratioToBody).toBeGreaterThan(1);
    }

    for (const step of spec.spacing.steps) {
      const name = step.token.replace(/^--/, "");
      expect(step.value, step.token).toBe(rootDecls.get(name));
      expect(step.px).toBeGreaterThan(0);
    }

    for (const item of spec.spacing.layouts) {
      const name = item.token.replace(/^--/, "");
      expect(item.value, item.token).toBe(rootDecls.get(name));
    }

    for (const dur of spec.motion.cssDurations) {
      const name = dur.token.replace(/^--/, "");
      expect(dur.value, dur.token).toBe(rootDecls.get(name));
    }

    for (const ease of spec.motion.cssEasings) {
      const name = ease.token.replace(/^--/, "");
      expect(ease.value, ease.token).toBe(rootDecls.get(name));
    }
  });

  it("keeps JS motion scale in sync with src/lib/motion.ts", () => {
    for (const d of spec.motion.jsScale.durations) {
      expect(d.seconds).toBe(duration[d.name as keyof typeof duration]);
    }
    for (const s of spec.motion.jsScale.staggers) {
      expect(s.seconds).toBe(stagger[s.name as keyof typeof stagger]);
    }
    for (const dist of spec.motion.jsScale.distances) {
      expect(dist.px).toBe(distance[dist.name as keyof typeof distance]);
    }
  });

  it("reads real webfont files and asset families from disk", () => {
    expect(spec.typography.fontFaces.length).toBeGreaterThanOrEqual(2);
    expect(spec.typography.totalFontBytes).toBeGreaterThan(10_000);
    expect(spec.assets.families.length).toBeGreaterThanOrEqual(5);
    for (const family of spec.assets.families) {
      expect(family.files, `${family.directory} should contain files`).toBeGreaterThan(0);
      expect(family.bytes, `${family.directory} should be non-empty`).toBeGreaterThan(0);
    }
    expect(spec.budget.bundleJsGzipBytes).toBeGreaterThan(0);
  });
});

describe("src/pages/design.astro — zero hand-typed tokens & reduced motion", () => {
  it("derives all tokens from buildDesignSpec() with no hardcoded hex, clamp, or bezier literals", () => {
    expect(designPage).toContain('from "../lib/design-tokens"');
    expect(designPage).toContain("buildDesignSpec()");

    // Strip HTML/JS comments before checking for hardcoded token literals
    const noComments = designPage.replace(/\/\*[\s\S]*?\*\//g, "").replace(/<!--[\s\S]*?-->/g, "");

    expect(noComments).not.toMatch(/#[0-9a-f]{6}\b/i);
    expect(noComments).not.toMatch(/cubic-bezier\(\s*[\d.-]/i);
    expect(noComments).not.toMatch(/clamp\(\s*[\d.]/i);
  });

  it("ships zero client islands and disables motion under prefers-reduced-motion", () => {
    expect(designPage).not.toMatch(/client:(load|idle|visible|media|only)/);
    expect(designPage).toContain("@media (prefers-reduced-motion: reduce)");
    expect(designPage).toContain("transition: none !important;");
    expect(designPage).toContain("animation: none !important;");
  });

  it("documents all five required design theory principles (M22.2)", () => {
    expect(designPage).toContain("Chunking");
    expect(designPage).toContain("Visual hierarchy");
    expect(designPage).toContain("60 / 30 / 10");
    expect(designPage).toContain("Von Restorff");
    expect(designPage).toContain("Doherty threshold");
  });
});
