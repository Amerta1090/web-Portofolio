import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

/**
 * `/work/<slug>` (was `/projects/<slug>` before MOTION-18) is the project route, and
 * until now **no e2e spec visited it at all** (`rg -n "goto\\('/projects/" e2e/`
 * → 0 hits). That is why a dead control lived there for so long: the unit suite
 * cannot import an Astro page, and the browser suite never went there. The
 * feature tests all passed the entire time because none of them looked.
 *
 * The unit guard (`src/lib/projects-detail.dead-control.test.ts`) reads the page
 * source. That catches the section coming *back*, but it cannot prove what the
 * server actually renders — and PRD §12 AC #12 is phrased about "tombol mati di
 * markup SSR". This spec closes that gap by asserting against the built output.
 */

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const raw = JSON.parse(readFileSync(resolve(root, "data/projects.json"), "utf-8")) as {
  projects?: Array<{ title: string; media?: string[]; case_study?: string }>;
  [key: string]: unknown;
};
const projects = raw.projects ?? [];

/** Must mirror `legacyProjectSlug()` / `workSlug()` in `src/lib/routes.ts` exactly. */
const slugify = (title: string): string => title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const workSlug = (p: { title: string; case_study?: string }) => p.case_study ?? slugify(p.title);

// The 4 projects that used to render the dead "Gallery" tiles.
const withMedia = projects.filter((p) => Array.isArray(p.media) && p.media.length > 0);

test.describe("project detail dead media control", () => {
  test("the premise still holds: some projects declare media", () => {
    // Positive control. Without it, emptying `media` in the data would make
    // every assertion below vacuously true and the spec would pass while
    // testing nothing — the lesson from PRD sprint 0, where a fallback that was
    // too permissive let a broken data fetch look healthy.
    expect(withMedia.length).toBeGreaterThan(0);
  });

  for (const project of withMedia) {
    test(`/work/${workSlug(project)} has no dead lightbox control`, async ({ page }) => {
      // MOTION-18: project pages live at /work/<slug> (was /projects/<slug>).
      const response = await page.goto(`/work/${workSlug(project)}`);

      // Proves we landed on this project's page and not a redirect or 404.
      expect(response?.status()).toBe(200);
      if (project.case_study) await expect(page.locator("h1")).not.toBeEmpty();
      else await expect(page.locator("h1")).toContainText(project.title);

      // The dead control itself: a photo tile whose click resolved to nothing.
      await expect(page.locator("[data-lightbox]")).toHaveCount(0);

      // And the section that framed it. `media` is a list of labels
      // ("Prototype", "monitoring_accuracy.png") whose files are not in
      // `public/`, so the honest state is no gallery at all.
      await expect(page.getByRole("heading", { name: "Gallery" })).toHaveCount(0);
      await expect(page.locator("article")).not.toContainText("Gallery");
    });
  }
});

test.describe("MOTION-15: evidence-first project detail pages", () => {
  for (const vp of [
    { name: "1440", width: 1440, height: 900 },
    { name: "375", width: 375, height: 812 },
  ]) {
    test(`all 22 detail pages show evidence above the fold and stay within reading measure at ${vp.name}px`, async ({
      page,
    }) => {
      expect(projects.length).toBeGreaterThanOrEqual(22);
      await page.setViewportSize({ width: vp.width, height: vp.height });

      for (const project of projects) {
        const slug = workSlug(project);
        const res = await page.goto(`/work/${slug}`, { waitUntil: "load" });
        expect(res?.status(), `/work/${slug}`).toBe(200);

        const metrics = await page.evaluate((vh) => {
          const article = document.querySelector("article");
          const ev = article?.querySelector("[data-project-evidence]");
          const evRect = ev?.getBoundingClientRect();
          const evVisible = evRect ? Math.min(evRect.bottom, vh) - Math.max(evRect.top, 0) : 0;

          const paragraphs = Array.from(article?.querySelectorAll("p, dd, li") ?? []).map((el) => ({
            width: Math.round(el.getBoundingClientRect().width),
            textLen: (el.textContent ?? "").trim().length,
          }));
          const maxPWidth = paragraphs
            .filter((x) => x.textLen > 100)
            .reduce((m, x) => Math.max(m, x.width), 0);

          const overflow =
            document.documentElement.scrollWidth - document.documentElement.clientWidth;
          return {
            hasEvidence: Boolean(ev),
            evVisible: Math.round(evVisible),
            maxPWidth,
            overflow,
          };
        }, vp.height);

        expect(metrics.hasEvidence, `/work/${slug} @${vp.width} renders evidence block`).toBe(true);
        expect(
          metrics.evVisible,
          `/work/${slug} @${vp.width} evidence visible above fold`,
        ).toBeGreaterThanOrEqual(60);
        expect(
          metrics.maxPWidth,
          `/work/${slug} @${vp.width} prose stays within 65ch reading measure`,
        ).toBeLessThanOrEqual(680);
        expect(
          metrics.overflow,
          `/work/${slug} @${vp.width} has no horizontal overflow`,
        ).toBeLessThanOrEqual(0);
      }
    });
  }

  test("splits highlights into structured lists only where source text has labelled parts", async ({
    page,
  }) => {
    await page.goto("/work/treemake-cli-project-scaffolding-tool");
    const treemakeStructured = page.locator('[data-highlights-structured="true"]');
    await expect(treemakeStructured).toBeVisible();
    await expect(treemakeStructured.locator("dt")).toHaveText([
      "Logic & Parsing",
      "System Integration",
      "Efficiency Gain",
    ]);

    await page.goto("/work/automated-chicken-coop-environment-controller");
    await expect(page.locator('[data-highlights-structured="true"] dt')).toHaveCount(3);
    await expect(page.locator("#highlights")).toContainText("Components Used");

    await page.goto(
      "/work/sweetlife-mobile-app-ai-powered-wellness-diabetes-friendly-lifestyle-companion",
    );
    await expect(page.locator('[data-highlights-structured="false"]')).toBeVisible();
  });

  test("applies MOTION-12 + MOTION-25 display hierarchy and wide numerals", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/work/treemake-cli-project-scaffolding-tool");
    await page.evaluate(() => document.fonts.ready);

    const h1Styles = await page.locator("h1").evaluate((el) => {
      const s = getComputedStyle(el);
      return {
        fontFamily: s.fontFamily,
        fontSize: Number.parseFloat(s.fontSize),
        letterSpacing: Number.parseFloat(s.letterSpacing),
      };
    });
    expect(h1Styles.fontFamily).toContain("Archivo");
    expect(h1Styles.fontSize).toBeGreaterThanOrEqual(48);
    expect(h1Styles.letterSpacing).toBeLessThan(0);

    await page.goto("/work/ai-quranic-tafsir");
    await page.evaluate(() => document.fonts.ready);
    const numeralStyles = await page
      .locator("[data-case-study-metrics] .text-numeral")
      .first()
      .evaluate((el) => {
        const s = getComputedStyle(el);
        return {
          fontFamily: s.fontFamily,
          fontWeight: s.fontWeight,
          fontStretch: s.fontStretch,
        };
      });
    expect(numeralStyles.fontFamily).toContain("Archivo");
    expect(numeralStyles.fontWeight).toBe("300");
    expect(numeralStyles.fontStretch).toBe("125%");
  });

  test("evidence stays visible above the fold with JavaScript disabled and reduced motion", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 375, height: 812 },
      javaScriptEnabled: false,
    });
    const page = await context.newPage();
    await page.emulateMedia({ reducedMotion: "reduce" });

    const reduced = await page.evaluate(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
    expect(reduced).toBe(true);

    for (const slug of [
      "ijo-plis-ihsg-usd-idr-forecasting-platform",
      "treemake-cli-project-scaffolding-tool",
      "ai-quranic-tafsir",
    ]) {
      await page.goto(`/work/${slug}`, { waitUntil: "domcontentloaded" });
      const box = await page.locator("[data-project-evidence]").boundingBox();
      if (!box) throw new Error(`/work/${slug} evidence box missing without JS`);
      expect(box.y, `/work/${slug} evidence starts above fold without JS`).toBeLessThan(812);
      expect(box.height, `/work/${slug} evidence has visible height without JS`).toBeGreaterThan(
        60,
      );
    }

    await context.close();
  });
});
