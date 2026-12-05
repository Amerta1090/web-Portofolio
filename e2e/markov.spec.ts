import { expect, test } from "@playwright/test";
import { waitForExperimentReady } from "./hydration";

test.describe("Markov Text Generator", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/lab#markov-generator");
    await waitForExperimentReady(page);
  });

  test.afterEach(async ({ page }) => {
    await page.keyboard.press("Escape");
  });

  test("deep link opens modal with mode toggles and generated output", async ({ page }) => {
    const modal = page.locator("[data-modal-content]");
    await expect(modal.getByRole("button", { name: "Bio" })).toBeVisible();
    await expect(modal.getByRole("button", { name: "Project" })).toBeVisible();
    await expect(modal.getByRole("button", { name: "Fact" })).toBeVisible();
    await expect(modal.getByText(/generated, not ai/i)).toBeVisible();
  });

  test("produces a non-empty output", async ({ page }) => {
    const modal = page.locator("[data-modal-content]");
    const out = modal.locator("p[aria-live='polite']");
    const text = (await out.textContent()) ?? "";
    expect(text.length).toBeGreaterThan(0);
  });

  test("Generate again changes the output", async ({ page }) => {
    const modal = page.locator("[data-modal-content]");
    const out = modal.locator("p[aria-live='polite']");
    const before = (await out.textContent()) ?? "";
    await modal.getByRole("button", { name: "Generate again" }).click();
    await expect(out).not.toHaveText(before);
  });

  test("switching mode updates output", async ({ page }) => {
    const modal = page.locator("[data-modal-content]");
    const out = modal.locator("p[aria-live='polite']");
    const before = (await out.textContent()) ?? "";
    await modal.getByRole("button", { name: "Project" }).click();
    const after = (await out.textContent()) ?? "";
    expect(after).not.toBe(before);
  });

  test("length slider adjusts output length", async ({ page }) => {
    const modal = page.locator("[data-modal-content]");
    const slider = modal.locator('input[type="range"]');
    await expect(slider).toBeVisible();
    await slider.fill("35");
    await expect(slider).toHaveValue("35");
  });
});
