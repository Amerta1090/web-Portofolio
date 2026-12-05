import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

/**
 * Contact channels & visit card (`Contact.astro`, MOTION-28).
 *
 * Phone and email come from the data layer (`data/profile.json`), never literals.
 * MOTION-28 replaced the old ContactForm island with the zero-JS dark visit card
 * on the Ngrowo photograph (`Write to me`, `<dl>` channels, lime `Email me` CTA).
 */
const profile = JSON.parse(
  readFileSync(new URL("../data/profile.json", import.meta.url), "utf8"),
) as { contact: { email: string; phone: string } };

const CONTACT_URL = "/#contact";
const contact = (page: import("@playwright/test").Page) => page.locator("section#contact");

test.describe("Contact visit card (MOTION-28)", () => {
  test("renders heading, channels, and lime Email me CTA with zero form island", async ({
    page,
  }) => {
    await page.goto(CONTACT_URL);

    await expect(contact(page).getByRole("heading", { name: "Write to me" })).toBeVisible();
    await expect(contact(page).locator("form")).toHaveCount(0);

    const cta = contact(page).getByRole("link", { name: "Email me", exact: true });
    await expect(cta).toBeVisible();
    await expect(cta).toHaveAttribute("href", `mailto:${profile.contact.email}`);
  });

  test("Phone appears as a tel: link with data-layer value", async ({ page }) => {
    await page.goto(CONTACT_URL);

    const phone = contact(page).getByRole("link", {
      name: profile.contact.phone,
      exact: true,
    });
    await expect(phone).toBeVisible();
    await expect(phone).toHaveAttribute("href", `tel:${profile.contact.phone}`);
  });

  test("mailto remains the primary channel (Email before Phone) in #contact", async ({ page }) => {
    await page.goto(CONTACT_URL);

    await expect(
      contact(page).getByRole("link", { name: profile.contact.email, exact: true }),
    ).toBeVisible();

    const order = await contact(page)
      .locator('a[href^="mailto:"], a[href^="tel:"]')
      .evaluateAll((els) => els.map((el) => el.getAttribute("href")?.split(":")[0]));

    expect(order.slice(0, 2)).toEqual(["mailto", "tel"]);
  });

  test("reduced motion disables .contact-btn transition (M9.4)", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(CONTACT_URL);
    expect(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(
      true,
    );

    const transition = await contact(page)
      .locator(".contact-btn")
      .evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(transition).toBe("0s");
  });
});
