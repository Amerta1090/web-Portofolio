import { expect, test } from "@playwright/test";
import { themeTokens } from "./theme-tokens";

test.describe("MOTION-22 — /design living colophon", () => {
  test("renders from the footer with all required sections and live stylesheet tokens", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/");
    const footerLink = page.locator('footer a[href="/design"]');
    await expect(footerLink).toBeVisible();
    await footerLink.click();
    await page.waitForURL("**/design");

    await expect(page.locator("h1")).toContainText("Design notes");

    // All 5 applied design theory principles (M22.2)
    for (const principle of [
      "Chunking",
      "Visual hierarchy",
      "60 / 30 / 10 colour allocation",
      "Von Restorff (isolation effect)",
      "Doherty threshold",
    ]) {
      await expect(page.locator("#principles")).toContainText(principle);
    }

    // Palette swatches match src/styles/theme.css verbatim
    const darkBrandSwatch = page.locator(
      '[data-palette-theme="dark"] [data-token="--color-brand"]',
    );
    await expect(darkBrandSwatch).toHaveAttribute("data-hex", themeTokens.dark["color-brand"]);
    await expect(darkBrandSwatch).toContainText(themeTokens.dark["color-brand"]);
    await expect(darkBrandSwatch).toContainText(":1");

    const lightBrandSwatch = page.locator(
      '[data-palette-theme="light"] [data-token="--color-brand"]',
    );
    await expect(lightBrandSwatch).toHaveAttribute("data-hex", themeTokens.light["color-brand"]);
    await expect(lightBrandSwatch).toContainText(themeTokens.light["color-brand"]);

    // Type scale, spacing, motion, assets, and budget sections all populated
    await expect(page.locator('[data-type-token="--text-display"]')).toBeVisible();
    await expect(page.locator('[data-space-token="--space-md"]')).toBeVisible();
    await expect(page.locator('[data-duration-token="--dur-fast"]')).toBeVisible();
    await expect(page.locator('[data-easing-token="--ease-out"]')).toBeVisible();
    await expect(page.locator("#assets table tbody tr")).toHaveCount(6);
    await expect(page.locator("#budget")).toContainText("JS gzip ceiling");

    expect(errors).toEqual([]);
  });

  test("motion curve demos respect prefers-reduced-motion: reduce", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/design");

    // Positive control: emulated media query actually took effect
    const reducedActive = await page.evaluate(
      () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
    expect(reducedActive).toBe(true);

    const puckStyle = await page
      .locator(".design-motion-puck")
      .first()
      .evaluate((el) => {
        const cs = getComputedStyle(el);
        return {
          transitionProperty: cs.transitionProperty,
          transitionDuration: cs.transitionDuration,
          animationName: cs.animationName,
        };
      });

    expect(puckStyle.transitionProperty).toBe("none");
    expect(puckStyle.animationName).toBe("none");
  });

  test("has no horizontal overflow at 375px and 1440px", async ({ page }) => {
    for (const width of [375, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/design");
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(overflow.scrollWidth, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(
        overflow.clientWidth,
      );
    }
  });
});
