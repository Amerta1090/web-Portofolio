import { expect, test } from "@playwright/test";
import { LAB_EXPERIMENTS } from "../src/lib/lab-registry";

const SECTION = "#creative-lab";
const COUNT = `${SECTION} [data-lab-count]`;
const CARDS = `${SECTION} [data-lab-card]`;

/**
 * MOTION-28 (M28.1): Creative Lab as a draggable horizontal row of all 27 real
 * stills with ← → controls, 0 React islands, and 0 inline handlers.
 */
test.describe("creative lab row (MOTION-28)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("renders all 27 experiments as deep links in a horizontal row", async ({ page }) => {
    const cards = page.locator(CARDS);
    await expect(cards).toHaveCount(LAB_EXPERIMENTS.length);
    await expect(page.locator(COUNT)).toHaveText(String(LAB_EXPERIMENTS.length));

    const hrefs = await cards.evaluateAll((nodes) => nodes.map((n) => n.getAttribute("href")));
    expect(hrefs).toEqual(LAB_EXPERIMENTS.map((exp) => `/lab#${exp.id}`));
    expect(new Set(hrefs).size).toBe(LAB_EXPERIMENTS.length);

    await expect(page.locator(`${SECTION} a[href='/lab']`)).toHaveCount(1);
  });

  test("← and → controls scroll the row sideways", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const row = page.locator(`${SECTION} [data-lab-row]`);
    const initialScroll = await row.evaluate((el) => el.scrollLeft);
    expect(initialScroll).toBe(0);

    await page.locator(`${SECTION} .lab-next`).click();
    await expect
      .poll(async () => row.evaluate((el) => el.scrollLeft), { timeout: 3000 })
      .toBeGreaterThan(0);

    await page.locator(`${SECTION} .lab-prev`).click();
    await expect.poll(async () => row.evaluate((el) => el.scrollLeft), { timeout: 3000 }).toBe(0);
  });

  test("ships zero islands and zero inline handlers", async ({ page }) => {
    const counts = await page.locator(SECTION).evaluate((section) => {
      const inlineHandlers = [...section.querySelectorAll("*")].filter((node) =>
        [...node.attributes].some((a) => a.name.toLowerCase().startsWith("on")),
      ).length;
      return {
        islands: section.querySelectorAll("astro-island").length,
        inlineHandlers,
      };
    });
    expect(counts).toEqual({ islands: 0, inlineHandlers: 0 });
  });
});
