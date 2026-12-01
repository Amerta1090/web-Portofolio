import { type Page, expect, test } from "@playwright/test";
import { waitForIslandHydration } from "./hydration";

/**
 * MOTION-27 — the three home-page flagship exhibits are operable instruments:
 * the Red Devil Poisson GLM, the IJO PLIS saved Prophet models, and the Tafsir
 * BM25 retrieval step. Each one replaces a static still only after hydration;
 * the still is the no-JS and pre-hydration state.
 *
 * The stage order is the flagship rank from `data/projects.json`, so:
 *   0 = Tafsir · 1 = Red Devil · 2 = IJO PLIS
 */

const EXHIBITS = [0, 1, 2] as const;

async function openStage(page: Page) {
  await page.goto("/", { waitUntil: "load" });
  await page.locator("#projects").scrollIntoViewIfNeeded();
  for (const index of EXHIBITS) {
    await waitForIslandHydration(page, `[data-flagship-exhibit="${index}"] [data-exhibit-panel]`);
  }
}

test.describe("MOTION-27 — operable flagship exhibits", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("each instrument hydrates and replaces its still", async ({ page }) => {
    await openStage(page);

    for (const index of EXHIBITS) {
      const figure = page.locator(`[data-flagship-exhibit="${index}"]`);
      await expect(figure).toHaveAttribute("data-exhibit-live", "");
      // The server still is still in the DOM but no longer drawn.
      await expect(figure.locator("[data-exhibit-still]")).toBeHidden();
      await expect(figure.locator("[data-exhibit-panel]")).toContainText(
        index === 0 ? "BM25" : index === 1 ? "Chance of a goal" : "forecast",
      );
      if (index !== 0) {
        // The two series exhibits draw a chart; Tafsir is a passage panel.
        await expect(figure.locator("[data-exhibit-panel] svg")).toBeVisible();
      }
    }
  });

  test("Red Devil runs the fitted model and answers the controls", async ({ page }) => {
    await openStage(page);
    const figure = page.locator('[data-flagship-exhibit="1"]');
    const readout = figure.locator("[data-exhibit-panel]").getByText(/^\d+\.\d%$/);

    // Default state: minute 75, 12 shots, 1.45 xG, at Old Trafford.
    await expect(readout).toHaveText("13.8%");

    // The minute slider moves the window; the instrument recomputes, it does not animate.
    const minute = figure.locator('input[type="range"]').first();
    await minute.fill("45");
    await expect(readout).toHaveText("24.5%");

    // Away reduces the chance; the model's ground term is not significant.
    await figure.getByLabel("Away").check();
    await expect(readout).not.toHaveText("24.5%");
    await expect(figure.locator("[data-exhibit-panel]")).toContainText(
      "Ground is not significant in the fit (p = 0.32)",
    );
    await expect(figure.locator("[data-exhibit-panel]")).toContainText(
      "six coefficients, fitted on 2,268 five-minute intervals",
    );
  });

  test("IJO draws trading days only and states why", async ({ page }) => {
    await openStage(page);
    const figure = page.locator('[data-flagship-exhibit="2"]');
    const panel = figure.locator("[data-exhibit-panel]");

    await expect(panel).toContainText("IHSG forecast");
    // The caption is computed from the drawn arrays, so it names the defect.
    await expect(panel).toContainText("Trading days only");
    await expect(panel).toContainText("weekend dates");
    await expect(panel).toContainText("negative prices");
    await expect(panel).toContainText("typical daily moves");

    await panel.getByLabel("USD/IDR").check();
    await expect(panel).toContainText("USD/IDR forecast");
    await expect(panel).not.toContainText(/^IHSG forecast/);

    const before = await panel.getByText(/days after the last close/).textContent();
    await panel.getByLabel("90 days").check();
    const after = await panel.getByText(/days after the last close/).textContent();
    expect(after).not.toBe(before);
    expect(after).toContain("90 days after the last close");
  });

  test("Tafsir re-runs BM25 and names what it does not run", async ({ page }) => {
    await openStage(page);
    const figure = page.locator('[data-flagship-exhibit="0"]');
    const panel = figure.locator("[data-exhibit-panel]");

    await expect(panel).toContainText("BM25");
    await expect(panel).toContainText("Al-Baqarah 183");
    await expect(panel).toContainText("1,896 tafsir passages");
    // Dense half and generated answer are not run; the caption says so.
    await expect(panel).toContainText("Sparse half only");
    await expect(panel).toContainText("dense half is not run here");
    await expect(panel).toContainText("language-model key");

    await panel.getByLabel("What is said about the night of Al-Qadr?").check();
    await expect(panel).toContainText("Al-Qadr 1–5");
    await expect(panel).not.toContainText("Al-Baqarah 183");
  });

  test("reduced motion keeps the instruments as stills", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openStage(page);
    // The positive control: the media query is actually in effect.
    expect(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(
      true,
    );

    const chart = page.locator('[data-flagship-exhibit="1"] [data-exhibit-panel] svg path').first();
    const before = await chart.getAttribute("d");
    await page.waitForTimeout(400);
    expect(await chart.getAttribute("d")).toBe(before);
  });
});

test.describe("MOTION-27 — server HTML keeps a still and no dead controls", () => {
  test.use({ javaScriptEnabled: false });

  test("every flagship still renders and no exhibit control exists", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });

    // Desktop markup is in the document even without JS; the stage CSS may not
    // run animations, but the still markup ships.
    await expect(page.locator("#projects [data-exhibit-still]")).toHaveCount(3);
    await expect(page.locator("#projects [data-exhibit-panel]")).toHaveCount(3);
    await expect(page.locator("#projects input, #projects button")).toHaveCount(0);
    await expect(page.locator("#projects [data-exhibit-live]")).toHaveCount(0);

    // Each still pairs an image with a caption that states a number.
    const stills = page.locator("#projects [data-exhibit-still]");
    for (let i = 0; i < 3; i += 1) {
      await expect(stills.nth(i).locator("img")).toHaveCount(1);
      await expect(stills.nth(i).locator("figcaption")).not.toBeEmpty();
    }
  });
});
