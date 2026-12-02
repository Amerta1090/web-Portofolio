/**
 * MOTION-13 — Ambient decoration audit & reduced-motion source guard.
 *
 * Locks in the keep/remove decisions from MOTION-13 so removed ambient effects
 * and the global `0.01ms` reduced-motion kill cannot silently creep back in.
 */

import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const read = (rel: string) => readFileSync(join(root, rel), "utf-8");
const stripComments = (src: string) =>
  src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");

describe("MOTION-13 — ambient decoration audit", () => {
  it("BaseLayout does not mount AmbientScene, noise overlay, or dead glow-warmth script", () => {
    const layout = stripComments(read("src/layouts/BaseLayout.astro"));
    expect(layout).not.toMatch(/AmbientScene/);
    expect(layout).not.toMatch(/--noise-image/);
    expect(layout).not.toMatch(/--glow-warmth/);
    expect(existsSync(join(root, "src/islands/AmbientScene.tsx"))).toBe(false);
    expect(existsSync(join(root, "src/islands/SceneContent.tsx"))).toBe(false);
  });

  it("GlobalChrome does not mount CustomCursor and its files are deleted", () => {
    const chrome = stripComments(read("src/islands/GlobalChrome.tsx"));
    expect(chrome).not.toMatch(/CustomCursor/);
    expect(existsSync(join(root, "src/islands/CustomCursor.tsx"))).toBe(false);
  });

  it("LanguageNebula has no infinite decorative loops and no Math.random()", () => {
    const nebula = stripComments(read("src/islands/LanguageNebula.tsx"));
    expect(nebula).not.toMatch(/repeat:\s*Infinity/);
    expect(nebula).not.toMatch(/Math\.random\s*\(/);
  });

  it("global.css replaces the 0.01ms duration kill with explicit animation: none", () => {
    const css = read("src/styles/global.css");
    const cssNoComments = css.replace(/\/\*[\s\S]*?\*\//g, "");

    expect(cssNoComments).not.toMatch(/animation-duration:\s*0\.01ms/);
    expect(cssNoComments).not.toMatch(/transition-duration:\s*0\.01ms/);
    expect(cssNoComments).not.toMatch(/\.custom-cursor/);
    expect(cssNoComments).not.toMatch(/body::after/);

    const rmIdx = cssNoComments.indexOf("@media (prefers-reduced-motion: reduce)");
    expect(rmIdx).toBeGreaterThan(-1);
    const rmBlock = cssNoComments.slice(rmIdx);
    expect(rmBlock).toMatch(/scroll-behavior:\s*auto\s*!important/);
    expect(rmBlock).toMatch(/\.skeleton-shimmer::after/);
    expect(rmBlock).toMatch(/\.animate-fadeIn/);
    expect(rmBlock).toMatch(/\.animate-pulse/);
    expect(rmBlock).toMatch(/\.animate-bounce/);
    expect(rmBlock).toMatch(/\.animate-spin/);
    expect(rmBlock).toMatch(/animation:\s*none\s*!important/);
  });

  it("theme.css does not keep the dead --glow-warmth token", () => {
    const theme = read("src/styles/theme.css");
    expect(theme).not.toMatch(/--glow-warmth/);
  });
});
