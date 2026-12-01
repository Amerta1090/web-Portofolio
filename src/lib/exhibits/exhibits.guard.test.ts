/**
 * MOTION-27 — source guards for the operable exhibits.
 *
 * Two properties are easy to break silently and expensive to notice:
 *
 * 1. **The still is the no-JS state.** `FlagshipStage.astro` must keep the server
 *    image + caption and then the island; if the island came first, a visitor
 *    without JavaScript would see an empty box where a screenshot used to be.
 * 2. **The data files are island-only.** `data/exhibits/ijo.json` is 20 KB; the
 *    budget only holds while nothing server-side imports it. A single import
 *    from a page or a `src/lib` module that a page loads would move it into the
 *    initial payload of every route that touches the module.
 *
 * These are textual guards on purpose: importing the island modules here would
 * boot React and the JSON, which is exactly what the guard asserts nobody does.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(__dirname, "../../..");
const stagePath = join(root, "src/components/organisms/FlagshipStage.astro");

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (/\.(astro|tsx?|mdx)$/.test(entry)) out.push(path);
  }
  return out;
}

const sourceFiles = walk(join(root, "src"));

describe("FlagshipStage keeps the no-JS still before the instrument", () => {
  const source = readFileSync(stagePath, "utf-8");

  it("renders the still markup and all three islands", () => {
    expect(source).toContain("data-exhibit-still");
    const islands = source.match(/<[A-Z]\w+Exhibit client:visible \/>/g) ?? [];
    expect(islands).toHaveLength(3);
    expect(source).toContain('item.exhibit === "tafsir"');
    expect(source).toContain('item.exhibit === "red-devil"');
    expect(source).toContain('item.exhibit === "ijo"');
  });

  it("puts the still before the islands in the markup", () => {
    const still = source.indexOf("data-exhibit-still");
    const firstIsland = source.indexOf("client:visible");
    expect(still).toBeGreaterThan(-1);
    expect(firstIsland).toBeGreaterThan(still);
  });

  it("hides the still only once an instrument is live", () => {
    expect(source).toContain("[data-exhibit-live] .flagship-still");
    expect(source).toContain("display: none");
  });

  it("gates the instruments behind the desktop stage", () => {
    // The islands live inside `.flagship-stage`, which is display:none below
    // 1100px and without JS; the stack keeps the still there.
    const stage = source.slice(source.indexOf('class="flagship-right"'));
    expect(stage).toContain("client:visible");
    const stack = source.slice(source.indexOf('class="flagship-stack"'));
    expect(stack).not.toContain("client:visible");
  });
});

describe("the exhibit data is reachable only through the islands", () => {
  const importers = sourceFiles.filter((file) => {
    if (file === stagePath) return false;
    const text = readFileSync(file, "utf-8");
    return /from\s+["'][^"']*lib\/exhibits\//.test(text) || /data\/exhibits\//.test(text);
  });

  it("is imported by src/lib/exhibits and src/islands/exhibits only", () => {
    const allowed = importers.filter((file) => {
      const rel = relative(root, file).replaceAll("\\", "/");
      return rel.startsWith("src/lib/exhibits/") || rel.startsWith("src/islands/exhibits/");
    });
    expect(importers).toEqual(allowed);
  });

  it("does not import the data layer into an island", () => {
    for (const file of importers) {
      const rel = relative(root, file).replaceAll("\\", "/");
      if (!rel.startsWith("src/islands/exhibits/")) continue;
      expect(readFileSync(file, "utf-8")).not.toMatch(/lib\/(facts|projects|case-studies)/);
    }
  });
});
